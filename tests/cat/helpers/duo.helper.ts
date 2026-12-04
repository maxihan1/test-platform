import type { GameDriver } from '@platform/kit';

import { 거리, 걸어가기, 위치 } from './move.helper.js';

export const 일피 = '/Player(Clone)[0]';
export const 이피 = '/Player(Clone)[1]';
const 이피기절효과 = `${이피}/VisualRoot/Stun_loop 1`;

export async function 둘사이거리(game: GameDriver): Promise<number> {
  return 거리(await 위치(game, 일피), await 위치(game, 이피));
}

export async function 일피를이피옆에세우기(game: GameDriver, 떨어짐 = 4.5): Promise<number> {
  const [x, z] = await 위치(game, 이피);
  const 나 = await 위치(game, 일피);
  const 자리들: [number, number][] = [[x - 떨어짐, z], [x + 떨어짐, z], [x, z - 떨어짐], [x, z + 떨어짐]];
  자리들.sort((p, q) => 거리(나, p) - 거리(나, q));
  const 못감: string[] = [];
  for (const [tx, tz] of 자리들) {
    await 걸어가기(game, tx, tz, 15, 0.4, true, 일피);
    const 선자리 = await 위치(game, 일피);
    const 이피자리 = await 위치(game, 이피);
    if (거리(선자리, 이피자리) > 떨어짐 + 0.4) {
      못감.push(`(${tx.toFixed(1)}, ${tz.toFixed(1)}) → ${선자리.map((n) => n.toFixed(1)).join(', ')} · 2P 까지 ${거리(선자리, 이피자리).toFixed(2)}`);
      continue;
    }
    const dx = 이피자리[0] - 선자리[0];
    const dz = 이피자리[1] - 선자리[1];
    const 키 = Math.abs(dx) >= Math.abs(dz) ? (dx > 0 ? 'RightArrow' : 'LeftArrow') : dz > 0 ? 'UpArrow' : 'DownArrow';
    await game.key(키, { duration: 0.1 });
    return 둘사이거리(game);
  }
  throw new Error(`1P 가 2P 둘레 ${떨어짐}칸 자리 넷 모두 못 갔다 — ${못감.join(' / ')}`);
}

export async function 이피고기수(game: GameDriver): Promise<number> {
  const 값 = Number(await game.get(이피, 'PlayerStatus.MeatNum.Value'));
  if (Number.isNaN(값)) throw new Error(`2P 고기 수(${이피} PlayerStatus.MeatNum.Value)를 숫자로 못 읽었다`);
  return 값;
}

export async function 이피가기절했나(game: GameDriver, timeoutMs = 3_000): Promise<boolean> {
  return game.waitFor(이피기절효과, { timeoutMs }).then(() => true, () => false);
}

export async function 이피기절이풀릴때까지(game: GameDriver, timeoutMs = 10_000): Promise<boolean> {
  return game.waitFor(이피기절효과, { gone: true, timeoutMs }).then(() => true, () => false);
}

export async function 일피폭탄쿨이풀릴때까지(game: GameDriver, 한도초 = 12): Promise<boolean> {
  const 끝 = Date.now() + 한도초 * 1000;
  for (;;) {
    const 쿨 = Number(await game.get(일피, 'PlayerStatus.BombCoolTime'));
    if (Number.isNaN(쿨)) throw new Error(`1P 폭탄 쿨(${일피} PlayerStatus.BombCoolTime)을 숫자로 못 읽었다`);
    if (쿨 <= 0.05) return true;
    if (Date.now() >= 끝) return false;
    await new Promise((r) => setTimeout(r, 200));
  }
}

export async function 이피에게폭탄던져기절보기(game: GameDriver, 번수 = 3): Promise<boolean> {
  for (let 번 = 0; 번 < 번수; 번++) {
    if (번 > 0 && !(await 일피폭탄쿨이풀릴때까지(game))) throw new Error(`1P 폭탄이 ${번}번 빗나간 뒤 쿨타임이 안 풀린다`);
    if ((await 일피를이피옆에세우기(game)) > 5) continue;
    await game.key('Q', { duration: 0.15 });
    if (await 이피가기절했나(game)) return true;
  }
  return false;
}
