import type { GameDriver } from '@platform/kit';
import { 웨이브넘기기 } from '@platform/kit/parts';

import { 판화면 } from '../pages/stage-hud.page.js';

import { 걸어가기, 쉬기, 위치 } from './move.helper.js';
import { 눈사람남은악마치우기, 출현기자리 } from './observe.helper.js';
import { 가까운식물, 식물에붙기, 심긴식물, 여기심기 } from './plant.helper.js';

const 불꽃 = '/PooledObjectsRoot/RedFlower_Level1/RedFlower_Level1(Clone)';
const 불꽃체력막대 = "//*[@name='PlantUI(Clone)']/Pivot/Visual/MeatBack/HPBack/Bar/Bar_Green";
const 받침대안내 = "//*[@name='CeremonyContinueGuide']";
const 미니맵 = '/MinimapCanvas/MinimapRoot/Minimap';
const 큰유령 = "/PooledObjectsRoot/*/*[contains(@name,'MonsterGhostBig')]";

export async function 기다리기(초: number): Promise<void> {
  const 끝 = Date.now() + 초 * 1000;
  while (Date.now() < 끝) await 쉬기(Math.min(250, 끝 - Date.now()));
}

export async function 시작뒤까지기다리기(시작ms: number, 초: number): Promise<void> {
  const 끝 = 시작ms + 초 * 1000;
  while (Date.now() < 끝) await 쉬기(Math.min(250, 끝 - Date.now()));
}

function 남은초(글: string): number {
  const 수 = /^(\d+)s$/.exec(글);
  if (수 === null) throw new Error(`판 HUD 남은 시간 글을 초로 못 읽었다: "${글}"`);
  return Number(수[1]);
}

export async function 다음웨이브시각까지기다리기(game: GameDriver, 여유초 = 3, 한도초 = 120): Promise<boolean> {
  const 판 = await 판화면.지금(game);
  const 끝 = Date.now() + 한도초 * 1000;
  let 앞초 = 남은초(await 판.남은시간글());
  for (;;) {
    await 쉬기(250);
    const 초 = 남은초(await 판.남은시간글());
    if (초 <= 0 || 초 > 앞초) break;
    if (Date.now() >= 끝) return false;
    앞초 = 초;
  }
  await 기다리기(여유초);
  return true;
}

export async function 웨이브1시작시각(game: GameDriver, 한도초 = 40): Promise<number | null> {
  const 판 = await 판화면.지금(game);
  const 끝 = Date.now() + 한도초 * 1000;
  for (;;) {
    if (!(await 판.웨이브글()).startsWith('0/')) return Date.now();
    if (Date.now() >= 끝) return null;
    await 쉬기(100);
  }
}

export async function 남은악마수안정될때까지(game: GameDriver, 안정초 = 3, 한도초 = 60): Promise<string> {
  const 판 = await 판화면.지금(game);
  const 끝 = Date.now() + 한도초 * 1000;
  let 값 = await 판.남은악마글();
  let 바뀐때 = Date.now();
  while (Date.now() < 끝) {
    await 쉬기(500);
    const 새값 = await 판.남은악마글();
    if (새값 !== 값) {
      값 = 새값;
      바뀐때 = Date.now();
    } else if (Date.now() - 바뀐때 >= 안정초 * 1000) {
      break;
    }
  }
  return 값;
}

export async function 받침대안내가뜰때까지(game: GameDriver, 한도초 = 30): Promise<boolean> {
  return game.waitFor(받침대안내, { timeoutMs: 한도초 * 1000 }).then(() => true, () => false);
}

export async function 미니맵내표시가뜰때까지(game: GameDriver, 한도초 = 10): Promise<boolean> {
  return game.waitFor(`${미니맵}/PlayerMinimapIcon(Clone)/Mask/Image`, { timeoutMs: 한도초 * 1000 }).then(() => true, () => false);
}

