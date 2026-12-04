import type { GameDriver } from '@platform/kit';

import { 걸어가기, 고양이, 쉬기, 위치 } from './move.helper.js';

export const 고기수 = async (game: GameDriver) => Number(await game.get(고양이, 'PlayerStatus.MeatNum.Value').catch(() => NaN));

export async function 미리보기(game: GameDriver): Promise<string | null> {
  let 미리: { path: string }[];
  try {
    미리 = await game.findAll("//*[contains(@name,'_Preview(Clone)')]");
  } catch (오류) {
    throw new Error(`심기 카드 미리보기를 찾다가 오류가 났다: ${String(오류)}`);
  }
  return 미리[0]?.path ?? null;
}

export async function 판정(game: GameDriver, 주소: string) {
  const 읽 = async (칸: string) => String(await game.get(주소, `PlantPreview.${칸}`).catch(() => '?'));
  return { IsPlantable: await 읽('IsPlantable'), IsPositionFree: await 읽('IsPositionFree'), HasEnoughMeat: await 읽('HasEnoughMeat'), IsArroundLumikantle: await 읽('IsArroundLumikantle') };
}

export async function 심긴식물(game: GameDriver) {
  const 모두 = (await game.findAll("/PooledObjectsRoot/*/*[contains(@name,'_Level')]").catch(() => [])) as { path: string }[];
  const 줄: { 주소: string; x: number; z: number }[] = [];
  for (const p of 모두) {
    if (!/_Level\d\(Clone\)$/.test(p.path.split('/').pop() ?? '')) continue;
    const [x, z] = await 위치(game, p.path).catch(() => [NaN, NaN] as [number, number]);
    줄.push({ 주소: p.path, x, z });
  }
  return 줄;
}

export async function 여기심기(game: GameDriver, 카드번호 = 0) {
  const 고기앞 = await 고기수(game);
  const 식물앞 = (await 심긴식물(game)).length;
  let 미 = await 미리보기(game);
  if (미 === null) {
    await game.key('X');
    await 쉬기(700);
    미 = await 미리보기(game);
  }
  if (미 === null) return { 못함: '미리보기가 안 뜸', 고기앞 };
  for (let i = 0; i < 카드번호; i++) {
    await game.key('E');
    await 쉬기(300);
    미 = (await 미리보기(game)) ?? 미;
  }
  const 판 = await 판정(game, 미);
  const 이름 = 미.split('/').pop();
  await game.key('X');
  await 쉬기(1200);
  const 식물 = await 심긴식물(game);
  return { 자리: await 위치(game), 미리보기: 이름, 판정: 판, 고기앞, 고기뒤: await 고기수(game), 식물앞, 식물뒤: 식물.length, 새식물: 식물.slice(-1)[0], 미리보기남음: (await 미리보기(game)) !== null };
}

export async function 식물값(game: GameDriver, 주소: string) {
  const 수 = async (칸: string) => Number(await game.get(주소, `PlantStatus.${칸}`).catch(() => NaN));
  return { 체력: Math.round((await 수('CurHP.Value')) * 1000) / 1000, 최대체력: await 수('MaxHP'), 먹은고기: await 수('MeatNum.Value'), 다키움고기: await 수('MaxMeatnum'), 레벨: await 수('PlantLevel') };
}

export async function 닿은식물(game: GameDriver): Promise<string> {
  try {
    return String(await game.get(고양이, 'PlayerStatus.plantInteractable.ContactedPlant'));
  } catch (오류) {
    throw new Error(`고양이가 닿은 식물을 읽다가 오류가 났다: ${String(오류)}`);
  }
}

export async function 식물에붙기(game: GameDriver, 식물: { x: number; z: number }) {
  const 줄: { 떨어짐: number; 닿음: string }[] = [];
  for (const d of [1.3, 1.1, 0.9, 0.7, 0.5]) {
    await 걸어가기(game, 식물.x - d, 식물.z, 6, 0.15);
    await game.key('RightArrow', { duration: 0.05 });
    await 쉬기(300);
    const 닿음 = await 닿은식물(game);
    const 자리 = await 위치(game);
    줄.push({ 떨어짐: Math.round(Math.hypot(자리[0] - 식물.x, 자리[1] - 식물.z) * 100) / 100, 닿음 });
    if (닿음 !== 'null' && 닿음 !== '') break;
  }
  return 줄;
}

export async function 가까운식물(game: GameDriver) {
  const 나 = await 위치(game);
  return (await 심긴식물(game)).sort((a, b) => Math.hypot(a.x - 나[0], a.z - 나[1]) - Math.hypot(b.x - 나[0], b.z - 나[1]))[0];
}

