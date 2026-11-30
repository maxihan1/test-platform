import type { GameDriver } from '@platform/kit';

import { 걸어가기, 거리, 바닥고기, 쉬기, 심긴식물, 악마들, 오른쪽보기, 위치, 장면, 판상태 } from './stage.helper.js';
import { 고기수, 글, 끝글읽기, 단계, 미리보기, 수, 튜토리얼과제, 튜토리얼로걷기 } from './tutorial-step.helper.js';

type 점 = readonly [number, number];
const 식물이름: Record<string, string> = { RedFlower: '불꽃' };

async function 미리보기맞추기(game: GameDriver, 자리: 점): Promise<string | null> {
  for (let 번 = 0; 번 < 10; 번++) {
    const p = await 미리보기(game);
    if (p === null) return null;
    const [px, pz] = await 위치(game, p);
    const dx = 자리[0] - px;
    const dz = 자리[1] - pz;
    if (Math.hypot(dx, dz) <= 0.2) return p;
    const 가로 = Math.abs(dx) > Math.abs(dz);
    const d = 가로 ? dx : dz;
    await game.key(가로 ? (d > 0 ? 'RightArrow' : 'LeftArrow') : d > 0 ? 'UpArrow' : 'DownArrow', { duration: Math.min(0.15, Math.max(0.03, Math.abs(d) / 3)) });
    await 쉬기(120);
  }
  return null;
}

function 감싸기<T extends Record<string, unknown>>(game: GameDriver, 손: T): T {
  const 새: Record<string, unknown> = {};
  for (const [이름, f] of Object.entries(손)) {
    새[이름] = async (...인자: unknown[]) => {
      try {
        return await (f as (...a: unknown[]) => Promise<unknown>)(...인자);
      } catch (e) {
        if ((await 장면(game).catch(() => '')) === 'Tutorial') throw e;
        return 이름 === '상태' ? { 웨이브: 1, 웨이브중: false, 지킬것: 1, 재화: 0, 자리: [0, 0], 판안: true } : 이름 === '떨어진' || 이름 === '적' || 이름 === '설치물' ? [] : false;
      }
    };
  }
  return 새 as T;
}