export async function 미니맵악마표시가뜰때까지(game: GameDriver, 한도초 = 20): Promise<boolean> {
  const 끝 = Date.now() + 한도초 * 1000;
  for (;;) {
    if ((await game.findAll(`${미니맵}/MinimapIcon(Clone)/Image`)).length > 0) return true;
    if (Date.now() >= 끝) return false;
    await 쉬기(300);
  }
}

export async function 불꽃심기(game: GameDriver): Promise<void> {
  const 설자리: [number, number] = [23, 34];
  await 걸어가기(game, 설자리[0], 설자리[1], 8, 0.25, true);
  await game.key('RightArrow', { duration: 0.08 });
  const 심기 = (await 여기심기(game, 0)) as { 못함?: string; 고기앞?: number; 고기뒤?: number };
  if (심기.못함 !== undefined || 심기.고기뒤 === 심기.고기앞) throw new Error(`불 꽃을 못 심었다: ${JSON.stringify(심기)}`);
}

export async function 불꽃이있나(game: GameDriver): Promise<boolean> {
  return (await game.find(불꽃)) !== null;
}

async function 불꽃체력(game: GameDriver): Promise<number | null> {
  try {
    return Number(await game.get(불꽃, 'PlantStatus.CurHP.Value'));
  } catch (오류) {
    if ((await game.find(불꽃)) === null) return null;
    throw 오류;
  }
}

export async function 불꽃체력읽기(game: GameDriver): Promise<number> {
  const 값 = await 불꽃체력(game);
  if (값 === null || Number.isNaN(값)) throw new Error('불 꽃 체력을 숫자로 못 읽었다');
  return 값;
}

export async function 불꽃처치까지살려두기(game: GameDriver, 목표: number, 한도초 = 300): Promise<boolean> {
  const 판 = await 판화면.지금(game);
  const 끝 = Date.now() + 한도초 * 1000;
  while (Date.now() < 끝) {
    if (Number(await 판.처치글()) >= 목표) return true;
    const 체력 = await 불꽃체력(game);
    if (체력 === null) return false;
    if (체력 < 4) {
      const 식물 = await 가까운식물(game);
      if (식물 !== undefined) await 식물에붙기(game, 식물);
      await game.key('C', { duration: 0.6 });
    }
    await 쉬기(1000);
  }
  return false;
}

export async function 불꽃체력이아래로갈때까지(game: GameDriver, 기준: number, 한도초 = 60): Promise<boolean> {
  const 끝 = Date.now() + 한도초 * 1000;
  for (;;) {
    const 체력 = await 불꽃체력(game);
    if (체력 !== null && 체력 < 기준) return true;
    if (체력 === null || Date.now() >= 끝) return false;
    await 쉬기(250);
  }
}

const 둘째자리 = (값: number): number => Math.round(값 * 100) / 100;

export async function 불꽃체력막대가비율과같나(game: GameDriver, 한도초 = 3): Promise<boolean> {
  const 최대 = Number(await game.get(불꽃, 'PlantStatus.TypeData.MaxHP'));
  if (Number.isNaN(최대) || 최대 <= 0) throw new Error(`불 꽃 최대 체력을 숫자로 못 읽었다: ${String(최대)}`);
  const 끝 = Date.now() + 한도초 * 1000;
  for (;;) {
    const 체력 = await 불꽃체력읽기(game);
    const 채움 = Number(await game.get(불꽃체력막대, 'Image.fillAmount'));
    if (Number.isNaN(채움)) throw new Error('불 꽃 머리 위 체력 막대 채움을 숫자로 못 읽었다');
    if (둘째자리(채움) === 둘째자리(체력 / 최대)) return true;
    if (Date.now() >= 끝) return false;
    await 쉬기(200);
  }
}

