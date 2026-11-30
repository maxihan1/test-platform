import type { GameDriver } from '@platform/kit';

import { 걸어가기, 거리, 쉬기, 위치 } from './stage.helper.js';

export async function 걷기빠르기(game: GameDriver, 자리: [number, number] = [17.5, 28.2], 달리기 = false) {
  const 고양이 = String(await game.get('/Player(Clone)', 'PlayerStatus.Data.name').catch(() => '?'));
  await 걸어가기(game, 자리[0], 자리[1], 6, 0.4);
  if (달리기) await game.keyDown('Space');
  await game.keyDown('LeftArrow');
  let 빠르기 = NaN;
  try {
    await 쉬기(300);
    const 앞 = await 위치(game);
    const 앞때 = Date.now();
    await 쉬기(800);
    const 뒤 = await 위치(game);
    빠르기 = 거리(앞, 뒤) / ((Date.now() - 앞때) / 1000);
  } finally {
    await game.keyUp('LeftArrow');
    if (달리기) await game.keyUp('Space');
  }
  return 달리기 ? { 고양이, 빠르기: Math.round(빠르기 * 100) / 100, 달리기정수: Math.round(빠르기) } : { 고양이, 빠르기: Math.round(빠르기 * 100) / 100, 걷기정수: Math.round(빠르기) };
}

const 스태미나 = async (game: GameDriver) => Number(await game.get('/Player(Clone)', 'PlayerMovement.CurStamina').catch(() => NaN));

export async function 스태미나재기(game: GameDriver, 달릴초 = 7, 쉴초 = 4) {
  const 고양이 = String(await game.get('/Player(Clone)', 'PlayerStatus.Data.name').catch(() => '?'));
  await 걸어가기(game, 17.5, 28.2, 6, 0.4);
  for (let i = 0; i < 30 && (await 스태미나(game)) < 9.95; i++) await 쉬기(250);
  const 줄: string[] = [];
  const 시작 = Date.now();
  let 앞 = { 때: Date.now(), 자리: await 위치(game), 스: await 스태미나(game) };
  let 바닥때 = 0;
  let 다시달린스: { 초: number; 스: number } | null = null;
  const 바닥빠르기: number[] = [];
  await game.keyDown('Space');
  try {
    let 키 = 'LeftArrow';
    await game.keyDown(키);
    let 바꾼때 = Date.now();
    while (Date.now() - 시작 < 달릴초 * 1000) {
      if (Date.now() - 바꾼때 > 1500) {
        await game.keyUp(키);
        키 = 키 === 'LeftArrow' ? 'RightArrow' : 'LeftArrow';
        await game.keyDown(키);
        바꾼때 = Date.now();
        await 쉬기(300);
        앞 = { 때: Date.now(), 자리: await 위치(game), 스: await 스태미나(game) };
        continue;
      }
      await 쉬기(앞.스 < 2 ? 80 : 250);
      const 지금 = { 때: Date.now(), 자리: await 위치(game), 스: await 스태미나(game) };
      const 초 = (지금.때 - 앞.때) / 1000;
      const 빠르기 = 거리(앞.자리, 지금.자리) / 초;
      줄.push(`${((지금.때 - 시작) / 1000).toFixed(1)}s 스${지금.스.toFixed(2)} 빠르기${빠르기.toFixed(1)}`);
      if (지금.스 <= 0.3 && !바닥때) 바닥때 = 지금.때;
      if (바닥때 && 지금.때 - 바닥때 > 300) 바닥빠르기.push(빠르기);
      if (바닥때 && 지금.때 - 바닥때 > 1000 && 빠르기 > 8 && 다시달린스 === null) 다시달린스 = { 초: (지금.때 - 바닥때) / 1000, 스: 지금.스 };
      앞 = 지금;
    }
    await game.keyUp(키);
  } finally {
    await game.keyUp('Space');
    await game.keyUp('LeftArrow');
    await game.keyUp('RightArrow');
  }
  const 쉰앞 = await 스태미나(game);
  await 쉬기(쉴초 * 1000);
  const 쉰뒤 = await 스태미나(game);
  return { 고양이, 다시달린스, 바닥초: 바닥때 ? (바닥때 - 시작) / 1000 : null, 바닥빠르기: 바닥빠르기.slice(0, 12).map((v) => Math.round(v * 10) / 10), 회복초당: Math.round(((쉰뒤 - 쉰앞) / 쉴초) * 100) / 100, 쉰앞, 쉰뒤, 줄: 줄.filter((l) => /스[0-2]\./.test(l)).slice(0, 40) };
}

export async function 바닥뒤다시누르기(game: GameDriver, 쉴ms = 1500) {
  await 걸어가기(game, 17.5, 28.2, 6, 0.4);
  for (let i = 0; i < 40 && (await 스태미나(game)) < 9.95; i++) await 쉬기(250);
  let 키 = 'LeftArrow';
  await game.keyDown('Space');
  await game.keyDown(키);
  let 바꾼때 = Date.now();
  const 시작 = Date.now();
  try {
    while ((await 스태미나(game)) > 0.3 && Date.now() - 시작 < 14000) {
      if (Date.now() - 바꾼때 > 1500) {
        await game.keyUp(키);
        키 = 키 === 'LeftArrow' ? 'RightArrow' : 'LeftArrow';
        await game.keyDown(키);
        바꾼때 = Date.now();
      }
      await 쉬기(100);
    }
    await game.keyUp('Space');
    await game.keyUp(키);
    await 쉬기(쉴ms);
    const 누를때스 = await 스태미나(game);
    키 = 키 === 'LeftArrow' ? 'RightArrow' : 'LeftArrow';
    await game.keyDown('Space');
    await game.keyDown(키);
    await 쉬기(300);
    const 앞 = await 위치(game);
    const 앞때 = Date.now();
    await 쉬기(600);
    const 빠르기 = 거리(앞, await 위치(game)) / ((Date.now() - 앞때) / 1000);
    return { 쉴ms, 누를때스: Math.round(누를때스 * 100) / 100, 빠르기: Math.round(빠르기 * 10) / 10, 달림: 빠르기 > 7.5 };
  } finally {
    await game.keyUp('Space');
    await game.keyUp('LeftArrow');
    await game.keyUp('RightArrow');
  }
}
