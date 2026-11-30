import type { GameDriver } from '@platform/kit';

import { 로비로 } from './cat.helper.js';
import { 캐릭터선택으로 } from './play.helper.js';
import { 걸어가기, 더, 쉬기, 스테이지로, 위치, 장면, 주소 } from './stage.helper.js';

type 점 = [number, number];

const 둘 = (p: 점 | null) => (p === null ? null : [Number(p[0].toFixed(1)), Number(p[1].toFixed(1))]);
const 경로들 = async (game: GameDriver, 무늬: string) => ((await 더(game).findAll(무늬).catch(() => [])) as { path: string }[]).map((o) => o.path);

async function 끝까지(game: GameDriver, 키: string, 한도초 = 4): Promise<점> {
  let 앞 = await 위치(game);
  let 멎음 = 0;
  const 끝 = Date.now() + 한도초 * 1000;
  await game.keyDown(키);
  try {
    while (Date.now() < 끝 && 멎음 < 4) {
      await 쉬기(150);
      const 지금 = await 위치(game);
      멎음 = Math.hypot(지금[0] - 앞[0], 지금[1] - 앞[1]) < 0.05 ? 멎음 + 1 : 0;
      앞 = 지금;
    }
  } finally {
    await game.keyUp(키);
  }
  return 앞;
}

async function 들어가기(game: GameDriver, 맵: string) {
  if ((await 장면(game)) === 'MainMenu') await 캐릭터선택으로(game);
  else if ((await 장면(game)) !== 'CharSelectLocal') await 로비로(game);
  return 스테이지로(game, 맵);
}

export async function 맵만들어가기(game: GameDriver, 맵: string) {
  const 판 = await 들어가기(game, 맵);
  return { 맵, 장면: await 장면(game), 초: 판.초, 자리: await 위치(game).catch(() => null) };
}

export async function 맵값다시읽기(game: GameDriver, 맵: string) {
  const 뿌리 = await 경로들(game, '/*');
  const 길뿌리들 = 뿌리.filter((p) => p.startsWith('/MonsterPath'));
  const 길: Record<string, unknown[]> = {};
  const 출현: unknown[] = [];
  for (const 길뿌리 of 길뿌리들) {
    for (const p of await 경로들(game, `${길뿌리}//*`)) {
      const 이름 = p.split('/').pop() ?? '';
      const m = 이름.match(/^WayPoint(\d+)_/);
      if (m) (길[`길${m[1]}`] ??= []).push(둘(await 위치(game, p).catch(() => null)));
      else if (p.includes('/MonsterSpawner/')) 출현.push(둘(await 위치(game, p).catch(() => null)));
    }
  }
  const 출현기 = (await 경로들(game, '//*[@name=MonsterSpawner]'))[0] ?? '';
  const 고기칸: Record<string, unknown> = {};
  for (const 칸 of ['StartMeat', 'StartMeatPerLane', 'LaneCount']) 고기칸[칸] = await game.get(출현기, `MonsterSpawner.${칸}`).catch(() => '?');
  const 막음: Record<string, unknown> = {};
  for (const r of 뿌리.filter((p) => p.startsWith('/PlantBlocking') || p === '/Water')) {
    const 아래 = await 경로들(game, `${r}//*`);
    const 조각: string[] = [];
    for (const p of 아래.slice(0, 80)) {
      const q = await 위치(game, p).catch(() => null);
      const k = await game.get(p, 'Transform.lossyScale').catch(() => null);
      if (q) 조각.push(`${q[0].toFixed(1)},${q[1].toFixed(1)}${Array.isArray(k) ? ` ${Number(k[0]).toFixed(1)}x${Number(k[2]).toFixed(1)}` : ''}`);
    }
    막음[r] = { 수: 아래.length, 조각 };
  }
  const 시작 = await 위치(game);
  const 걸음: Record<string, unknown> = { 시작: 둘(시작) };
  for (const 키 of ['UpArrow', 'DownArrow', 'LeftArrow', 'RightArrow']) {
    await 걸어가기(game, 시작[0], 시작[1], 4, 0.5);
    걸음[키] = 둘(await 끝까지(game, 키));
  }
  return {
    맵,
    장면: await 장면(game),
    세계수: { 자리: 둘(await 위치(game, 주소.세계수).catch(() => null)), 체력: await game.get(주소.세계수, 'Lumikantle.LumikantleHP.Value').catch(() => '?') },
    고기: await game.text(주소.고기).catch(() => '?'),
    고기칸,
    결과글자리: ((await 더(game).findAll('/BossRoomHudCanvas/EndingUIRoot/EndingUI/*/Txt', { inactive: true }).catch(() => [])) as { path: string }[]).map((o) => o.path),
    길끝: Object.fromEntries(Object.entries(길).map(([k, v]) => [k, { 수: v.length, 끝: v[v.length - 1] }])),
    출현,
    막음,
    걸음,
  };
}

export async function 길점읽기(game: GameDriver) {
  const 뿌리 = (await 경로들(game, '/*')).filter((p) => p.startsWith('/MonsterPath'));
  const 점: [string, number, number][] = [];
  for (const r of 뿌리) {
    for (const p of await 경로들(game, `${r}//*`)) {
      const q = await 위치(game, p).catch(() => null);
      if (q) 점.push([p.slice(r.length + 1), Number(q[0].toFixed(1)), Number(q[1].toFixed(1))]);
    }
  }
  const 출현기 = (await 경로들(game, '//*[@name=MonsterSpawner]'))[0] ?? '';
  return { 장면: await 장면(game), 출현기, PreTime: await game.get(출현기, 'MonsterSpawner.PreTime').catch(() => '?'), 점 };
}

const 미리보기주소 = "//*[contains(@name,'_Preview(Clone)')]";
const 영문: Record<string, string> = { 불꽃: 'RedFlower', '쌍둥이 꽃': 'Blaster', '눈 버섯': 'Mushroom', 독뿡이: 'Poisoner', 아기별꽃: 'Sniper' };
const 미리보기 = async (game: GameDriver) => (await 경로들(game, 미리보기주소))[0] ?? null;

export async function 미리보기띄우기(game: GameDriver, 종류: string) {
  if ((await 미리보기(game)) === null) {
    await game.key('X');
    for (let i = 0; i < 10 && (await 미리보기(game)) === null; i++) await 쉬기(150);
  }
  for (let i = 0; i < 5; i++) {
    const p = await 미리보기(game);
    if (p !== null && p.includes(`${영문[종류] ?? 종류}_Level`)) break;
    await game.key('E');
    for (let j = 0; j < 8; j++) {
      await 쉬기(120);
      const q = await 미리보기(game);
      if (q !== null && q !== p) break;
    }
  }
  return { 미리보기: await 미리보기(game), 장면: await 장면(game) };
}