export async function 불꽃체력이0이될때까지(game: GameDriver, 한도초 = 150): Promise<number | null> {
  const 판 = await 판화면.지금(game);
  const 끝 = Date.now() + 한도초 * 1000;
  for (;;) {
    const 체력 = await 불꽃체력(game);
    if (체력 === null || 체력 <= 0) return 체력;
    if ((await 판.판이끝났나()) || Date.now() >= 끝) return 체력;
    if ((await 판.세계수체력()) <= 20) await 눈사람남은악마치우기(game);
    await 쉬기(500);
  }
}

export async function 불꽃이사라질때까지(game: GameDriver, 한도초 = 10): Promise<boolean> {
  return game.waitFor(불꽃, { gone: true, timeoutMs: 한도초 * 1000 }).then(() => true, () => false);
}

export async function 불꽃에서멀리가기(game: GameDriver): Promise<number> {
  const 식물 = (await 심긴식물(game))[0];
  if (식물 === undefined) throw new Error('심긴 식물이 없어 멀리 갈 곳을 못 정했다');
  const 멀리: [number, number] = 식물.x > 19 ? [24.5, 20] : [26, 30];
  await 걸어가기(game, 멀리[0], 멀리[1], 8, 0.5, true);
  const 나 = await 위치(game);
  return Math.round(Math.hypot(나[0] - 식물.x, 나[1] - 식물.z) * 10) / 10;
}

export async function 첫피해숫자(game: GameDriver, 한도초 = 80): Promise<string> {
  const 판 = await 판화면.지금(game);
  const 끝 = Date.now() + 한도초 * 1000;
  for (;;) {
    let 글들: string[] = [];
    try {
      글들 = await 판.피해숫자글들();
    } catch (오류) {
      if ((await game.find("//*[@name='DamageText']")) !== null) throw 오류;
    }
    const 첫 = 글들.find((글) => 글 !== '');
    if (첫 !== undefined) return 첫;
    if (Date.now() >= 끝) return '';
    await 쉬기(50);
  }
}

export async function 화면웨이브(game: GameDriver): Promise<number> {
  return Number((await (await 판화면.지금(game)).웨이브글()).split('/')[0]);
}

export async function 화면마지막웨이브(game: GameDriver): Promise<number> {
  return Number((await (await 판화면.지금(game)).웨이브글()).split('/')[1]);
}

export async function 화면웨이브까지넘기기(game: GameDriver, 출현기: string, 목표웨이브: number): Promise<boolean> {
  const 자리 = 출현기자리(game, 출현기);
  for (let 다음 = (await 화면웨이브(game)) + 1; 다음 <= 목표웨이브; 다음 = (await 화면웨이브(game)) + 1) {
    if (!(await 웨이브넘기기(game, 자리, async () => (await 화면웨이브(game)) >= 다음, { 최대넘김: 2 }))) return false;
  }
  return true;
}

export async function 마을2웨이브넘기기(game: GameDriver, 목표웨이브: number): Promise<boolean> {
  return 화면웨이브까지넘기기(game, '/MonsterPath/MonsterSpawner', 목표웨이브);
}

async function 악마체력(game: GameDriver, 주소: string): Promise<number | null> {
  try {
    return Number(await game.get(주소, 'MonsterNetworkHP.HP.Value'));
  } catch (오류) {
    if ((await game.find(주소)) === null) return null;
    throw 오류;
  }
}

export async function 살아있는큰유령종류(game: GameDriver, 한도초 = 60, 뺄종류: string[] = []): Promise<string[]> {
  const 끝 = Date.now() + 한도초 * 1000;
  for (;;) {
    const 종류 = new Set<string>();
    for (const 개체 of await game.findAll(큰유령)) {
      if (!/\(Clone\)(\[\d+\])?$/.test(개체.path.split('/').pop() ?? '')) continue;
      const 이름 = 개체.path.split('/')[2] ?? '';
      if (뺄종류.includes(이름)) continue;
      const 체력 = await 악마체력(game, 개체.path);
      if (체력 !== null && 체력 > 0) 종류.add(이름);
    }
    if (종류.size > 0 || Date.now() >= 끝) return [...종류];
    await 쉬기(1000);
  }
}
