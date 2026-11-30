import type { GameDriver } from '@platform/kit';

import { 로비로 } from './cat.helper.js';
import { 식물셋 } from './learn.helper.js';
import { 지키기, 캐릭터선택으로 } from './play.helper.js';
import { 걸어가기, 바닥고기, 쉬기, 스테이지로, 여러곳심기, 장면, 판상태, 위치, 더 } from './stage.helper.js';

async function 맵제목(game: GameDriver): Promise<string | null> {
  const 모두 = ((await 더(game).findAll('//*[@name=MapTitleText]').catch(() => [])) as { text?: string; active?: false }[]).filter((o) => o.active !== false);
  return 모두[0]?.text ?? null;
}

export async function 맵으로(game: GameDriver, 맵 = '소심한 눈사람', 식물들: string[] | null = null) {
  if ((await 장면(game)) === 'MainMenu') {
    await game.click('QuickStartBtn');
    await 쉬기(1000);
  }
  const 들어감 = await 캐릭터선택으로(game);
  const 칸 = 식물들 === null ? [] : await 식물셋(game, 식물들);
  if (식물들 !== null && (await 맵제목(game)) === null) {
    await game.key('DownArrow');
    await 쉬기(400);
    await game.key('Return');
    for (let i = 0; i < 8 && (await 맵제목(game)) === null; i++) await 쉬기(500);
  }
  const 판 = await 스테이지로(game, 맵);
  return { 들어감, 칸, 판, 장면: await 장면(game), 상태: await 판상태(game).catch(() => null) };
}

export async function 뿌리목록(game: GameDriver) {
  const 모두 = ((await 더(game).findAll('/*').catch(() => [])) as { path: string; active?: false }[]);
  return 모두.map((o) => `${o.path}${o.active === false ? ' (꺼짐)' : ''}`);
}

const 둘 = (p: [number, number] | null) => (p === null ? null : [Number(p[0].toFixed(1)), Number(p[1].toFixed(1))]);

async function 끝까지걷기(game: GameDriver, 키: string, 한도초 = 5): Promise<[number, number]> {
  let 앞 = await 위치(game);
  let 멎음 = 0;
  const 끝 = Date.now() + 한도초 * 1000;
  await game.keyDown(키);
  try {
    while (Date.now() < 끝) {
      await 쉬기(150);
      const 지금 = await 위치(game);
      멎음 = Math.hypot(지금[0] - 앞[0], 지금[1] - 앞[1]) < 0.05 ? 멎음 + 1 : 0;
      앞 = 지금;
      if (멎음 >= 4) break;
    }
  } finally {
    await game.keyUp(키);
  }
  return 앞;
}

export async function 맵읽기(game: GameDriver, 길뿌리 = '/MonsterPath_bossroom3', 막음뿌리 = '/PlantBlocking_Pat_3', 걸어볼까 = true) {
  const 길: Record<string, unknown[]> = {};
  for (const o of (await 더(game).findAll(`${길뿌리}/*`).catch(() => [])) as { path: string }[]) {
    const 이름 = o.path.slice(길뿌리.length + 1);
    const m = 이름.match(/^WayPoint(\d+)_/);
    const 묶 = m ? `길${m[1]}` : 이름;
    (길[묶] ??= []).push(둘(await 위치(game, o.path).catch(() => null)));
  }
  const 막음: string[] = [];
  for (const o of (await 더(game).findAll(`${막음뿌리}//*`).catch(() => [])) as { path: string }[]) {
    const p = await 위치(game, o.path).catch(() => null);
    const s = await game.get(o.path, 'Transform.lossyScale').catch(() => null);
    if (p) 막음.push(`${p[0].toFixed(1)},${p[1].toFixed(1)}${Array.isArray(s) ? ` ${Number(s[0]).toFixed(1)}x${Number(s[2]).toFixed(1)}` : ''}`);
  }
  const 출현기 = `${길뿌리}/MonsterSpawner`;
  const 출현: Record<string, unknown> = {};
  for (const 칸 of ['PreTime', 'StartMeat', 'StartMeatPerLane', 'LaneCount', 'SpawnPos.Count', 'WaveDatas.Count', 'BreakTimes.Count', 'm_VoteWaveIndex']) 출현[칸] = await game.get(출현기, `MonsterSpawner.${칸}`).catch(() => '?');
  const 시작 = await 위치(game);
  const 걸음: Record<string, unknown> = { 시작: 둘(시작) };
  if (걸어볼까) {
    for (const 키 of ['UpArrow', 'DownArrow', 'LeftArrow', 'RightArrow']) {
      await 걸어가기(game, 시작[0], 시작[1], 4, 0.5);
      const 끝 = await 끝까지걷기(game, 키, 4);
      걸음[키] = 둘(끝);
    }
  }
  return {
    장면: await 장면(game),
    세계수: 둘(await 위치(game, '/Lumikantle').catch(() => null)),
    물: 둘(await 위치(game, '/Water').catch(() => null)),
    길,
    막음,
    출현,
    걸음,
    상태: await 판상태(game),
  };
}

