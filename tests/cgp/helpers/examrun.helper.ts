import type { GameDriver } from '@platform/kit';

import { 심기종류, 지키기 } from './play.helper.js';
import { 걸어가기, 스테이지로, 판상태 } from './stage.helper.js';

const 더자리: [number, number][] = [[13.8, 31.4], [22.9, 32.1], [26, 30.1], [30, 30.1], [18.2, 27.0]];
const 더장 = [-1, -3, -3, -3, -2];
const 첫자리: [number, number, number][] = [[24.9, 27.1, -2], [34, 34.6, -1], [17.5, 27.1, -3], [7.8, 31.5, -2]];

export async function 첫판앞(game: GameDriver, 지킬초 = 330) {
  const 판 = await 스테이지로(game, '소심한 눈사람');
  if (판.자리 === null || 판.장면 !== 'BossRoom3') return { 이김: false, 못들어감: 판 };
  const 들어간때 = await 판상태(game);
  const 심음: string[] = [];
  for (const [x, z, 장] of 첫자리) {
    const 간 = await 걸어가기(game, x, z, 6, 0.4);
    if (!간.닿음) {
      심음.push(`${x},${z} 못감`);
      continue;
    }
    const 심은 = await 심기종류(game, 장);
    심음.push(`${x},${z} ${심은.심음 ? '심음' : '안심김'} ${심은.앞}→${심은.뒤}`);
  }
  const 지킴 = await 지키기(game, 지킬초, 더자리, 10, 0.6, false, 더장);
  return { 이김: 지킴.이김, 장면: 판.장면, 들어간때, 심음, 끝상태: await 판상태(game).catch(() => null), 기록: 지킴.기록.slice(-20) };
}

export async function 첫판뒤(game: GameDriver, 지킬초 = 380) {
  const 지킴 = await 지키기(game, 지킬초, 더자리, 10, 0.6, false, 더장);
  return { 이김: 지킴.이김, 끝상태: await 판상태(game).catch(() => null), 기록: 지킴.기록.slice(-30) };
}
