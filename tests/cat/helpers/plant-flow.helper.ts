import type { GameDriver } from '@platform/kit';

import { 막힌자리심기, 빈땅찾아심기, 한대치기 } from './measure.helper.js';
import { 거리, 걸어가기, 고양이, 쉬기, 위치 } from './move.helper.js';
import { 가까운식물, 고기수, 닿은식물, 레벨까지키우기, 미리보기, 식물값, 식물에붙기, 카드닫기 } from './plant.helper.js';

const 먹은고기글자리 = "//*[@name='PlantUI(Clone)']//*[@name='MeatText']";
const 피해숫자자리 = "//*[@name='DamageText']";
const 불꽃미리보기 = 'RedFlower_Level_1_Preview';
const 태그뗀 = (글: string): string => 글.replace(/<[^>]+>/g, '').trim();
const 반올림 = (n: number): number => Math.round(n * 100) / 100;

export async function 달리며읽기(game: GameDriver, 달리기: boolean, 방향: string, 초: number): Promise<{ 속도: number; 스태미나: number }> {
  const 끝 = Date.now() + 초 * 1000;
  let 속도 = NaN;
  let 스태미나 = NaN;
  if (달리기) await game.keyDown('Space');
  await game.keyDown(방향);
  try {
    while (Date.now() < 끝) {
      속도 = Number(await game.get(고양이, 'PlayerMovement.MoveSpeed.Value'));
      스태미나 = Number(await game.get(고양이, 'PlayerMovement.CurStamina'));
    }
  } finally {
    await game.keyUp(방향);
    if (달리기) await game.keyUp('Space');
  }
  return { 속도, 스태미나: 반올림(스태미나) };
}

export async function 스태미나가찰때까지걷기(game: GameDriver, 방향: string, 한도초 = 10): Promise<number> {
  const 끝 = Date.now() + 한도초 * 1000;
  let 값 = Number(await game.get(고양이, 'PlayerMovement.CurStamina'));
  await game.keyDown(방향);
  try {
    while (값 < 10 && Date.now() < 끝) 값 = Number(await game.get(고양이, 'PlayerMovement.CurStamina'));
  } finally {
    await game.keyUp(방향);
  }
  return 반올림(값);
}

export async function 불꽃들(game: GameDriver): Promise<{ 주소: string; x: number; z: number }[]> {
  if ((await game.find('/PooledObjectsRoot')) === null) return [];
  const 모두 = (await game.findAll("/PooledObjectsRoot/*/*[contains(@name,'RedFlower_Level')]")) as { path: string }[];
  const 줄: { 주소: string; x: number; z: number }[] = [];
  for (const 식물 of 모두) {
    if (!/RedFlower_Level\d\(Clone\)(\[\d+\])?$/.test(식물.path)) continue;
    try {
      const [x, z] = await 위치(game, 식물.path);
      줄.push({ 주소: 식물.path, x, z });
    } catch (오류) {
      if ((await game.find(식물.path)) !== null) throw 오류;
    }
  }
  return 줄;
}

export async function 자리로가서바라보기(game: GameDriver, 자리: [number, number], 보는쪽: string, 경유: [number, number][] = []): Promise<boolean> {
  await 카드닫기(game);
  for (const [x, z] of 경유) await 걸어가기(game, x, z, 15, 0.5, true);
  const 감 = await 걸어가기(game, 자리[0], 자리[1], 15, 0.3, true);
  await game.key(보는쪽, { duration: 0.05 });
  return 감.닿음;
}

export async function 미리보기가뜰때까지(game: GameDriver, 한도초 = 5): Promise<boolean> {
  const 끝 = Date.now() + 한도초 * 1000;
  for (;;) {
    if ((await 미리보기(game)) !== null) return true;
    if (Date.now() >= 끝) return false;
    await 쉬기(150);
  }
}

