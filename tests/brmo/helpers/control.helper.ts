import type { GameDriver } from '@platform/kit';

import { 던전화면, type 점 } from '../pages/dungeon.page.js';

const 쉬기 = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
const 거리 = (a: 점, b: 점): number => Math.hypot(a[0] - b[0], a[2] - b[2]);

export interface 걷기결과 {
  닿음: boolean;
  앞: 점;
  뒤: 점;
  움직인거리: number;
  남은거리: number;
}

export async function 오브젝트쪽으로걷기(game: GameDriver, 주소: string, 한도초 = 10): Promise<걷기결과> {
  const 화면 = new 던전화면(game);
  const 앞 = await 화면.자리();
  const 목표 = await 화면.자리(주소);
  const 끝 = Date.now() + 한도초 * 1000;
  const 손가락 = await game.touchDown(주소);
  let 지금 = 앞;
  let 멈춘번 = 0;
  try {
    while (Date.now() < 끝 && 거리(지금, 목표) >= 1.5 && 멈춘번 < 8) {
      await 쉬기(100);
      const 새 = await 화면.자리();
      멈춘번 = 거리(새, 지금) < 0.01 ? 멈춘번 + 1 : 0;
      지금 = 새;
    }
  } finally {
    await game.touchUp(손가락);
  }
  const 뒤 = await 화면.자리();
  return { 닿음: 거리(뒤, 목표) < 1.5, 앞, 뒤, 움직인거리: 거리(앞, 뒤), 남은거리: 거리(뒤, 목표) };
}

export async function 적쓰러뜨리기(game: GameDriver, 적주소: string, 한도초 = 30): Promise<{ 누름: number; 걸린초: number }> {
  const 화면 = new 던전화면(game);
  const 시작 = Date.now();
  await 화면.적고르기(적주소);
  let 누름 = 0;
  let 체력 = await 화면.체력(적주소);
  while (체력 > 0) {
    if (Date.now() - 시작 >= 한도초 * 1000) throw new Error(`${String(한도초)}초 동안 ${적주소} 를 못 쓰러뜨림 · 남은 체력 ${String(체력)} · [공격] ${String(누름)}번`);
    if (await 화면.행동버튼눌림(0)) {
      await 화면.행동버튼누르기(0);
      누름 += 1;
    }
    await 쉬기(300);
    if ((await game.find(적주소)) === null) break;
    체력 = await 화면.체력(적주소);
  }
  return { 누름, 걸린초: (Date.now() - 시작) / 1000 };
}
