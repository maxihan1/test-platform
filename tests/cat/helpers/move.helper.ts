import type { GameDriver } from '@platform/kit';
import { 가림이걷힐때까지, 격자길, 길따라걷기 } from '@platform/kit/parts';

import { 장면격자 } from './grid.helper.js';

export const 고양이 = '/Player(Clone)';

export const 쉬기 = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function 로딩가림이걷힐때까지(game: GameDriver, 한도ms = 30_000): Promise<void> {
  await 가림이걷힐때까지(game, ['/LoadingScreen'], 한도ms);
}

export function 거리(a: [number, number], b: [number, number]): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

function 좌표(값: unknown): [number, number] {
  if (Array.isArray(값)) return [Number(값[0]), Number(값[2])];
  if (typeof 값 === 'string') {
    const 수 = 값.match(/-?\d+(\.\d+)?/g)?.map(Number) ?? [];
    return [수[0], 수[2]];
  }
  if (값 && typeof 값 === 'object') {
    const o = 값 as Record<string, number>;
    return [Number(o.x), Number(o.z)];
  }
  throw new Error(`위치 꼴을 모름: ${JSON.stringify(값)}`);
}

export async function 위치(game: GameDriver, 누구 = 고양이): Promise<[number, number]> {
  return 좌표(await game.get(누구, 'Transform.position'));
}

type 걸음 = { 닿음: boolean; 자리: [number, number]; 막힘?: [number, number] };

async function 곧게걷기(game: GameDriver, x: number, z: number, 한도초: number, 가까이: number, 달리기: boolean, 누구 = 고양이): Promise<걸음> {
  const 끝 = Date.now() + 한도초 * 1000;
  let 눌린: string[] = [];
  const 바꾸기 = async (새: string[]) => {
    for (const k of 눌린) if (!새.includes(k)) await game.keyUp(k);
    for (const k of 새) if (!눌린.includes(k)) await game.keyDown(k);
    눌린 = 새;
  };
  let 자리 = await 위치(game, 누구);
  let 앞자리 = 자리;
  let 움직인때 = Date.now();
  if (달리기) await game.keyDown('Space');
  try {
    while (Date.now() < 끝) {
      자리 = await 위치(game, 누구);
      const dx = x - 자리[0];
      const dz = z - 자리[1];
      if (Math.hypot(dx, dz) <= 가까이) return { 닿음: true, 자리 };
      if (거리(자리, 앞자리) > 0.05) {
        움직인때 = Date.now();
        앞자리 = 자리;
      }
      if (Date.now() - 움직인때 > 1500) return { 닿음: false, 자리, 막힘: 자리 };
      const 키: string[] = [];
      const 문턱 = Math.max(0.15, Math.hypot(dx, dz) * 0.35);
      if (dx > 문턱) 키.push('RightArrow');
      if (dx < -문턱) 키.push('LeftArrow');
      if (dz > 문턱) 키.push('UpArrow');
      if (dz < -문턱) 키.push('DownArrow');
      await 바꾸기(키);
    }
    return { 닿음: false, 자리 };
  } finally {
    await 바꾸기([]);
    if (달리기) await game.keyUp('Space');
  }
}

export async function 걸어가기(game: GameDriver, x: number, z: number, 한도초 = 10, 가까이 = 0.5, 달리기 = false, 누구 = 고양이): Promise<걸음> {
  let 마지막: 걸음 = { 닿음: false, 자리: await 위치(game, 누구) };
  const 걷기 = async (p: readonly [number, number]): Promise<boolean> => {
    마지막 = await 곧게걷기(game, p[0], p[1], 한도초, 가까이, 달리기, 누구);
    return 마지막.닿음;
  };
  const 격자 = 장면격자[await 장면이름(game)];
  if (격자 === undefined) return 곧게걷기(game, x, z, 한도초, 가까이, 달리기, 누구);
  await 길따라걷기(걷기, 격자길(격자), 마지막.자리, [x, z], () => undefined);
  return 마지막;
}

type 장면있는드라이버 = GameDriver & { scenes(): Promise<{ active: string }> };

export async function 장면이름(game: GameDriver): Promise<string> {
  const r = await (game as 장면있는드라이버).scenes().catch(() => ({ active: '?' }));
  return String(r.active);
}
