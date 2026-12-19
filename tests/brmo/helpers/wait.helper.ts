import type { GameDriver } from '@platform/kit';

import { HUD알림 } from '../components/hud-window.component.js';

export async function 바뀔때까지<T>(읽기: () => Promise<T>, 앞: T, 한도초 = 10): Promise<T> {
  const 끝 = Date.now() + 한도초 * 1000;
  let 지금 = await 읽기();
  while (JSON.stringify(지금) === JSON.stringify(앞) && Date.now() < 끝) 지금 = await 읽기();
  return 지금;
}

function 새것만(지금: string[], 앞: readonly string[]): string[] {
  const 남은 = [...앞];
  return 지금.filter((글) => {
    const 자리 = 남은.indexOf(글);
    if (자리 < 0) return true;
    남은.splice(자리, 1);
    return false;
  });
}

export async function 새알림기다리기(game: GameDriver, 앞: readonly string[], 조각: string, 한도초 = 10): Promise<string | null> {
  const 알림 = new HUD알림(game);
  const 끝 = Date.now() + 한도초 * 1000;
  let 본것: string[] = [];
  do {
    본것 = 새것만(await 알림.알림글들(), 앞);
    const 맞은 = 본것.find((글) => 글.includes(조각));
    if (맞은 !== undefined) return 맞은;
  } while (Date.now() < 끝);
  return 본것.join(' / ') || null;
}

export async function 새알림모으기(game: GameDriver, 앞: readonly string[], 초: number): Promise<string[]> {
  const 알림 = new HUD알림(game);
  const 끝 = Date.now() + 초 * 1000;
  const 모은: string[] = [];
  do {
    for (const 글 of 새것만(await 알림.알림글들(), 앞)) if (!모은.includes(글)) 모은.push(글);
  } while (Date.now() < 끝);
  return 모은;
}

export async function 바뀔때까지읽기<T>(읽기: () => Promise<T>, 맞나: (값: T) => boolean, 한도초: number): Promise<T> {
  const 끝 = Date.now() + 한도초 * 1000;
  let 값 = await 읽기();
  while (!맞나(값) && Date.now() < 끝) 값 = await 읽기();
  return 값;
}
