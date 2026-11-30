import type { GameDriver } from '@platform/kit';

import { 한곳판정 } from './prop.helper.js';
import { 걸어가기, 거리, 더, 쉬기, 심긴식물, 심기, 오른쪽보기, 위치, 주소, 판상태 } from './stage.helper.js';

const 수 = async (game: GameDriver, 곳: string, 칸: string) => Number(await game.get(곳, 칸).catch(() => NaN));
const 글 = async (game: GameDriver, 곳: string, 칸: string) => String(await game.get(곳, 칸).catch(() => '?'));
const 둘째자리 = (v: number) => Math.round(v * 100) / 100;

async function 고양이값(game: GameDriver) {
  return {
    무기: await 수(game, 주소.고양이, 'GraphicsHandler.weaponGraphicIndex.Value'),
    악마: await 글(game, 주소.고양이, 'PlayerStatus.IsDevil.Value'),
    고양이: await 글(game, 주소.고양이, 'PlayerStatus.Data.name'),
  };
}

async function 아래로끝까지(game: GameDriver, 초: number): Promise<number> {
  await game.keyDown('DownArrow');
  await 쉬기(초 * 1000);
  await game.keyUp('DownArrow');
  await 쉬기(200);
  return (await 위치(game))[1];
}

export async function 첫맵카운트(game: GameDriver) {
  const s0 = await 판상태(game);
  const 처음 = { 웨이브: s0.웨이브, 고기: s0.고기, 세계수: s0.세계수, ...(await 고양이값(game)) };
  const 앞고기 = s0.고기;
  const 심음 = await 심기(game, 0, 3);
  await 쉬기(500);
  const 시작심기 = { 됐다: 심음.심음, 줄음: 앞고기 - (await 판상태(game)).고기, 웨이브: (await 판상태(game)).웨이브 };
  const 첫식물 = (await 심긴식물(game))[0] ?? null;
  let 알림: string | null = null;
  let 마지막알림: string | null = null;
  let 웨이브전체력 = NaN;
  const 끝 = Date.now() + 25_000;
  while (Date.now() < 끝) {
    const s = await 판상태(game);
    if (알림 === null) {
      const t = ((await game.text('//*[@name=StartMessageText]').catch(() => '')) || '').replace(/<[^>]*>/g, '').trim();
      if (t !== '') 알림 = t;
    }
    const 지금글 = ((await game.text('//*[@name=StartMessageText]').catch(() => '')) || '').replace(/<[^>]*>/g, '').trim();
    if (지금글 !== '') 마지막알림 = 지금글;
    if (s.웨이브.startsWith('1/')) break;
    if (첫식물 !== null) 웨이브전체력 = await 수(game, 첫식물.주소, 'PlantStatus.CurHP.Value');
    await 쉬기(150);
  }
  const t0 = Date.now();
  const h0 = 첫식물 === null ? NaN : await 수(game, 첫식물.주소, 'PlantStatus.CurHP.Value');
  const 장식곁 = await 한곳판정(game, '시작 장식 곁', 19.5, 30.0);
  const 왼자리 = await 한곳판정(game, '16.8 29.9', 16.8, 29.9);
  const h1 = 첫식물 === null ? NaN : await 수(game, 첫식물.주소, 'PlantStatus.CurHP.Value');
  const 초당 = (h0 - h1) / ((Date.now() - t0) / 1000);
  const 아래앞 = (await 걸어가기(game, 16.4, 26.5, 5, 0.4)).자리;
  const 아래z = await 아래로끝까지(game, 2);
  let 키움: Record<string, unknown> | null = null;
  if (첫식물 !== null) {
    await 걸어가기(game, 첫식물.x - 1.3, 첫식물.z, 5, 0.35);
    await 오른쪽보기(game);
    const 비앞 = (await 수(game, 첫식물.주소, 'PlantStatus.CurHP.Value')) / 5;
    let 레벨 = 1;
    let 뒤주소 = 첫식물.주소;
    for (let i = 0; i < 6 && 레벨 === 1; i++) {
      await game.key('C', { duration: 0.6 });
      await 쉬기(500);
      const p = (await 심긴식물(game)).sort((a, b) => 거리([a.x, a.z], [첫식물.x, 첫식물.z]) - 거리([b.x, b.z], [첫식물.x, 첫식물.z]))[0];
      if (p !== undefined) {
        레벨 = p.레벨;
        뒤주소 = p.주소;
      }
    }
    const 비뒤 = (await 수(game, 뒤주소, 'PlantStatus.CurHP.Value')) / (await 수(game, 뒤주소, 'PlantStatus.MaxHP'));
    키움 = { 레벨, 비앞: 둘째자리(비앞), 비뒤: 둘째자리(비뒤), ...(레벨 === 2 ? { 안참: 비뒤 < 0.999 } : {}) };
  }
  return {
    재첫2: {
      처음,
      시작심기,
      장식곁: { 닿음: 장식곁.닿음, IsPlantable: String(장식곁.IsPlantable), IsPositionFree: String(장식곁.IsPositionFree), IsArroundLumikantle: String(장식곁.IsArroundLumikantle) },
      왼자리: { 닿음: 왼자리.닿음, IsPlantable: String(왼자리.IsPlantable), IsPositionFree: String(왼자리.IsPositionFree) },
      아래막힘: 아래z > 23,
      아래앞: 아래앞.map(둘째자리),
      아래z: 둘째자리(아래z),
      알림,
      마지막알림,
      체력: { 웨이브전: 둘째자리(웨이브전체력), 웨이브전그대로: 웨이브전체력 === 5, 판정동안줆: h1 < h0, 초당: 둘째자리(초당) },
      키움,
      끝: await 판상태(game),
    },
  };
}

export async function 장면만(game: GameDriver) {
  return { 장면: (await 더(game).scenes()).active };
}

export async function 첫웨이브보기(game: GameDriver, 키: string, 초 = 50) {
  const 본 = new Map<string, { 종류: string; 처음: [number, number] }>();
  const 끝 = Date.now() + 초 * 1000;
  while (Date.now() < 끝) {
    const 모두 = [...((await 더(game).findAll("//*[contains(@name,'Monster')]").catch(() => [])) as { path: string }[])];
    for (const o of 모두) {
      if (본.has(o.path) || !/Monster\w*\(Clone\)(\[\d+\])?$/.test(o.path) || /Effect/.test(o.path)) continue;
      const 자리 = await 위치(game, o.path).catch(() => null);
      if (자리 === null) continue;
      const 종류 = (o.path.split('/').pop() ?? '').replace(/\(Clone\).*$/, '').replace(/^B[\d_]+Monster|_Wave\d+$/g, '');
      본.set(o.path, { 종류, 처음: 자리 });
    }
    await 쉬기(300);
  }
  const 무리: { 자리: [number, number]; 수: number }[] = [];
  for (const { 처음 } of 본.values()) {
    const 곁 = 무리.find((m) => 거리(m.자리, 처음) < 8);
    if (곁 === undefined) 무리.push({ 자리: [Math.round(처음[0]), Math.round(처음[1])], 수: 1 });
    else 곁.수++;
  }
  const 큰무리 = 무리.filter((m) => m.수 >= 3).sort((a, b) => a.자리[0] - b.자리[0]);
  const 종류들 = [...new Set([...본.values()].map((v) => v.종류))].sort();
  return { [키]: { 마리: 본.size, 출현수: 큰무리.length, 출현: 큰무리.map((m) => `${m.자리[0]},${m.자리[1]}:${m.수}`).join(' '), 종류: 종류들.join(',') } };
}