export async function 미리보기가닫힐때까지(game: GameDriver, 한도초 = 5): Promise<boolean> {
  const 끝 = Date.now() + 한도초 * 1000;
  for (;;) {
    if ((await 미리보기(game)) === null) return true;
    if (Date.now() >= 끝) return false;
    await 쉬기(150);
  }
}

export async function 미리보기이름(game: GameDriver): Promise<string> {
  return ((await 미리보기(game)) ?? '').split('/').pop() ?? '';
}

export async function 카드를넘기고바뀐이름읽기(game: GameDriver): Promise<string> {
  const 앞 = await 미리보기이름(game);
  await game.key('E');
  const 끝 = Date.now() + 5000;
  let 뒤 = 앞;
  while (뒤 === 앞 && Date.now() < 끝) {
    await 쉬기(150);
    뒤 = await 미리보기이름(game);
  }
  return 뒤;
}

async function 불꽃카드로넘기기(game: GameDriver): Promise<void> {
  for (let i = 0; i < 4 && !(await 미리보기이름(game)).startsWith(불꽃미리보기); i++) await 카드를넘기고바뀐이름읽기(game);
  const 이름 = await 미리보기이름(game);
  if (!이름.startsWith(불꽃미리보기)) throw new Error(`심기 카드를 넘겨도 불 꽃 카드가 안 나온다 (지금 ${이름})`);
}

export async function 카드열고심기(game: GameDriver): Promise<{ 식물앞: number; 식물뒤: number; 고기앞: number; 고기뒤: number; 미리보기자리에불꽃: boolean }> {
  const 식물앞 = (await 불꽃들(game)).length;
  const 고기앞 = await 고기수(game);
  await game.key('X');
  if (!(await 미리보기가뜰때까지(game))) throw new Error('심기 카드를 열었는데 미리보기가 안 뜬다');
  await 불꽃카드로넘기기(game);
  const 미 = await 미리보기(game);
  const 미자리 = 미 === null ? null : await 위치(game, 미);
  await game.key('X');
  const 끝 = Date.now() + 5000;
  while ((await 불꽃들(game)).length === 식물앞 && Date.now() < 끝) await 쉬기(200);
  const 뒤 = await 불꽃들(game);
  const 가까운거리 = 미자리 === null ? Infinity : Math.min(...뒤.map((식물) => 거리([식물.x, 식물.z], 미자리)));
  await 카드닫기(game);
  return { 식물앞, 식물뒤: 뒤.length, 고기앞, 고기뒤: await 고기수(game), 미리보기자리에불꽃: 뒤.length > 식물앞 && 가까운거리 <= 1 };
}

export async function 빠르게두번심기(game: GameDriver): Promise<number> {
  const 앞 = (await 불꽃들(game)).length;
  await game.key('X');
  if (!(await 미리보기가뜰때까지(game))) throw new Error('심기 카드를 열었는데 미리보기가 안 뜬다');
  await game.key('X', { duration: 0.03 });
  await game.key('X', { duration: 0.03 });
  const 첫끝 = Date.now() + 5000;
  while ((await 불꽃들(game)).length < 앞 + 1 && Date.now() < 첫끝) await 쉬기(150);
  const 지켜볼끝 = Date.now() + 1500;
  let 최대 = (await 불꽃들(game)).length;
  while (Date.now() < 지켜볼끝) {
    최대 = Math.max(최대, (await 불꽃들(game)).length);
    await 쉬기(150);
  }
  await 카드닫기(game);
  return 최대 - 앞;
}

export async function 불꽃이없으면심기(game: GameDriver, 자리: [number, number], 보는쪽: string): Promise<number> {
  if ((await 불꽃들(game)).length > 0) return (await 불꽃들(game)).length;
  if (!(await 자리로가서바라보기(game, 자리, 보는쪽))) throw new Error(`불 꽃을 심을 빈 땅 앞 (${자리.join(', ')}) 에 못 섰다`);
  await 카드열고심기(game);
  return (await 불꽃들(game)).length;
}

