import type { GameDriver } from '@platform/kit';

import { 거리, 더, 쉬기, 심긴식물, 심기, 악마들, 오른쪽보기, 장면, 판상태, type 식물 } from './stage.helper.js';
import { 고기수, 끝글읽기, 튜토리얼과제, 튜토리얼로걷기 } from './tutorial-step.helper.js';

const 수 = async (game: GameDriver, 곳: string, 칸: string) => Number(await game.get(곳, 칸).catch(() => NaN));

async function 울타리(game: GameDriver): Promise<string> {
  const 켜짐 = async (이름: string) => {
    const 모두 = (await 더(game).findAll(`//*[@name=${이름}]`, { inactive: true }).catch(() => [])) as { active?: false }[];
    return 모두.length === 0 ? '없음' : 모두.some((o) => o.active !== false) ? '켜짐' : '꺼짐';
  };
  return `${await 켜짐('TutorialFence_N')}/${await 켜짐('TutorialFence_W')}`;
}

async function 키우기(game: GameDriver, p: 식물, 목표: number): Promise<number> {
  await 튜토리얼로걷기(game, p.x - 1.3, p.z, 6, 0.35);
  await 오른쪽보기(game);
  let 레벨 = p.레벨;
  for (let i = 0; i < 25 && 레벨 < 목표 && (await 고기수(game)) > 0; i++) {
    await game.key('C', { duration: 0.6 });
    await 쉬기(400);
    const q = (await 심긴식물(game)).sort((a, b) => 거리([a.x, a.z], [p.x, p.z]) - 거리([b.x, b.z], [p.x, p.z]))[0];
    if (q !== undefined) 레벨 = q.레벨;
  }
  return 레벨;
}

export async function 튜토리얼끝까지(game: GameDriver, 자리들: [number, number][] = [[28.2, 8.0], [31.4, 8.0], [34.7, 8.1]], 목표레벨 = 3, 키 = '튜끝') {
  const 울: Record<string, string> = {};
  const 과제값 = await 튜토리얼과제(game, false, async (과제) => {
    울[과제] = await 울타리(game);
  });
  if (과제값.못들어감 !== undefined || 과제값.막힌과제 !== undefined) return { [키]: { 못들어감: JSON.stringify(과제값) } };
  const 지킴시작 = Date.now();
  const s0 = await 판상태(game);
  const 처음 = { 웨이브: s0.웨이브, 고기: s0.고기, 세계수: s0.세계수, 울타리: await 울타리(game) };
  const 심음: number[] = [];
  for (const [x, z] of 자리들) {
    await 튜토리얼로걷기(game, x, z, 8, 0.3);
    심음.push((await 심기(game, 0)).심음 ? 1 : 0);
  }
  const 레벨들: number[] = [];
  for (const p of (await 심긴식물(game)).sort((a, b) => a.x - b.x)) 레벨들.push(await 키우기(game, p, 목표레벨));
  if (자리들.length > 0) await 튜토리얼로걷기(game, 25, 12, 6, 0.6);
  let 웨이브시작초: number | null = null;
  let 웨이브글자: string | null = null;
  let 첫악마: number[] | null = null;
  let 보스: { 이름: string; 처치: number } | null = null;
  let 최소세계수 = 50;
  let 끝글 = '';
  let 마지막 = s0;
  let 끊김: string | null = null;
  while (Date.now() - 지킴시작 < 200_000) {
    if ((await 장면(game).catch(() => '')) !== 'Tutorial') break;
    try {
    const s = await 판상태(game);
    마지막 = s;
    if (Number.isFinite(s.세계수)) 최소세계수 = Math.min(최소세계수, s.세계수);
    if (웨이브시작초 === null && s.웨이브.startsWith('1/')) {
      웨이브시작초 = Math.round((Date.now() - 지킴시작) / 1000);
      웨이브글자 = s.웨이브;
    }
    const 악 = await 악마들(game);
    if (첫악마 === null && 악.length > 0) 첫악마 = [Math.round(악[0].x * 10) / 10, Math.round(악[0].z * 10) / 10];
    const 보 = 악.find((a) => /boss/i.test(a.주소));
    if (보스 === null && 보 !== undefined) 보스 = { 이름: 보.주소.split('/').pop()!.replace(/\(Clone\).*$/, ''), 처치: s.처치 };
    끝글 = await 끝글읽기(game);
    if (끝글 !== '' || s.세계수 <= 0) break;
    if (보스 === null) for (const p of await 심긴식물(game)) {
      const 비 = (await 수(game, p.주소, 'PlantStatus.CurHP.Value')) / (await 수(game, p.주소, 'PlantStatus.MaxHP'));
      if (비 < 0.6 && (await 고기수(game)) > 0) {
        await 튜토리얼로걷기(game, p.x - 1.3, p.z, 5, 0.35);
        await 오른쪽보기(game);
        await game.key('C', { duration: 0.3 });
        await 튜토리얼로걷기(game, 25, 12, 5, 0.6);
        break;
      }
    }
    } catch (e) {
      끊김 = String(e).slice(0, 120);
      break;
    }
    await 쉬기(700);
  }
  for (let i = 0; i < 6 && 끝글 === ''; i++) {
    await 쉬기(500);
    끝글 = await 끝글읽기(game);
  }
  return {
    [키]: {
      차례: 과제값.차례,
      회수: 과제값.회수,
      울타리: 울,
      처음,
      심음: 심음.join(','),
      레벨들: 레벨들.join(','),
      웨이브시작초,
      웨이브글자,
      첫악마,
      첫악마출현곁: 첫악마 === null ? null : 거리([첫악마[0], 첫악마[1]], [37.4, 12.7]) < 3,
      보스,
      최소세계수,
      끝처치: 마지막.처치,
      끝글,
      끊김,
      끝장면: await 장면(game).catch(() => '?'),
      이김: 끝글.replace(/\s/g, '') === '승리' || /victory/i.test(끝글),
    },
  };
}