export async function 레벨까지키우기(game: GameDriver, 목표 = 5, 누름초 = 0.6, 최대 = 40) {
  const 줄: { 번: number; 이름: string; 레벨: number; 먹은고기: number; 다키움고기: number; 체력: number; 내고기: number }[] = [];
  let 식물 = await 가까운식물(game);
  if (식물 === undefined) return { 못함: '식물 없음', 줄 };
  const 붙기 = await 식물에붙기(game, 식물);
  for (let i = 0; i < 최대; i++) {
    식물 = (await 가까운식물(game)) ?? 식물;
    const v = await 식물값(game, 식물.주소);
    줄.push({ 번: i, 이름: 식물.주소.split('/').pop() ?? '', 레벨: v.레벨, 먹은고기: v.먹은고기, 다키움고기: v.다키움고기, 체력: v.체력, 내고기: await 고기수(game) });
    if (v.레벨 >= 목표 || 줄[줄.length - 1].내고기 <= 0) break;
    if ((await 닿은식물(game)) === 'null') await 식물에붙기(game, 식물);
    await game.key('C', { duration: 누름초 });
    await 쉬기(400);
  }
  return { 붙기, 줄 };
}

export async function 카드닫기(game: GameDriver) {
  if ((await 미리보기(game)) !== null) {
    await game.key('F', { duration: 0.1 });
    await 쉬기(400);
  }
}

export async function 카드셋보기(game: GameDriver, 심을번호 = -1) {
  await 카드닫기(game);
  await game.key('X');
  await 쉬기(600);
  const 본: { 번호: number; 미리보기: string; 판정: unknown }[] = [];
  for (let i = 0; i < 4; i++) {
    const 미 = await 미리보기(game);
    if (미 === null) break;
    본.push({ 번호: i, 미리보기: 미.split('/').pop() ?? '', 판정: await 판정(game, 미) });
    if (i === 심을번호) {
      const 앞 = await 고기수(game);
      await game.key('X');
      await 쉬기(900);
      return { 본, 심음: { 앞, 뒤: await 고기수(game) } };
    }
    await game.key('E');
    await 쉬기(500);
  }
  await 카드닫기(game);
  return { 본 };
}

export async function 켜진식물(game: GameDriver, 종류: string): Promise<string | null> {
  return (await game.findAll(`/PooledObjectsRoot/*/*[contains(@name,'${종류}_Level')]`)).find((x) => /_Level\d\(Clone\)$/.test(x.path))?.path ?? null;
}

export async function 제자리심기(game: GameDriver, 종류: string): Promise<void> {
  const 본: string[] = [];
  for (const 방향 of ['UpArrow', 'DownArrow', 'LeftArrow', 'RightArrow']) {
    await game.key(방향, { duration: 0.05 });
    let 미 = await 미리보기(game);
    if (미 === null) {
      await game.key('X');
      await game.waitFor("//*[contains(@name,'_Preview(Clone)')]", { timeoutMs: 3_000 });
      미 = await 미리보기(game);
    }
    const 본카드: string[] = [];
    while (미 !== null && !미.includes(`/${종류}_Level_1_Preview`) && 본카드.length < 6) {
      const 앞 = 미;
      본카드.push(앞.split('/').pop() ?? 앞);
      await game.key('E');
      for (let i = 0; i < 20 && (미 = await 미리보기(game)) === 앞; i++) await 쉬기(100);
    }
    if (미 === null) throw new Error(`${방향} 를 보고 X 를 눌러도 심기 미리보기가 안 떴다`);
    if (!미.includes(`/${종류}_Level_1_Preview`)) throw new Error(`카드를 넘겨도 ${종류} 가 없다: ${[...본카드, 미].join(' · ')}`);
    const 심김 = (await 판정(game, 미)).IsPlantable;
    본.push(`${방향} ${심김}`);
    if (심김 === 'true') {
      await game.key('X');
      for (let i = 0; i < 30 && (await 켜진식물(game, 종류)) === null; i++) await 쉬기(100);
      if ((await 켜진식물(game, 종류)) !== null) return;
      throw new Error(`${방향} 를 보고 X 를 눌렀는데 ${종류} 가 안 심겼다 (고기 ${await 고기수(game)})`);
    }
    await game.key('F', { duration: 0.1 });
    await game.waitFor("//*[contains(@name,'_Preview(Clone)')]", { gone: true, timeoutMs: 3_000 });
  }
  throw new Error(`제자리에서 네 방향 다 ${종류} 를 심을 수 없다 (${본.join(' · ')})`);
}