export async function 고기자리(game: GameDriver, 심을: [number, number][] = [[24.9, 27.1], [17.5, 27.1]], 장넘김들: number[] = [1, 1], 한도초 = 50) {
  const 시작 = Date.now();
  const 심음 = await 여러곳심기(game, 심을, 0, 장넘김들);
  await 걸어가기(game, 21, 30, 5, 0.5);
  const 아래끝 = 둘(await 끝까지걷기(game, 'DownArrow', 5));
  const 본고기 = new Map<string, number>();
  let 마지막 = await 판상태(game);
  while (Date.now() - 시작 < 한도초 * 1000) {
    for (const [x, z] of await 바닥고기(game)) 본고기.set(`${x.toFixed(0)},${z.toFixed(0)}`, (본고기.get(`${x.toFixed(0)},${z.toFixed(0)}`) ?? 0) + 1);
    마지막 = await 판상태(game);
    await 쉬기(1500);
  }
  return { 심음: 심음.결과, 아래끝, 고기: [...본고기.keys()], 상태: 마지막 };
}

async function 자리글(game: GameDriver, 주소: string) {
  return 둘(await 위치(game, 주소).catch(() => null));
}

export async function 새맵읽기(game: GameDriver) {
  const 뿌리 = ((await 더(game).findAll('/*').catch(() => [])) as { path: string }[]).map((o) => o.path);
  const 길뿌리 = 뿌리.find((p) => p.startsWith('/MonsterPath')) ?? '';
  const 막음뿌리들 = 뿌리.filter((p) => p.startsWith('/PlantBlocking'));
  const 읽음 = await 맵읽기(game, 길뿌리, 막음뿌리들[0] ?? '/PlantBlocking', true);
  const 막음더: Record<string, string[]> = {};
  for (const 막뿌리 of 막음뿌리들.slice(1)) {
    막음더[막뿌리] = [];
    for (const o of ((await 더(game).findAll(`${막뿌리}//*`).catch(() => [])) as { path: string }[]).slice(0, 60)) {
      const p = await 위치(game, o.path).catch(() => null);
      const s = await game.get(o.path, 'Transform.lossyScale').catch(() => null);
      if (p) 막음더[막뿌리].push(`${p[0].toFixed(1)},${p[1].toFixed(1)}${Array.isArray(s) ? ` ${Number(s[0]).toFixed(1)}x${Number(s[2]).toFixed(1)}` : ''}`);
    }
  }
  const 출현자리: Record<string, unknown> = {};
  for (const o of (await 더(game).findAll(`${길뿌리}/MonsterSpawner/*`).catch(() => [])) as { path: string }[]) 출현자리[o.path.split('/').pop()!] = await 자리글(game, o.path);
  const 고양이자리: Record<string, unknown> = {};
  for (const o of (await 더(game).findAll('/BossRoomState/*').catch(() => [])) as { path: string }[]) 고양이자리[o.path.split('/').pop()!] = await 자리글(game, o.path);
  const 땅: Record<string, unknown> = {};
  for (const o of (await 더(game).findAll('/NavMesh Surface/*').catch(() => [])) as { path: string }[]) 땅[o.path.split('/').pop()!] = await 자리글(game, o.path);
  const 빨간원: unknown[] = [];
  for (const o of (await 더(game).findAll("//*[contains(@name,'Area_generic_Red_Re')]").catch(() => [])) as { path: string }[]) 빨간원.push(await 자리글(game, o.path));
  const 무기 = ((await 더(game).findAll('/Player(Clone)//WeaponSlot/*').catch(() => [])) as { path: string }[]).map((o) => o.path.split('/').pop());
  const 무기번호 = await game.get('/Player(Clone)', 'PlayerGraphics.weaponGraphicIndex.Value').catch(() => '?');
  return { 무기, 무기번호, 뿌리: 뿌리.filter((p) => !/Manager|Network|Steam|Plugin|Loading|Localization|Runner|Callbacks|Updater|GlobalSetting|SceneLoader|EnvironmentManager|GameDataSource|Main App|ClientMusic|Minimoo/.test(p)), 막음뿌리들, ...읽음, 막음더, 출현자리, 고양이자리, 땅, 빨간원 };
}

