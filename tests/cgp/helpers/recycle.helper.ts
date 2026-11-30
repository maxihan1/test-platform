import type { GameDriver } from '@platform/kit';

import { 먹이한번 } from './learn.helper.js';
import { 다른맵으로 } from './map.helper.js';
import { 거리, 쉬기, 심긴식물, 여러곳심기, 판상태, type 식물 } from './stage.helper.js';

async function 가장가까운(game: GameDriver, x: number, z: number): Promise<식물 | null> {
  const 들 = await 심긴식물(game);
  들.sort((a, b) => 거리([x, z], [a.x, a.z]) - 거리([x, z], [b.x, b.z]));
  return 들[0] && 거리([x, z], [들[0].x, 들[0].z]) < 2.5 ? 들[0] : null;
}

async function 체력(game: GameDriver, p: 식물) {
  const 지금 = Number(await game.get(p.주소, 'PlantStatus.CurHP.Value').catch(() => NaN));
  const 최대 = Number(await game.get(p.주소, 'PlantStatus.MaxHP').catch(() => NaN));
  return { 지금: Number(지금.toFixed(2)), 최대 };
}

async function L2만들기(game: GameDriver, x: number, z: number) {
  const 있던 = await 가장가까운(game, x, z);
  const 심음 = 있던 ? { 결과: ['있던 식물'] } : await 여러곳심기(game, [[x, z]]);
  let p = 있던 ?? (await 가장가까운(game, x, z));
  if (p === null) return { 됐다: false as const, 심음: 심음.결과 };
  const 먹임: unknown[] = [];
  for (let i = 0; i < 3 && p !== null && p.레벨 < 2; i++) {
    먹임.push(await 먹이한번(game, p.x, p.z, 0.1));
    await 쉬기(500);
    p = await 가장가까운(game, p.x, p.z);
  }
  return { 됐다: p !== null && p.레벨 >= 2, 심음: 심음.결과, 먹임, 식물: p };
}

async function 회수(game: GameDriver, p: 식물) {
  const 앞 = await 체력(game, p);
  const 고기앞 = (await 판상태(game)).고기;
  await game.key('F');
  await 쉬기(1200);
  const 고기뒤 = (await 판상태(game)).고기;
  return { 식물: `${p.종류}${p.레벨}`, 체력: `${앞.지금}/${앞.최대}`, 체력비율: Number((앞.지금 / 앞.최대).toFixed(3)), 고기: `${고기앞}→${고기뒤}`, 돌려받음: 고기뒤 - 고기앞 };
}

export async function 회수비교(game: GameDriver, 맵 = '고요한 유적지', 자리: [number, number][] = [[46, 31], [52, 31]], 기다림초 = 25) {
  const 들어감 = await 다른맵으로(game, 맵);
  if (들어감.판.자리 === null) return { 들어감 };
  const 처음 = await 판상태(game);
  const 가 = await L2만들기(game, 자리[0][0], 자리[0][1]);
  const 바로 = 가.됐다 && 가.식물 ? await 회수(game, 가.식물) : null;
  const 나 = await L2만들기(game, 자리[1][0], 자리[1][1]);
  const 만든때 = Date.now();
  while (Date.now() - 만든때 < 기다림초 * 1000) await 쉬기(1000);
  const 나식물 = 나.됐다 && 나.식물 ? await 가장가까운(game, 나.식물.x, 나.식물.z) : null;
  const 늦게 = 나식물 ? await 회수(game, 나식물) : null;
  let 웨이브 = (await 판상태(game)).웨이브;
  for (let i = 0; i < 40 && 웨이브.startsWith('0/'); i++) {
    await 쉬기(1000);
    웨이브 = (await 판상태(game)).웨이브;
  }
  await 쉬기(1500);
  return { 처음, 가: { 심음: 가.심음, 먹임: 가.먹임 }, 바로, 나: { 심음: 나.심음, 먹임: 나.먹임 }, 늦게, 기다림초, 시작뒤: await 판상태(game) };
}

export async function 맵심기(game: GameDriver, 맵: string, 자리: [number, number][], 장넘김들: number[] = []) {
  const 들어감 = await 다른맵으로(game, 맵);
  if (들어감.판.자리 === null) return { 들어감 };
  const 심음 = await 여러곳심기(game, 자리, 0, 장넘김들);
  const 식물 = (await 심긴식물(game)).map((p) => `${p.주소} ${p.x.toFixed(1)},${p.z.toFixed(1)}`);
  return { 고양이처음: 들어감.판.자리, 심음: 심음.결과, 식물, 상태: await 판상태(game) };
}

export async function 회수셈(game: GameDriver, 가자리: [number, number], 나자리: [number, number]) {
  const 고기0 = (await 판상태(game)).고기;
  const 심음 = await 여러곳심기(game, [가자리]);
  const 고기1 = (await 판상태(game)).고기;
  const 가 = await 가장가까운(game, 가자리[0] + 0.7, 가자리[1]);
  const L1 = 가 ? await 회수(game, 가) : null;
  const 고기2 = (await 판상태(game)).고기;
  const 나 = await L2만들기(game, 나자리[0], 나자리[1]);
  const 고기3 = (await 판상태(game)).고기;
  const L2 = 나.됐다 && 나.식물 ? await 회수(game, 나.식물) : null;
  return { 심기: { 앞: 고기0, 뒤: 고기1, 줄음: 고기0 - 고기1, 결과: 심음.결과 }, L1, L2: L2 ? { ...L2, 쓴고기: 고기2 - 고기3 } : null, 웨이브: (await 판상태(game)).웨이브 };
}

export async function 다친L2(game: GameDriver, 자리: [number, number], 기다림초 = 40) {
  const 고기0 = (await 판상태(game)).고기;
  const 나 = await L2만들기(game, 자리[0], 자리[1]);
  if (!나.됐다 || !나.식물) return { 됐다: false, 나 };
  const 쓴고기 = 고기0 - (await 판상태(game)).고기;
  const 만든때 = Date.now();
  while (Date.now() - 만든때 < 기다림초 * 1000) await 쉬기(1000);
  const p = await 가장가까운(game, 나.식물.x, 나.식물.z);
  const 다친 = p ? await 회수(game, p) : null;
  return { 됐다: 다친 !== null, 다친: 다친 ? { ...다친, 쓴고기 } : null, 상태: await 판상태(game) };
}