export async function 식물에닿기(game: GameDriver): Promise<boolean> {
  const 식물 = await 가까운식물(game);
  if (식물 === undefined) throw new Error('닿을 식물이 없다');
  await 식물에붙기(game, 식물);
  return (await 닿은식물(game)) !== 'null';
}

export async function 식물에서떨어지기(game: GameDriver, 떨어짐: number): Promise<boolean> {
  const 식물 = await 가까운식물(game);
  if (식물 === undefined) throw new Error('떨어질 식물이 없다');
  await 걸어가기(game, 식물.x - 떨어짐 - 0.6, 식물.z, 8, 0.2, false);
  await 걸어가기(game, 식물.x - 떨어짐, 식물.z, 5, 0.12, false);
  await game.key('RightArrow', { duration: 0.03 });
  await 쉬기(300);
  return (await 닿은식물(game)) !== 'null';
}

export async function 가까운불꽃거리(game: GameDriver): Promise<number> {
  const 나 = await 위치(game);
  const 식물들 = await 불꽃들(game);
  if (식물들.length === 0) throw new Error('심긴 불 꽃이 없다');
  return 반올림(Math.min(...식물들.map((식물) => 거리(나, [식물.x, 식물.z]))));
}

export async function 먹은고기글읽기(game: GameDriver): Promise<string> {
  await game.waitFor(먹은고기글자리, { timeoutMs: 5000 });
  return 태그뗀(await game.text(먹은고기글자리));
}

export async function C를누르고먹은고기글읽기(game: GameDriver, 초 = 0.6): Promise<string> {
  await game.key('C', { duration: 초 });
  await 쉬기(600);
  return 먹은고기글읽기(game);
}

export async function F로회수하기(game: GameDriver): Promise<{ 식물앞: number; 식물뒤: number; 고기앞: number; 고기뒤: number }> {
  const 식물앞 = (await 불꽃들(game)).length;
  const 고기앞 = await 고기수(game);
  await game.key('F', { duration: 0.3 });
  const 끝 = Date.now() + 5000;
  while ((await 불꽃들(game)).length >= 식물앞 && Date.now() < 끝) await 쉬기(200);
  await 쉬기(500);
  return { 식물앞, 식물뒤: (await 불꽃들(game)).length, 고기앞, 고기뒤: await 고기수(game) };
}

export async function 닿아서회수하기(game: GameDriver): Promise<void> {
  if (!(await 식물에닿기(game))) throw new Error('회수할 불 꽃에 못 닿았다');
  const 값 = await F로회수하기(game);
  if (값.식물뒤 >= 값.식물앞) throw new Error('F 키를 눌렀는데 불 꽃이 그대로 남았다');
}

export async function 체력구간에서먹이기(game: GameDriver, 비율하한: number, 비율상한: number, 한도초 = 90): Promise<{ 체력비율: number; 앞글: string; 뒤글: string; 먹은수: number }> {
  const 식물 = await 가까운식물(game);
  if (식물 === undefined) throw new Error('체력을 볼 식물이 없다');
  const 앞글 = await 먹은고기글읽기(game);
  const 끝 = Date.now() + 한도초 * 1000;
  let 비율 = NaN;
  for (;;) {
    const 값 = await 식물값(game, 식물.주소);
    비율 = 값.체력 / 값.최대체력;
    if (비율 < 비율하한) throw new Error(`체력 비율 ${반올림(비율)} 이 구간 ${비율하한} ~ ${비율상한} 아래로 지나갔다`);
    if (비율 <= 비율상한) break;
    if (Date.now() >= 끝) throw new Error(`체력 비율이 ${한도초}초 안에 ${비율상한} 이하가 안 됐다: ${반올림(비율)}`);
    await 쉬기(50);
  }
  await game.key('C', { duration: 0.6 });
  await 쉬기(600);
  const 뒤글 = await 먹은고기글읽기(game);
  return { 체력비율: 반올림(비율), 앞글, 뒤글, 먹은수: Number(뒤글.split('/')[0]) };
}

