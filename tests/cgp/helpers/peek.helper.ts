import type { GameDriver } from '@platform/kit';

import { 심긴식물, 위치, 판상태, 쉬기, 걸어가기 } from './stage.helper.js';

export async function 식물보기(game: GameDriver, 키 = '', 번 = 0) {
  const 앞 = await 심긴식물(game);
  for (let i = 0; i < 번; i++) {
    await game.key(키);
    await 쉬기(600);
  }
  return { 나: await 위치(game), 앞, 뒤: await 심긴식물(game), 상태: await 판상태(game) };
}

export async function 식물곁키우기(game: GameDriver, x: number, z: number, 번 = 14) {
  const 간 = await 걸어가기(game, x, z + 1.2, 8, 0.3);
  await game.key('DownArrow', { duration: 0.1 });
  for (let i = 0; i < 번; i++) {
    await game.key('C', { duration: 0.1 });
    await 쉬기(600);
  }
  return { 간, 뒤: await 심긴식물(game), 상태: await 판상태(game) };
}

export async function 눌러두기(game: GameDriver, 키 = 'C', 초 = 1, 번 = 3) {
  const 앞 = await 심긴식물(game);
  for (let i = 0; i < 번; i++) {
    await game.key(키, { duration: 초 });
    await 쉬기(300);
  }
  return { 나: await 위치(game), 앞, 뒤: await 심긴식물(game), 상태: await 판상태(game) };
}