const 결과글주소 = '/BossRoomHudCanvas/EndingUIRoot/EndingUI/Def/Txt';

export async function 결과창(game: GameDriver, 한도초 = 20) {
  const 끝 = Date.now() + 한도초 * 1000;
  while (Date.now() < 끝) {
    const 글 = await game.text(결과글주소).catch(() => null);
    if (글 !== null && 글.trim() !== '') return { 결과: 글, 세계수: (await 판상태(game)).세계수 };
    const 안내 = await game.find('/BossRoomHudCanvas/EndingUIRoot/EndingUI/CeremonyContinueGuide').catch(() => null);
    if (안내 !== null) await game.key('Return');
    await 쉬기(1000);
  }
  return { 결과: null, 세계수: (await 판상태(game)).세계수 };
}

export async function 자리들(game: GameDriver, 무늬: string, 한도 = 60) {
  const 모두 = ((await 더(game).findAll(무늬).catch(() => [])) as { path: string }[]).slice(0, 한도);
  const 줄: string[] = [];
  for (const o of 모두) {
    const 자리 = await 위치(game, o.path).catch(() => null);
    const 크기 = await game.get(o.path, 'Transform.lossyScale').catch(() => null);
    const 크 = Array.isArray(크기) ? ` ${Number(크기[0]).toFixed(1)}x${Number(크기[2]).toFixed(1)}` : '';
    줄.push(`${o.path} ${자리 ? `(${자리[0].toFixed(1)},${자리[1].toFixed(1)})` : '?'}${크}`);
  }
  return 줄;
}

export async function 다른맵으로(game: GameDriver, 맵: string) {
  const 로비 = await 로비로(game);
  return { 로비, ...(await 맵으로(game, 맵)) };
}

export async function 지키고결과(game: GameDriver, 초: number, 더자리: [number, number][] = [], 먹일선 = 0.6, 더장: number[] = []) {
  const 지킴 = await 지키기(game, 초, 더자리, 10, 먹일선, false, 더장);
  const 끝 = 지킴.이김 || (await 판상태(game)).끝 ? await 결과창(game) : null;
  return { 이김: 지킴.이김, 결과: 끝?.결과 ?? null, 상태: await 판상태(game), 기록: 지킴.기록.slice(-12) };
}

export async function 웨이브까지지키기(game: GameDriver, 웨이브: string, 더초 = 15, 한도초 = 80, 더자리: [number, number][] = [], 더장: number[] = []) {
  const 시작 = Date.now();
  let 닿은때: number | null = null;
  const 줄: string[] = [];
  while (Date.now() - 시작 < 한도초 * 1000) {
    const 지킴 = await 지키기(game, 5, 더자리, 10, 0.6, false, 더장);
    const 지금 = await 판상태(game);
    줄.push(`${((Date.now() - 시작) / 1000).toFixed(0)}s ${지금.웨이브} 나무${지금.세계수} 남${지금.남은}`);
    if (지킴.이김 || 지금.끝) break;
    if (닿은때 === null && 지금.웨이브.startsWith(웨이브)) 닿은때 = Date.now();
    if (닿은때 !== null && Date.now() - 닿은때 >= 더초 * 1000) break;
  }
  return { 줄: 줄.slice(-10), 상태: await 판상태(game) };
}