async function 피해숫자들(game: GameDriver): Promise<string[]> {
  const 줄 = await game.findAll(피해숫자자리);
  const 글들: string[] = [];
  for (const 숫자 of 줄) {
    try {
      글들.push(태그뗀(await game.text(숫자.path)));
    } catch (오류) {
      if ((await game.find(숫자.path)) !== null) throw 오류;
    }
  }
  return 글들.filter((글) => 글 !== '');
}

export async function 첫피해숫자글(game: GameDriver, 한도초 = 60): Promise<string> {
  const 끝 = Date.now() + 한도초 * 1000;
  for (;;) {
    const 글들 = await 피해숫자들(game);
    if (글들.length > 0) return 글들[0];
    if (Date.now() >= 끝) return '';
    await 쉬기(50);
  }
}

export async function 악마한대치기(game: GameDriver, 한도초 = 40): Promise<{ 캐릭터: string; 체력앞: number; 체력뒤: number; 준피해: number }> {
  for (let 번 = 0; 번 < 3; 번++) {
    const 값 = await 한대치기(game, 한도초);
    if ('못함' in 값) throw new Error(`악마를 못 쳤다: ${값.못함}`);
    if (값.준피해 !== 0) return { 캐릭터: 값.캐릭터, 체력앞: 값.체력앞, 체력뒤: 값.체력뒤, 준피해: 값.준피해 };
  }
  throw new Error('Z 키를 세 번 눌렀는데 악마 체력이 안 줄었다');
}

export async function 경유걷기(game: GameDriver, 점들: [number, number][]): Promise<void> {
  for (const [x, z] of 점들) await 걸어가기(game, x, z, 15, 0.5, true);
}

export async function 레벨3까지키워고기다쓰기(game: GameDriver): Promise<{ 레벨: number; 고기: number }> {
  const 심기 = await 카드열고심기(game);
  if (심기.식물뒤 <= 심기.식물앞) throw new Error('불 꽃을 못 심었다');
  await 레벨까지키우기(game, 3, 0.6, 40);
  const 식물 = await 가까운식물(game);
  if (식물 === undefined) throw new Error('키우던 불 꽃이 사라졌다');
  if (!(await 식물에닿기(game))) throw new Error('레벨 3 불 꽃에 못 닿았다');
  return { 레벨: (await 식물값(game, 식물.주소)).레벨, 고기: await 고기수(game) };
}

export type 심기시도값 = { 식물앞: number; 식물뒤: number; 고기앞: number; 고기뒤: number; 심기판정: string };

export async function 자리에서심기시도(game: GameDriver, 선자리: [number, number], 보는쪽: string, 막는묶음: string, 경유: [number, number][] = []): Promise<심기시도값> {
  const 식물앞 = (await 불꽃들(game)).length;
  const 값 = await 막힌자리심기(game, 선자리, 보는쪽, 막는묶음, 0, 경유);
  if ('못함' in 값) throw new Error(`${막는묶음} 자리에서 심기를 못 해 봤다: ${값.못함}`);
  return { 식물앞, 식물뒤: (await 불꽃들(game)).length, 고기앞: 값.고기앞, 고기뒤: 값.고기뒤, 심기판정: 값.판정.IsPlantable };
}

export async function 빈땅에서심기시도(game: GameDriver, 후보: [number, number][]): Promise<심기시도값> {
  const 식물앞 = (await 불꽃들(game)).length;
  const 값 = await 빈땅찾아심기(game, 후보, 0);
  if (값.판정 === undefined || 값.고기앞 === undefined || 값.고기뒤 === undefined) throw new Error('심을 수 있는 빈 땅을 못 찾았다');
  return { 식물앞, 식물뒤: (await 불꽃들(game)).length, 고기앞: 값.고기앞, 고기뒤: 값.고기뒤, 심기판정: 값.판정.IsPlantable };
}
