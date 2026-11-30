import type { GameDriver } from '@platform/kit';

import { 거리, 걸어가기, 더, 쉬기, 위치, 주소 } from './stage.helper.js';

type 점 = [number, number];
export type 막기설정 = { 자리: 점; 반경: number; 누름초?: number };

const 처치수 = async (game: GameDriver) => Number(((await game.text(주소.처치).catch(() => '')).replace(/<[^>]*>/g, '').match(/-?\d+/) ?? ['NaN'])[0]);

export async function 곁악마들(game: GameDriver, 화면반경 = 450): Promise<{ 주소: string; x: number; z: number }[]> {
  const 나 = (await game.find(주소.고양이).catch(() => null)) as { x?: number; y?: number } | null;
  const 모두 = (await 더(game).findAll("//*[contains(@name,'Monster')]").catch(() => [])) as { path: string; x?: number; y?: number; active?: false }[];
  const 고른 = 모두.filter((o) => o.active !== false && /(Monster\w*|_Boss\w*|MiddleBoss\w*)\(Clone\)(\[\d+\])?$/.test(o.path) && !/Effect/.test(o.path) && (!나 || Math.hypot((o.x ?? 1e5) - (나.x ?? 960), (o.y ?? 1e5) - (나.y ?? 540)) < 화면반경));
  const 목록: { 주소: string; x: number; z: number }[] = [];
  for (const o of 고른.slice(0, 10)) {
    const 자리 = await 위치(game, o.path).catch(() => null);
    if (자리) 목록.push({ 주소: o.path, x: 자리[0], z: 자리[1] });
  }
  return 목록;
}

const 쪽키 = (dx: number, dz: number) => (Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 'RightArrow' : 'LeftArrow') : dz > 0 ? 'UpArrow' : 'DownArrow');

export async function 끝막기(game: GameDriver, 막: 막기설정, 곁?: { x: number; z: number }[]): Promise<string | null> {
  const 처음곁 = (곁 ?? (await 곁악마들(game))).filter((m) => 거리([m.x, m.z], 막.자리) < 막.반경);
  if (처음곁.length === 0) return null;
  if (거리(await 위치(game), 막.자리) > 1.5) await 걸어가기(game, 막.자리[0], 막.자리[1], 3, 0.8);
  const 앞처치 = await 처치수(game);
  let 폭탄 = 0;
  let 빈때 = 0;
  const 끝 = Date.now() + (막.누름초 ?? 3) * 1000;
  await game.keyDown('Z');
  try {
    while (Date.now() < 끝) {
      const 여기 = await 위치(game);
      const 둘레 = (await 곁악마들(game)).filter((m) => 거리([m.x, m.z], 막.자리) < 막.반경);
      if (둘레.length === 0) {
        if (++빈때 >= 2) break;
        await 쉬기(200);
        continue;
      }
      빈때 = 0;
      둘레.sort((a, b) => 거리(여기, [a.x, a.z]) - 거리(여기, [b.x, b.z]));
      const t = 둘레[0];
      const 멀리 = 거리(여기, [t.x, t.z]);
      await game.key(쪽키(t.x - 여기[0], t.z - 여기[1]), { duration: 멀리 > 1.8 && 거리(여기, 막.자리) < 2.5 ? 0.18 : 0.04 });
      const 쿨 = Number(await game.get(주소.고양이, 'PlayerStatus.BombCoolTime').catch(() => NaN));
      if (둘레.filter((m) => { const d = 거리([m.x, m.z], 여기); return d > 2 && d < 7; }).length >= 3 && !(쿨 > 0)) {
        await game.key('Q');
        폭탄++;
      }
    }
  } finally {
    await game.keyUp('Z');
  }
  return `막기 곁${처음곁.length} 처치+${(await 처치수(game)) - 앞처치} 폭탄${폭탄}`;
}

export type 둘레막기설정 = { 중심: 점; 반경: number; 초: number; 설자리?: 점 };

