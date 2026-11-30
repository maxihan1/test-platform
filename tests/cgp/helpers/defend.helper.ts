import type { GameDriver } from '@platform/kit';

import { 걸어가기, 거리, 바닥고기, 방향, 쉬기, 스테이지로, 식물체력, 심긴식물, 악마들, 위치, 판상태, type 식물 } from './stage.helper.js';
import { 로비로 } from './cat.helper.js';
import { 자리심기 } from './learn.helper.js';

const 레벨업고기: Record<number, number> = { 1: 5, 2: 10, 3: 15, 4: 25 };

async function 보기(game: GameDriver, 키: 'RightArrow' | 'LeftArrow') {
  const 끝 = Date.now() + 700;
  await game.keyDown(키);
  try {
    for (;;) {
      const y = await 방향(game).catch(() => NaN);
      const 됨 = 키 === 'RightArrow' ? y >= 70 && y <= 110 : y >= 250 && y <= 290;
      if (됨 || Date.now() >= 끝) return y;
    }
  } finally {
    await game.keyUp(키);
  }
}

async function 톡먹이(game: GameDriver, p: 식물): Promise<{ 닿음: boolean; 고기앞: number; 고기뒤: number }> {
  let 키: 'RightArrow' | 'LeftArrow' = 'RightArrow';
  let 간 = await 걸어가기(game, p.x - 1.3, p.z, 5, 0.35);
  if (!간.닿음) {
    키 = 'LeftArrow';
    간 = await 걸어가기(game, p.x + 1.3, p.z, 5, 0.35);
  }
  if (!간.닿음) return { 닿음: false, 고기앞: NaN, 고기뒤: NaN };
  await 보기(game, 키);
  const 고기앞 = (await 판상태(game)).고기;
  await game.key('C', { duration: 0.1 });
  await 쉬기(1500);
  return { 닿음: true, 고기앞, 고기뒤: (await 판상태(game)).고기 };
}

async function 한곳심기(game: GameDriver, x: number, z: number): Promise<string> {
  const 간 = await 걸어가기(game, x, z, 8, 0.4);
  if (!간.닿음) return '못감';
  const 앞 = (await 심긴식물(game)).length;
  for (let n = 0; n < 2; n++) {
    await game.key('X');
    await 쉬기(500);
    await game.key('X');
    await 쉬기(900);
    if ((await 심긴식물(game)).length > 앞) return '심음';
  }
  return '안심김';
}

