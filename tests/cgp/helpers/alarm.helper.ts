import type { GameDriver } from '@platform/kit';

import { 걸어가기, 쉬기 } from './stage.helper.js';

const 발밑알림 = '/WorldUIRoot/PersonalWorldHud(Clone)/AlarmText';

async function 알림켜졌나(game: GameDriver): Promise<boolean> {
  const 찾음 = await game.find(발밑알림);
  return 찾음 !== null && 찾음.active !== false;
}

export async function 발밑알림보이는초(game: GameDriver): Promise<number> {
  for (const [x, z] of [[24.6, 27.2], [24.4, 22]] as [number, number][]) {
    const 걸음 = await 걸어가기(game, x, z, 8, 0.5);
    if (!걸음.닿음) throw new Error(`길 위 (${x}, ${z}) 까지 걸어가지 못했습니다 — 마지막 자리 ${걸음.자리.join(', ')}`);
  }
  await game.key('X');
  await 쉬기(400);
  await game.key('X');
  const 시작 = Date.now();
  let 뜬때 = -1;
  while (Date.now() - 시작 < 3_000) {
    if (await 알림켜졌나(game)) {
      뜬때 = Date.now();
      break;
    }
  }
  if (뜬때 < 0) throw new Error(`X 를 두 번 눌렀는데 3초 안에 발밑 알림 글(${발밑알림})이 켜지지 않았습니다`);
  let 꺼진때 = -1;
  while (Date.now() - 뜬때 < 8_000) {
    if (!(await 알림켜졌나(game))) {
      꺼진때 = Date.now();
      break;
    }
  }
  await game.key('F');
  if (꺼진때 < 0) return 8;
  return (꺼진때 - 뜬때) / 1000;
}