export async function 둘레막기(game: GameDriver, 막: 둘레막기설정): Promise<string> {
  const 앞처치 = await 처치수(game);
  const 끝 = Date.now() + 막.초 * 1000;
  let 폭탄 = 0;
  let 빈때 = 0;
  let 걸음 = 0;
  let 못쫓은 = 0;
  const 못쫓음 = new Map<string, number>();
  let 쫓는 = { 주소: '', 가장: 0, 때: 0 };
  let 눌린: string | null = null;
  const 걷기 = async (키: string | null) => {
    if (눌린 === 키) return;
    if (눌린) await game.keyUp(눌린);
    if (키) await game.keyDown(키);
    눌린 = 키;
  };
  await game.keyDown('Z');
  try {
    while (Date.now() < 끝) {
      const 여기 = await 위치(game);
      const 둘레 = (await 곁악마들(game, 650)).filter((m) => 거리([m.x, m.z], 막.중심) < 막.반경);
      if (둘레.length === 0) {
        await 걷기(null);
        if (++빈때 >= 4) break;
        await 쉬기(250);
        continue;
      }
      빈때 = 0;
      const 쓸것 = 둘레.filter((m) => (못쫓음.get(m.주소) ?? 0) < Date.now());
      if (쓸것.length === 0) {
        await 걷기(null);
        if (거리(여기, 막.설자리 ?? 막.중심) > 1.2) await 걸어가기(game, (막.설자리 ?? 막.중심)[0], (막.설자리 ?? 막.중심)[1], 1.5, 0.8);
        else await 쉬기(200);
        continue;
      }
      쓸것.sort((a, b) => 거리([a.x, a.z], 막.중심) + 0.5 * 거리(여기, [a.x, a.z]) - 거리([b.x, b.z], 막.중심) - 0.5 * 거리(여기, [b.x, b.z]));
      const t = 쓸것[0];
      if (t.주소 !== 쫓는.주소) 쫓는 = { 주소: t.주소, 가장: 거리(여기, [t.x, t.z]), 때: Date.now() };
      else if (거리(여기, [t.x, t.z]) < 쫓는.가장 - 0.3) 쫓는 = { ...쫓는, 가장: 거리(여기, [t.x, t.z]), 때: Date.now() };
      else if (거리(여기, [t.x, t.z]) > 1.7 && Date.now() - 쫓는.때 > 1200) {
        못쫓음.set(t.주소, Date.now() + 5000);
        못쫓은++;
        continue;
      }
      const 쿨 = Number(await game.get(주소.고양이, 'PlayerStatus.BombCoolTime').catch(() => NaN));
      if (!(쿨 > 0)) {
        const 쪽 = (m: { x: number; z: number }) => 쪽키(m.x - 여기[0], m.z - 여기[1]);
        const 셈 = new Map<string, number>();
        for (const m of 둘레) {
          const d = 거리(여기, [m.x, m.z]);
          if (d > 2 && d < 8) 셈.set(쪽(m), (셈.get(쪽(m)) ?? 0) + 1);
        }
        const 많은 = [...셈.entries()].sort((a, b) => b[1] - a[1])[0];
        if (많은 && 많은[1] >= 3) {
          await 걷기(null);
          await game.key(많은[0], { duration: 0.05 });
          await game.key('Q');
          폭탄++;
        }
      }
      const 멀리 = 거리(여기, [t.x, t.z]);
      if (멀리 > 1.7) {
        await 걷기(쪽키(t.x - 여기[0], t.z - 여기[1]));
        걸음++;
        await 쉬기(120);
      } else {
        await 걷기(null);
        await game.key(쪽키(t.x - 여기[0], t.z - 여기[1]), { duration: 0.04 });
      }
    }
  } finally {
    await 걷기(null);
    await game.keyUp('Z');
  }
  return `둘레막기 처치+${(await 처치수(game)) - 앞처치} 폭탄${폭탄} 걸음${걸음} 못쫓음${못쫓은} 끝${(await 위치(game)).map((v) => v.toFixed(1)).join(',')}`;
}
