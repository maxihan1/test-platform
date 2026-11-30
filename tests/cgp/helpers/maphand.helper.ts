import type { GameDriver } from '@platform/kit';

import { 로비로 } from './cat.helper.js';
import { 캐릭터선택으로 } from './play.helper.js';
import { 걸어가기, 거리, 바닥고기, 쉬기, 스테이지로, 심긴식물, 악마들, 오른쪽보기, 위치, 장면, 주소, 판상태 } from './stage.helper.js';

type 점 = readonly [number, number];

const 수 = async (game: GameDriver, 곳: string, 칸: string) => Number(await game.get(곳, 칸).catch(() => NaN));
const 글 = async (game: GameDriver, 곳: string, 칸: string) => String(await game.get(곳, 칸).catch(() => '?'));
const 미리보기주소 = "//*[contains(@name,'_Preview(Clone)')]";
const 영문: Record<string, string> = { 불꽃: 'RedFlower', '쌍둥이 꽃': 'Blaster', '눈 버섯': 'Mushroom', 독뿡이: 'Poisoner', 아기별꽃: 'Sniper' };
const 한글: Record<string, string> = Object.fromEntries(Object.entries(영문).map(([k, v]) => [v, k]));
const 끝글자리 = ['/BossRoomHudCanvas/EndingUIRoot/EndingUI/Victory/Txt', '/BossRoomHudCanvas/EndingUIRoot/EndingUI/Def/Txt'];

async function 끝글읽기(game: GameDriver): Promise<string> {
  for (const 곳 of 끝글자리) {
    const 글자 = ((await game.text(곳).catch(() => '')) || '').replace(/<[^>]*>/g, '').replace(/\s/g, '');
    if (글자 !== '') return 글자;
  }
  return '';
}

async function 미리보기(game: GameDriver): Promise<string | null> {
  const 모두 = (await game.findAll(미리보기주소).catch(() => [])) as { path: string }[];
  return 모두[0]?.path ?? null;
}

async function 끝났나(game: GameDriver, 맵장면: string): Promise<boolean> {
  if ((await 장면(game).catch(() => '')) !== 맵장면) return true;
  if ((await 끝글읽기(game)) !== '') return true;
  const 세계수 = await 수(game, 주소.세계수, 'Lumikantle.LumikantleHP.Value');
  return Number.isFinite(세계수) && 세계수 <= 0;
}

async function 끊어걷기(game: GameDriver, 맵장면: string, 자리: 점, 한도초: number, 가까이: number) {
  const 끝 = Date.now() + 한도초 * 1000;
  let 닿음 = false;
  while (Date.now() < 끝 && !닿음) {
    if (await 끝났나(game, 맵장면)) return false;
    닿음 = (await 걸어가기(game, 자리[0], 자리[1], Math.min(1.5, (끝 - Date.now()) / 1000), 가까이)).닿음;
  }
  return 닿음;
}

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

async function 미리보기종류(game: GameDriver, 종류: string): Promise<string | null> {
  const 이름 = 영문[종류] ?? 종류;
  for (let i = 0; i < 4; i++) {
    const p = await 미리보기(game);
    if (p !== null && p.includes(`${이름}_Level`)) return p;
    await game.key('E');
    for (let j = 0; j < 6; j++) {
      await 쉬기(120);
      const q = await 미리보기(game);
      if (q !== null && q !== p) break;
    }
  }
  return null;
}

