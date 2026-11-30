import type { GameDriver } from '@platform/kit';

import { 걸어가기, 더, 쉬기, 판상태 } from './stage.helper.js';

type 본안내 = { path: string; text?: string; active?: boolean };

async function 안내찾기(game: GameDriver, 글: string): Promise<본안내[]> {
  const 찾은 = await 더(game).findAll(`//*[contains(@text,${글})]`).catch(() => []);
  return 찾은.map((o) => ({ path: o.path, text: o.text, active: o.active !== false }));
}

export async function 못심는자리안내(game: GameDriver, 길: [number, number][], 글 = '설치할 수 없습니다') {
  const 걸음: { 닿음: boolean; 자리: [number, number] }[] = [];
  for (const [x, z] of 길) 걸음.push(await 걸어가기(game, x, z, 8, 0.5));
  const 고기앞 = (await 판상태(game)).고기;
  await game.key('X');
  await 쉬기(400);
  await game.key('X');
  let 본: 본안내[] = [];
  let 뜬ms = -1;
  const 시작 = Date.now();
  while (Date.now() - 시작 < 2500) {
    본 = await 안내찾기(game, 글);
    if (본.length > 0) {
      뜬ms = Date.now() - 시작;
      break;
    }
  }
  let 사라진ms = -1;
  if (본.length > 0) {
    while (Date.now() - 시작 < 8000) {
      if ((await 안내찾기(game, 글)).length === 0) {
        사라진ms = Date.now() - 시작;
        break;
      }
      await 쉬기(100);
    }
  }
  const 고기뒤 = (await 판상태(game)).고기;
  await game.key('F');
  return { 걸음, 고기앞, 고기뒤, 본, 뜬ms, 사라진ms };
}
