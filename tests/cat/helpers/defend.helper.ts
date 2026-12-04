import type { GameDriver } from '@platform/kit';

import { 악마들, 판값 } from './fight.helper.js';
import { 고양이, 거리, 걸어가기, 쉬기, 위치, 장면이름 } from './move.helper.js';
import { 카드셋보기 } from './plant.helper.js';
import { 튜단계 } from './tutorial.helper.js';

const 튜토리얼길: [number, number][] = [[37.5, 9.5], [37.57, 3.63], [24.55, 3.9], [24.38, 25.04], [38.03, 24.94], [37.72, 39.69], [25, 40.2]];

function 길진행(p: [number, number]): number {
  let 가장 = { i: 0, d: Infinity };
  튜토리얼길.forEach((q, i) => {
    const d = 거리(p, q);
    if (d < 가장.d) 가장 = { i, d };
  });
  return 가장.i;
}

async function 치기(game: GameDriver, 나: [number, number], 대상: [number, number]) {
  const dx = 대상[0] - 나[0];
  const dz = 대상[1] - 나[1];
  const 키: string[] = [];
  if (Math.abs(dx) > Math.abs(dz) * 0.4) 키.push(dx > 0 ? 'RightArrow' : 'LeftArrow');
  if (Math.abs(dz) > Math.abs(dx) * 0.4) 키.push(dz > 0 ? 'UpArrow' : 'DownArrow');
  await game.key(키.join('+'), { duration: 0.05 });
  await game.key('Z');
}

export async function 튜토리얼쫓아지키기(game: GameDriver, 한도초 = 110, 칠거리 = 2.6) {
  const 앞 = await 튜단계(game);
  const 문: [number, number] = [39.6, 10];
  const 심기: unknown[] = [];
  for (const [x, z, 번호] of [[39.6, 10, 1], [39.6, 6.5, 0]] as [number, number, number][]) {
    await 걸어가기(game, x, z, 6, 0.25, true);
    await game.key('RightArrow', { duration: 0.08 });
    심기.push(await 카드셋보기(game, 번호));
  }
  const 시작 = Date.now();
  let 친수 = 0;
  let 쫓은수 = 0;
  let 끝값 = await 판값(game);
  while (Date.now() - 시작 < 한도초 * 1000) {
    if ((await 장면이름(game)) !== 'Tutorial') break;
    끝값 = await 판값(game);
    if (끝값.세계수 <= 0 || (끝값.남은 === 0 && 끝값.처치 >= 30)) break;
    const 나 = await 위치(game);
    const 들 = await 악마들(game);
    const 가까운 = 들.filter((m) => 거리([m.x, m.z], 나) <= 칠거리).sort((a, b) => 거리([a.x, a.z], 나) - 거리([b.x, b.z], 나))[0];
    if (가까운 !== undefined) {
      await 치기(game, 나, [가까운.x, 가까운.z]);
      친수++;
      continue;
    }
    const 빠진 = 들.filter((m) => 길진행([m.x, m.z]) >= 2).sort((a, b) => 길진행([b.x, b.z]) - 길진행([a.x, a.z]))[0];
    if (빠진 !== undefined) {
      await 걸어가기(game, 빠진.x, 빠진.z, 1.2, 칠거리 * 0.6, true);
      쫓은수++;
      continue;
    }
    if (거리(나, 문) > 0.6) await 걸어가기(game, 문[0], 문[1], 2, 0.4, true);
    else await 쉬기(150);
  }
  const 장면 = await 장면이름(game);
  끝값 = 장면 === 'Tutorial' ? await 판값(game) : 끝값;
  return { 앞, 심기: 심기.length, 친수, 쫓은수, 끝: 끝값, 장면, 이김: 장면 === 'Tutorial' && 끝값.세계수 > 0 && 끝값.남은 === 0, 고양이: await 위치(game, 고양이).catch(() => null) };
}