function 손만들기(game: GameDriver) {
  const 식물들 = async () => (await 심긴식물(game)).filter((p) => 식물이름[p.종류] !== undefined);
  const 가까운식물 = async (자리: 점) => {
    const 모두 = await 식물들();
    모두.sort((a, b) => 거리([자리[0], 자리[1]], [a.x, a.z]) - 거리([자리[0], 자리[1]], [b.x, b.z]));
    return 모두[0] ?? null;
  };
  const 보고누르기 = async (자리: 점, 초: number) => {
    const p = await 가까운식물(자리);
    if (p === null) return false;
    const 간 = await 튜토리얼로걷기(game, p.x - 1.3, p.z, 6, 0.35);
    if (!간.닿음) return false;
    await 오른쪽보기(game);
    const 앞 = await 고기수(game);
    await game.key('C', { duration: 초 });
    await 쉬기(200);
    return (await 고기수(game)) < 앞;
  };
  const 돌아서기 = async (자리: 점) => {
    const [cx, cz] = await 위치(game);
    const dx = 자리[0] - cx;
    const dz = 자리[1] - cz;
    await game.key(Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 'RightArrow' : 'LeftArrow') : dz > 0 ? 'UpArrow' : 'DownArrow', { duration: 0.05 });
  };
  let 마지막세계수 = 50;
  let 판봄 = false;
  return {
    상태: async () => {
      const 지금장면 = await 장면(game);
      if (지금장면 !== 'Tutorial') return { 끝: 마지막세계수 > 0 ? ('이김' as const) : ('짐' as const), 웨이브: 1, 웨이브중: false, 지킬것: 마지막세계수, 재화: 0, 자리: [0, 0] as [number, number], 판안: 판봄 };
      const s = await 판상태(game);
      const 끝글 = await 끝글읽기(game);
      const { 과제, 때 } = await 단계(game);
      const 웨이브 = Number((s.웨이브.match(/^(\d+)\//) ?? ['', '0'])[1]);
      const 남은적 = Number(s.남은.replace(/[^\d]/g, '') || '0');
      const 판안 = 과제 === 'DefendLumikantle' && 때 !== 'Card';
      판봄 ||= 판안;
      if (Number.isFinite(s.세계수)) 마지막세계수 = s.세계수;
      const 다잡음 = (판안 || 판봄) && 웨이브 >= 1 && s.남은.trim() === '0' && s.처치 >= 31;
      const 끝 = 끝글.replace(/\s/g, '') === '승리' || 다잡음 || (s.끝 && 마지막세계수 > 0) ? ('이김' as const) : 끝글.replace(/\s/g, '') === '패배' || (판안 && 마지막세계수 <= 0) ? ('짐' as const) : undefined;
      return {
        ...(끝 === undefined ? {} : { 끝 }),
        웨이브,
        웨이브중: 웨이브 > 0 && 남은적 > 0,
        남은적,
        지킬것: s.세계수,
        재화: s.고기,
        자리: await 위치(game).catch(() => [0, 0] as [number, number]),
        판안,
      };
    },
    설치물: async () => {
      const 목록 = [];
      for (const p of await 식물들()) {
        const 지금 = await 수(game, p.주소, 'PlantStatus.CurHP.Value');
        const 최대 = await 수(game, p.주소, 'PlantStatus.MaxHP');
        목록.push({ 종류: 식물이름[p.종류]!, 레벨: p.레벨, 자리: [p.x, p.z] as [number, number], ...(Number.isFinite(지금 / 최대) ? { 유지: 지금 / 최대 } : {}) });
      }
      return 목록;
    },
    떨어진: () => 바닥고기(game),
    적: async () => (await 악마들(game)).map((a) => [a.x, a.z] as [number, number]),
    걷기: async (자리: 점) => (await 튜토리얼로걷기(game, 자리[0], 자리[1], 8, 0.5)).닿음,
    놓기: async (_종류: string, 자리: 점) => {
      if ((await 미리보기(game)) !== null) await game.key('F');
      await 튜토리얼로걷기(game, 자리[0], 자리[1] + 2, 8, 0.4);
      const 간 = await 걸어가기(game, 자리[0], 자리[1] + 0.7, 4, 0.3);
      if (!간.닿음) return false;
      const 앞 = (await 식물들()).length;
      if ((await 미리보기(game)) === null) {
        await game.key('X');
        for (let i = 0; i < 8 && (await 미리보기(game)) === null; i++) await 쉬기(150);
      }
      const p = await 미리보기맞추기(game, 자리);
      if (p === null) return false;
      if ((await 글(game, p, 'PlantPreview.IsPositionFree')) === 'false') {
        await game.key('F');
        return false;
      }
      await game.key('X');
      for (let i = 0; i < 8; i++) {
        await 쉬기(200);
        if ((await 식물들()).length > 앞) {
          const q = await 가까운식물(자리);
          return q === null ? true : ([q.x, q.z] as [number, number]);
        }
      }
      if ((await 미리보기(game)) !== null) await game.key('F');
      return false;
    },
    키우기: (_종류: string, 자리: 점) => 보고누르기(자리, 1),
    먹이: (_종류: string, 자리: 점) => 보고누르기(자리, 0.6),
    줍기: async (자리들: 점[]) => {
      const 앞 = await 고기수(game);
      for (const g of 자리들) await 튜토리얼로걷기(game, g[0], g[1], 4, 0.6);
      return (await 고기수(game)) > 앞;
    },
    공격: async (자리: 점) => {
      await 돌아서기(자리);
      await game.key('Z');
      return true;
    },
    아이템: async (_이름: string, 자리: 점) => {
      if ((await 수(game, '/Player(Clone)', 'PlayerStatus.BombCoolTime')) > 0) return false;
      await 돌아서기(자리);
      await game.key('Q');
      await 쉬기(150);
      return (await 수(game, '/Player(Clone)', 'PlayerStatus.BombCoolTime')) > 0;
    },
  };
}

export async function 튜토리얼손(game: GameDriver, 이어서 = false) {
  const 값 = await 튜토리얼과제(game, 이어서);
  if (값.못들어감 !== undefined || 값.막힌과제 !== undefined) return { 못들어감: JSON.stringify(값) };
  return 감싸기(game, 손만들기(game));
}

export async function 마지막웨이브앞(game: GameDriver) {
  const 값 = await 튜토리얼과제(game, true);
  if (값.못들어감 !== undefined || 값.막힌과제 !== undefined) return 값;
  await game.key('X');
  for (let i = 0; i < 8 && (await 미리보기(game)) === null; i++) await 쉬기(150);
  return { ...값, 미리보기: await 미리보기(game), 상태: await 판상태(game), 고기: await 고기수(game) };
}
