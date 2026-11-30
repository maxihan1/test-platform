import type { GameDriver } from '@platform/kit';

import { 위치 } from './stage.helper.js';

const 고양이 = '/Player(Clone)';

export async function 달리기(game: GameDriver, 방향키 = 'LeftArrow', 한도초 = 1.5) {
  const 앞 = await 위치(game);
  const 빠르기들: number[] = [];
  const 스태미나들: number[] = [];
  const 달림들: boolean[] = [];
  await game.keyDown('Space');
  await game.keyDown(방향키);
  try {
    const 끝 = Date.now() + 한도초 * 1000;
    while (Date.now() < 끝) {
      빠르기들.push(Number(await game.get(고양이, 'PlayerMovement.MoveSpeed.Value')));
      스태미나들.push(Number(await game.get(고양이, 'PlayerMovement.CurStamina')));
      달림들.push(String(await game.get(고양이, 'PlayerMovement.IsRunning.Value')) === 'true');
    }
  } finally {
    await game.keyUp(방향키);
    await game.keyUp('Space');
  }
  const 뒤 = await 위치(game);
  return {
    앞,
    뒤,
    최대빠르기: Math.max(...빠르기들),
    달림: 달림들.some(Boolean),
    스태미나처음: 스태미나들[0],
    스태미나끝: 스태미나들[스태미나들.length - 1],
    읽은수: 빠르기들.length,
  };
}
