import type { GameDriver } from '@platform/kit';

import { 걸어가기, 거리, 더, 쉬기, 심긴식물, 위치, 판상태 } from './stage.helper.js';

type 점 = [number, number];
const 둘 = (n: number) => Number(n.toFixed(2));

async function 미리보기이름(game: GameDriver): Promise<string | null> {
  const 모두 = (await 더(game).findAll("//*[contains(@name,'_Preview(Clone)')]").catch(() => [])) as { path: string; active?: false }[];
  return 모두.find((o) => o.active !== false)?.path ?? null;
}

async function 미리보기끄기(game: GameDriver) {
  if ((await 미리보기이름(game)) === null) return;
  await game.key('F');
  await 쉬기(350);
}

async function 미리보기띄우기(game: GameDriver, 종류: string): Promise<string | null> {
  if ((await 미리보기이름(game)) === null) await game.key('X');
  let 이름: string | null = null;
  for (let i = 0; i < 8 && (이름 = await 미리보기이름(game)) === null; i++) await 쉬기(200);
  for (let i = 0; i < 5 && 이름 !== null && !이름.includes(종류); i++) {
    await game.key('E');
    await 쉬기(350);
    이름 = await 미리보기이름(game);
  }
  return 이름 !== null && 이름.includes(종류) ? 이름 : null;
}

async function 한종류쓸기(game: GameDriver, 꽃: 점, 종류: string, 탭초: number, 시작거리: number, 쉼ms: number) {
  await 미리보기끄기(game);
  const 간 = await 걸어가기(game, 꽃[0], 꽃[1] + 시작거리, 8, 0.3);
  const 이름 = await 미리보기띄우기(game, 종류);
  if (이름 === null) {
    await 미리보기끄기(game);
    return { 종류, 못띄움: 'true', 도착: 간.자리.map(둘) };
  }
  const 둘레 = Number(await game.get(이름, 'PlantPreview.TypeData.ColRange').catch(() => NaN));
  const 줄: [number, number, number][] = [];
  let 앞나 = await 위치(game);
  let 섬 = 0;
  for (let i = 0; i < 30; i++) {
    await game.key('DownArrow', { duration: 탭초 });
    await 쉬기(쉼ms);
    const 자리 = await 위치(game, 이름).catch(() => null);
    if (자리 === null) break;
    const d = 거리(자리, 꽃);
    const 빈 = String(await game.get(이름, 'PlantPreview.IsPositionFree').catch(() => '?')) === 'true' ? 1 : 0;
    const 나 = await 위치(game);
    줄.push([둘(d), 빈, 둘(거리(나, 꽃))]);
    if (d < 0.5) break;
    if (거리(나, 앞나) < 0.02) {
      섬 += 1;
      if (섬 >= 4) break;
    } else 섬 = 0;
    앞나 = 나;
  }
  await 미리보기끄기(game);
  const 빈거리 = 줄.filter(([, v]) => v === 1).map(([d]) => d);
  const 막힌거리 = 줄.filter(([, v]) => v === 0).map(([d]) => d);
  return {
    종류,
    둘레,
    빈가장가까이: 빈거리.length > 0 ? Math.min(...빈거리) : null,
    막힌가장멀리: 막힌거리.length > 0 ? Math.max(...막힌거리) : null,
    고양이가장가까이: 줄.length > 0 ? Math.min(...줄.map(([, , c]) => c)) : null,
    줄: 줄.map(([d, v]) => `${d}${v === 1 ? 'o' : 'x'}`).join(' '),
  };
}

export async function 심고둘레(game: GameDriver, 꽃자리: 점 = [31, 30], 심을종류 = 'RedFlower', 종류들: string[] = ['RedFlower', 'Sniper', 'Blaster'], 탭초 = 0.03, 시작거리 = 4.5, 쉼ms = 250) {
  await 미리보기끄기(game);
  await 걸어가기(game, 꽃자리[0], 꽃자리[1] + 2, 8, 0.6);
  const 간 = await 걸어가기(game, 꽃자리[0], 꽃자리[1], 8, 0.4);
  const 앞 = (await 심긴식물(game)).length;
  const 이름 = await 미리보기띄우기(game, 심을종류);
  if (이름 === null || !간.닿음) {
    await 미리보기끄기(game);
    return { 재둘레대기: { 심음: 'false', 미리보기: 이름 ?? '없음', 도착: 간.자리.map(둘) } };
  }
  await game.key('X');
  for (let i = 0; i < 8 && (await 심긴식물(game)).length <= 앞; i++) await 쉬기(250);
  await 미리보기끄기(game);
  const 심긴 = (await 심긴식물(game)).filter((p) => p.종류 === 심을종류).sort((a, b) => 거리(꽃자리, [a.x, a.z]) - 거리(꽃자리, [b.x, b.z]))[0];
  if (심긴 === undefined) return { 재둘레대기: { 심음: 'false', 도착: 간.자리.map(둘) } };
  return 둘레쓸기(game, [심긴.x, 심긴.z], 종류들, 탭초, 시작거리, 쉼ms);
}

export async function 둘레쓸기(game: GameDriver, 꽃자리: 점 = [31, 30], 종류들: string[] = ['RedFlower', 'Sniper', 'Blaster'], 탭초 = 0.03, 시작거리 = 4.5, 쉼ms = 250) {
  const 꽃 = (await 심긴식물(game)).filter((p) => 거리([p.x, p.z], 꽃자리) < 2)[0];
  if (꽃 === undefined) return { 재둘레대기: { 식물: '없음' } };
  const 꽃둘레 = Number(await game.get(꽃.주소, 'PlantStatus.TypeData.ColRange').catch(() => NaN));
  const 결과 = [];
  for (const 종류 of 종류들) 결과.push(await 한종류쓸기(game, [꽃.x, 꽃.z], 종류, 탭초, 시작거리, 쉼ms));
  const 판정 = 결과.map((r) => {
    if (!('둘레' in r) || r.둘레 === undefined || r.빈가장가까이 == null || r.막힌가장멀리 == null) return '모름';
    const 합 = 꽃둘레 + r.둘레;
    return r.막힌가장멀리 <= 합 + 0.08 && r.빈가장가까이 >= 합 - 0.08 && r.막힌가장멀리 < r.빈가장가까이 ? '합' : `다름(합 ${둘(합)})`;
  });
  return {
    재둘레: {
      꽃종류: 꽃.종류,
      꽃둘레,
      꽃: [둘(꽃.x), 둘(꽃.z)],
      결과,
      판정: 판정.join(','),
      합맞음: String(판정.every((p) => p === '합')),
      웨이브: (await 판상태(game)).웨이브,
    },
  };
}