export async function 지키기2(game: GameDriver, 초 = 300, 심을자리: [number, number][] = [], 최대식물 = 8, 끝자리: [number, number][] = [], 먹일선 = 0.8, 막기반경 = 4, 먼저키울: [number, number][] = [], 지킴이: [number, number] | null = null) {
  const 시작 = Date.now();
  const 기록: string[] = [];
  const 못간: { 자리: [number, number]; 때: number }[] = [];
  const 못먹임 = new Map<string, number>();
  let 자리차례 = 0;
  const 초지남 = () => ((Date.now() - 시작) / 1000).toFixed(0);
  while (Date.now() - 시작 < 초 * 1000) {
    const 상태 = await 판상태(game);
    if (상태.끝) return { 이김: false, 기록: [...기록.slice(-50), `${초지남()}s 짐 ${JSON.stringify(상태)}`] };
    if ((await game.find('//*[@name=CeremonyContinueGuide]').catch(() => null)) !== null) return { 이김: true, 기록: [...기록.slice(-50), `${초지남()}s 끝 연출 ${JSON.stringify(상태)}`] };
    const 식물들 = await 심긴식물(game);
    const 체력들: [식물, number][] = [];
    for (const p of 식물들) 체력들.push([p, await 식물체력(game, p)]);
    체력들.sort((a, b) => a[1] - b[1]);
    const 머리 = `${초지남()}s w${상태.웨이브} 남${상태.남은} 나무${상태.세계수} 고기${상태.고기} 처치${상태.처치} 식물${식물들.map((p) => p.레벨).join('')}`;
    if (끝자리.length > 0) {
      const 앞악마 = (await 악마들(game)).filter((m) => 끝자리.some((e) => 거리(e, [m.x, m.z]) < 막기반경));
      if (앞악마.length > 0) {
        const 나0 = await 위치(game);
        앞악마.sort((a, b) => 거리(나0, [a.x, a.z]) - 거리(나0, [b.x, b.z]));
        const 간 = await 걸어가기(game, 앞악마[0].x, 앞악마[0].z + (앞악마[0].z > 23.6 ? 1.5 : -1.5), 4, 1.0);
        if (앞악마.length >= 3) await game.key('Q');
        for (let i = 0; i < 4; i++) {
          await game.key('Z');
          await 쉬기(250);
        }
        기록.push(`${머리} 막기 ${앞악마.length} ${앞악마[0].주소.split('/').pop()?.replace(/^B3_2_Monster|\(Clone\)/g, '')}@${앞악마[0].x.toFixed(1)},${앞악마[0].z.toFixed(1)}${간.닿음 ? '' : ' 못감'}`);
        continue;
      }
    }
    const 쓸만 = (p: 식물) => !못먹임.has(p.주소);
    if (지킴이 && Number(상태.웨이브.split('/')[0]) >= 3) {
      const 곁악마 = (await 악마들(game)).filter((m) => 거리(지킴이, [m.x, m.z]) < 5);
      if (곁악마.length > 0) {
        const 나1 = await 위치(game);
        곁악마.sort((a, b) => 거리(나1, [a.x, a.z]) - 거리(나1, [b.x, b.z]));
        await 걸어가기(game, 곁악마[0].x, 곁악마[0].z + 1.2, 2, 1.0);
        if (곁악마.length >= 2) await game.key('Q');
        for (let i = 0; i < 4; i++) {
          await game.key('Z');
          await 쉬기(250);
        }
        기록.push(`${머리} 지킴 ${곁악마.length} ${곁악마[0].주소.split('/').pop()?.replace(/^B3_2_Monster|\(Clone\)/g, '')}`);
        continue;
      }
      const 곁식물 = 체력들.filter(([p]) => 거리(지킴이, [p.x, p.z]) < 7 && 쓸만(p));
      const 치료할 = 곁식물.find(([, r]) => r < 먹일선);
      const 키울곁 = 곁식물.find(([p, r]) => r >= 0.8 && 레벨업고기[p.레벨] !== undefined && 상태.고기 >= 레벨업고기[p.레벨]);
      if ((치료할 && 상태.고기 >= 1) || 키울곁) {
        const 대상 = (치료할 && 상태.고기 >= 1 ? 치료할 : 키울곁)![0];
        const 먹 = await 톡먹이(game, 대상);
        if (!먹.닿음) 못먹임.set(대상.주소, Date.now());
        기록.push(`${머리} 곁먹이 ${대상.종류}${대상.레벨} 고기${먹.고기앞}→${먹.고기뒤}`);
        continue;
      }
      const 곁고기 = (await 바닥고기(game)).filter((g) => 거리(지킴이, g) < 6);
      if (곁고기.length > 0) {
        await 걸어가기(game, 곁고기[0][0], 곁고기[0][1], 3, 0.8);
        기록.push(`${머리} 곁줍기`);
        continue;
      }
      await 걸어가기(game, 지킴이[0], 지킴이[1], 3, 0.6);
      await 쉬기(300);
      continue;
    }
    const 차례 = (p: 식물) => { const i = 먼저키울.findIndex((e) => 거리(e, [p.x, p.z]) < 2); return i < 0 ? 99 : i; };
    const 약한 = 체력들.find(([p, r]) => r < 먹일선 && 쓸만(p));
    if (약한 && 상태.고기 >= 1) {
      const 먹 = await 톡먹이(game, 약한[0]);
      if (!먹.닿음) 못먹임.set(약한[0].주소, Date.now());
      기록.push(`${머리} 치료 ${약한[0].종류}${약한[0].레벨}@${약한[0].x.toFixed(1)},${약한[0].z.toFixed(1)} ${(약한[1] * 100).toFixed(0)}% 고기${먹.고기앞}→${먹.고기뒤}${먹.닿음 ? '' : ' 못감'}`);
      continue;
    }
    if (상태.고기 >= 5 && 식물들.length < 최대식물 && 자리차례 < 심을자리.length) {
      const [x, z] = 심을자리[자리차례++];
      기록.push(`${머리} 심기 ${x},${z} ${await 한곳심기(game, x, z)}`);
      continue;
    }
    const 키울 = 체력들.filter(([p, r]) => r >= 0.8 && 쓸만(p) && 레벨업고기[p.레벨] !== undefined && 상태.고기 >= 레벨업고기[p.레벨]).sort((a, b) => 차례(a[0]) - 차례(b[0]) || a[0].레벨 - b[0].레벨)[0];
    if (키울) {
      const 먹 = await 톡먹이(game, 키울[0]);
      if (!먹.닿음) 못먹임.set(키울[0].주소, Date.now());
      기록.push(`${머리} 키우기 ${키울[0].종류}${키울[0].레벨}@${키울[0].x.toFixed(1)},${키울[0].z.toFixed(1)} 고기${먹.고기앞}→${먹.고기뒤}${먹.닿음 ? '' : ' 못감'}`);
      continue;
    }
    const 나 = await 위치(game);
    while (못간.length > 0 && Date.now() - 못간[0].때 > 20_000) 못간.shift();
    const 고기들 = (await 바닥고기(game)).filter((g) => !못간.some((m) => 거리(m.자리, g) < 1));
    if (고기들.length === 0) {
      await 쉬기(800);
      기록.push(`${머리} 기다림`);
      continue;
    }
    고기들.sort((a, b) => 거리(나, a) - 거리(나, b));
    const 간 = await 걸어가기(game, 고기들[0][0], 고기들[0][1], 5, 0.8);
    if (!간.닿음) 못간.push({ 자리: 고기들[0], 때: Date.now() });
    기록.push(`${머리} 줍기 ${고기들[0].map((v) => v.toFixed(1)).join(',')}${간.닿음 ? '' : ' 못감'}`);
  }
  return { 이김: false, 기록: 기록.slice(-50) };
}

export async function 둘째맵판(game: GameDriver, 첫자리: [number, number][], 더자리: [number, number][], 끝자리: [number, number][], 먹일선 = 0.6, 초 = 330, 거쳐들: ([number, number] | null)[] = [], 막기반경 = 4, 먼저키울: [number, number][] = [], 지킴이: [number, number] | null = null) {
  const 로비 = await 로비로(game);
  const 판 = await 스테이지로(game, '메리 크리스마스');
  if (판.자리 === null) return { 이김: false, 로비, 판 };
  const 심음 = await 자리심기(game, 첫자리, [], 거쳐들);
  const 지킴 = await 지키기2(game, 초, 더자리, 8, 끝자리, 먹일선, 막기반경, 먼저키울, 지킴이);
  return { 이김: 지킴.이김, 심음: 심음.줄, 기록: 지킴.기록.slice(-40) };
}