function 손만들기(game: GameDriver, 맵장면: string) {
  const 식물들 = async () => (await 심긴식물(game)).filter((p) => 한글[p.종류] !== undefined);
  const 가까운식물 = async (자리: 점) => {
    const 모두 = await 식물들();
    모두.sort((a, b) => 거리([자리[0], 자리[1]], [a.x, a.z]) - 거리([자리[0], 자리[1]], [b.x, b.z]));
    return 모두[0] ?? null;
  };
  const 고기 = async () => (await 판상태(game)).고기;
  const 보고누르기 = async (자리: 점, 초: number) => {
    const p = await 가까운식물(자리);
    if (p === null) return false;
    if (!(await 끊어걷기(game, 맵장면, [p.x - 1.3, p.z], 6, 0.35))) return false;
    await 오른쪽보기(game);
    const 앞 = await 고기();
    await game.key('C', { duration: 초 });
    await 쉬기(200);
    return (await 고기()) < 앞;
  };
  const 돌아서기 = async (자리: 점) => {
    const [cx, cz] = await 위치(game);
    const dx = 자리[0] - cx;
    const dz = 자리[1] - cz;
    await game.key(Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 'RightArrow' : 'LeftArrow') : dz > 0 ? 'UpArrow' : 'DownArrow', { duration: 0.05 });
  };
  let 마지막세계수 = 50;
  return {
    상태: async () => {
      if ((await 장면(game).catch(() => '')) !== 맵장면) return { 끝: 마지막세계수 > 0 ? ('이김' as const) : ('짐' as const), 웨이브: 0, 웨이브중: false, 지킬것: 마지막세계수, 재화: 0, 자리: [0, 0] as [number, number], 판안: true };
      const s = await 판상태(game);
      const 끝글 = await 끝글읽기(game);
      if (Number.isFinite(s.세계수)) 마지막세계수 = s.세계수;
      const 웨이브 = Number((s.웨이브.match(/^(\d+)\//) ?? ['', '0'])[1]);
      const 남은적 = Number(s.남은.replace(/[^\d]/g, '') || '0');
      const 끝 = 끝글 === '승리' ? ('이김' as const) : 끝글 === '패배' || 마지막세계수 <= 0 ? ('짐' as const) : undefined;
      return {
        ...(끝 === undefined ? {} : { 끝 }),
        웨이브,
        웨이브중: 웨이브 > 0 && 남은적 > 0,
        남은적,
        지킬것: s.세계수,
        재화: s.고기,
        자리: await 위치(game).catch(() => [0, 0] as [number, number]),
        판안: Number.isFinite(s.세계수) && Number.isFinite(s.고기),
      };
    },
    설치물: async () => {
      const 목록 = [];
      for (const p of await 식물들()) {
        const 지금 = await 수(game, p.주소, 'PlantStatus.CurHP.Value');
        const 최대 = await 수(game, p.주소, 'PlantStatus.MaxHP');
        목록.push({ 종류: 한글[p.종류]!, 레벨: p.레벨, 자리: [p.x, p.z] as [number, number], ...(Number.isFinite(지금 / 최대) ? { 유지: 지금 / 최대 } : {}) });
      }
      return 목록;
    },
    떨어진: () => 바닥고기(game),
    적: async () => (await 악마들(game)).map((a) => [a.x, a.z] as [number, number]),
    걷기: (자리: 점) => 끊어걷기(game, 맵장면, 자리, 8, 0.5),
    놓기: async (종류: string, 자리: 점) => {
      if ((await 미리보기(game)) !== null) await game.key('F');
      await 끊어걷기(game, 맵장면, [자리[0], 자리[1] + 1.3], 6, 0.3);
      if (!(await 끊어걷기(game, 맵장면, [자리[0], 자리[1] + 0.7], 3, 0.25))) return false;
      const 앞 = (await 식물들()).length;
      await game.key('X');
      for (let i = 0; i < 8 && (await 미리보기(game)) === null; i++) await 쉬기(150);
      if ((await 미리보기종류(game, 종류)) === null) return false;
      const p = await 미리보기맞추기(game, 자리);
      if (p === null || (await 글(game, p, 'PlantPreview.IsPositionFree')) === 'false') {
        if ((await 미리보기(game)) !== null) await game.key('F');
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
      const 앞 = await 고기();
      for (const g of 자리들) await 끊어걷기(game, 맵장면, g, 4, 0.6);
      return (await 고기()) > 앞;
    },
    공격: async (자리: 점) => {
      await 돌아서기(자리);
      await game.key('Z');
      return true;
    },
    아이템: async (_이름: string, 자리: 점) => {
      if ((await 수(game, 주소.고양이, 'PlayerStatus.BombCoolTime')) > 0) return false;
      await 돌아서기(자리);
      await game.key('Q');
      await 쉬기(150);
      return (await 수(game, 주소.고양이, 'PlayerStatus.BombCoolTime')) > 0;
    },
  };
}

async function 맵으로(game: GameDriver, 맵: string, 맵장면: string, 이어서: boolean) {
  if (이어서 && (await 장면(game)) === 맵장면) return null;
  if ((await 미리보기(game)) !== null) await game.key('F');
  if ((await 장면(game)) === 'MainMenu') await 캐릭터선택으로(game);
  else if ((await 장면(game)) !== 'CharSelectLocal') await 로비로(game);
  const r = await 스테이지로(game, 맵);
  return r.장면 === 맵장면 ? null : JSON.stringify(r);
}

export async function 둘째맵손(game: GameDriver, 이어서 = false) {
  const 못 = await 맵으로(game, '메리 크리스마스', 'BossRoom3_2', 이어서);
  if (못 !== null) return { 못들어감: 못 };
  return 손만들기(game, 'BossRoom3_2');
}

export async function 둘째맵심기준비(game: GameDriver) {
  const 못 = await 맵으로(game, '메리 크리스마스', 'BossRoom3_2', true);
  if (못 !== null) return { 못들어감: 못 };
  await game.key('X');
  for (let i = 0; i < 8 && (await 미리보기(game)) === null; i++) await 쉬기(150);
  return { 미리보기: await 미리보기(game), 상태: await 판상태(game), 자리: await 위치(game) };
}

export async function 둘째맵들어가기(game: GameDriver) {
  const 못 = await 맵으로(game, '메리 크리스마스', 'BossRoom3_2', false);
  return 못 !== null ? { 못들어감: 못 } : { 자리: await 위치(game), 상태: await 판상태(game) };
}

export async function 첫맵손(game: GameDriver, 이어서 = false) {
  const 못 = await 맵으로(game, '소심한 눈사람', 'BossRoom3', 이어서);
  if (못 !== null) return { 못들어감: 못 };
  return 손만들기(game, 'BossRoom3');
}

export async function 첫맵들어가기(game: GameDriver) {
  const 못 = await 맵으로(game, '소심한 눈사람', 'BossRoom3', false);
  return 못 !== null ? { 못들어감: 못 } : { 자리: await 위치(game), 상태: await 판상태(game) };
}

export async function 첫맵심기준비(game: GameDriver, 종류 = '') {
  const 못 = await 맵으로(game, '소심한 눈사람', 'BossRoom3', true);
  if (못 !== null) return { 못들어감: 못 };
  if ((await 미리보기(game)) === null) {
    await game.key('X');
    for (let i = 0; i < 8 && (await 미리보기(game)) === null; i++) await 쉬기(150);
  }
  if (종류 !== '') await 미리보기종류(game, 종류);
  return { 미리보기: await 미리보기(game), 상태: await 판상태(game), 자리: await 위치(game) };
}

export async function 미리보기끄기(game: GameDriver) {
  if ((await 미리보기(game)) !== null) await game.key('F');
  return { 미리보기: await 미리보기(game) };
}

export async function 맵다녀오기(game: GameDriver, 맵: string) {
  const 못 = await 맵으로(game, 맵, 'BossRoom', false);
  const 장 = await 장면(game);
  const 자리 = await 위치(game).catch(() => null);
  const 상태 = await 판상태(game);
  await 로비로(game);
  return { 맵, 장면: 장, 자리, 상태, 못: 못 !== null && !장.startsWith('BossRoom') ? 못 : null, 돌아옴: await 장면(game) };
}

export async function 장면보기(game: GameDriver) {
  return { 장면: await 장면(game) };
}

export async function 맵들어가기(game: GameDriver, 맵: string) {
  await 맵으로(game, 맵, 'BossRoom', false);
  return { 맵, 장면: await 장면(game), 자리: await 위치(game).catch(() => null) };
}
