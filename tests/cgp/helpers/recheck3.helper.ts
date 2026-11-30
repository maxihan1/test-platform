import type { GameDriver } from '@platform/kit';

import { 폭탄Z재기 } from './endhit.helper.js';
import { 들어가기, 맵만 } from './recheck2.helper.js';
import { 걸어가기, 거리, 더, 바닥고기, 쉬기, 심긴식물, 악마들, 위치, 판상태 } from './stage.helper.js';

type 점 = [number, number];
const 둘 = (n: number) => Number(n.toFixed(2));
const 체력 = async (game: GameDriver, 주소: string) => Number(await game.get(주소, 'MonsterNetworkHP.HP.Value').catch(() => NaN));

async function 미리보기이름(game: GameDriver): Promise<string | null> {
  const 모두 = (await 더(game).findAll("//*[contains(@name,'_Preview(Clone)')]").catch(() => [])) as { path: string; active?: false }[];
  return 모두.find((o) => o.active !== false)?.path ?? null;
}

export async function 불꽃심기(game: GameDriver, 자리: 점 = [28, 36.5], 종류 = 'RedFlower') {
  const 맵 = await 맵만(game);
  await 걸어가기(game, 자리[0] - 2, 자리[1] - 4, 8, 0.6);
  const 간 = await 걸어가기(game, 자리[0], 자리[1], 8, 0.4);
  const 앞 = (await 심긴식물(game)).length;
  if ((await 미리보기이름(game)) === null) await game.key('X');
  let 이름: string | null = null;
  for (let i = 0; i < 8 && (이름 = await 미리보기이름(game)) === null; i++) await 쉬기(200);
  for (let i = 0; i < 5 && 이름 !== null && !이름.includes(종류); i++) {
    await game.key('E');
    await 쉬기(350);
    이름 = await 미리보기이름(game);
  }
  if (이름 === null || !이름.includes(종류) || !간.닿음) {
    if (이름 !== null) await game.key('F');
    return { 재불심: { 심음: 'false', 미리보기: 이름 ?? '없음', 도착: 간.자리.map(둘), 맵 } };
  }
  await game.key('X');
  for (let i = 0; i < 6; i++) {
    await 쉬기(250);
    if ((await 심긴식물(game)).length > 앞) break;
  }
  const 꽃 = (await 심긴식물(game)).filter((p) => p.종류 === 종류).sort((a, b) => 거리(자리, [a.x, a.z]) - 거리(자리, [b.x, b.z]))[0];
  return { 재불심: { 심음: String(꽃 !== undefined), 도착: 간.자리.map(둘), 꽃: 꽃 ? [둘(꽃.x), 둘(꽃.z)] : null, 웨이브: (await 판상태(game)).웨이브 } };
}

export async function 끝같이재기(game: GameDriver, 꽃자리: 점 = [28, 36.5], 초 = 50, 반경 = 9) {
  const 꽃 = (await 심긴식물(game)).filter((p) => 거리([p.x, p.z], 꽃자리) < 2)[0];
  if (꽃 === undefined) return { 재불끝대기: { 식물: '없음' } };
  const 앞체력 = new Map<string, number>();
  const 같이: { 수: number; 퍼짐: number; 꽃거리: number }[] = [];
  let 읽기 = 0;
  let 맞은읽기 = 0;
  const 끝 = Date.now() + 초 * 1000;
  while (Date.now() < 끝) {
    if ((await 판상태(game)).끝) break;
    const 곁 = (await 악마들(game)).filter((a) => 거리([a.x, a.z], [꽃.x, 꽃.z]) < 반경);
    const 맞음: 점[] = [];
    for (const a of 곁) {
      const hp = await 체력(game, a.주소);
      const 전 = 앞체력.get(a.주소);
      if (전 !== undefined && hp < 전 - 0.5) 맞음.push([a.x, a.z]);
      앞체력.set(a.주소, hp);
    }
    if (곁.length > 0) 읽기 += 1;
    if (맞음.length >= 1) 맞은읽기 += 1;
    if (맞음.length >= 2) {
      const 가운데: 점 = [맞음.reduce((s, m) => s + m[0], 0) / 맞음.length, 맞음.reduce((s, m) => s + m[1], 0) / 맞음.length];
      같이.push({ 수: 맞음.length, 퍼짐: 둘(Math.max(...맞음.map((m) => 거리(m, 가운데)))), 꽃거리: 둘(거리(가운데, [꽃.x, 꽃.z])) });
    }
  }
  if (읽기 < 3) return { 재불끝대기: { 읽기 } };
  return {
    재불끝: {
      종류: 꽃.종류,
      읽기,
      맞은읽기,
      같이수: 같이.length,
      같이맞음: String(같이.length >= 1),
      최대수: Math.max(0, ...같이.map((x) => x.수)),
      최대퍼짐: Math.max(0, ...같이.map((x) => x.퍼짐)),
      퍼짐3안: String(같이.every((x) => x.퍼짐 <= 3)),
      보기: 같이.slice(0, 6),
      끝상태: await 판상태(game),
    },
  };
}

async function 바라보기(game: GameDriver, 나: 점, 그: 점) {
  const dx = 그[0] - 나[0];
  const dz = 그[1] - 나[1];
  await game.key(Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 'RightArrow' : 'LeftArrow') : dz > 0 ? 'UpArrow' : 'DownArrow', { duration: 0.04 });
}

export async function Z계속재기(game: GameDriver, 누름: '눌러둠' | '한번' = '눌러둠', 설자리: 점 = [14.5, 38.8], 재는초 = 3, 기다림초 = 45) {
  if ((await 미리보기이름(game)) !== null) {
    await game.key('F');
    await 쉬기(400);
  }
  await 걸어가기(game, 설자리[0], 설자리[1], 8, 0.5);
  const 한도 = Date.now() + 기다림초 * 1000;
  let 곁: { 주소: string; x: number; z: number }[] = [];
  while (Date.now() < 한도) {
    const 나 = await 위치(game);
    곁 = (await 악마들(game)).filter((a) => 거리([a.x, a.z], 나) < 2);
    if (곁.length >= 1) break;
    await 쉬기(200);
  }
  if (곁.length === 0 && 기다림초 > 0) return { 재Z계속대기: { 곁: 0 } };
  const 나 = await 위치(game);
  if (곁.length > 0) await 바라보기(game, 나, [곁[0].x, 곁[0].z]);
  const 동작 = async () => String(await game.get('/Player(Clone)', 'ActionHandler.CurrentActionId').catch(() => '?'));
  const 쉼동작 = 'ActionID(-1)';
  const 처음동작 = await 동작();
  const 본동작 = new Set<string>();
  let 휘두름 = 0;
  let 앞동작 = 쉼동작;
  const 줄: [string, number][] = [];
  const 앞체력 = new Map<string, number>();
  for (const a of (await 악마들(game)).filter((a) => 거리([a.x, a.z], 나) < 3.5)) 앞체력.set(a.주소, await 체력(game, a.주소));
  let 맞은때 = 0;
  const 깎임: number[] = [];
  if (누름 === '눌러둠') await game.keyDown('Z');
  else await game.key('Z', { duration: 0.05 });
  try {
    const 끝 = Date.now() + 재는초 * 1000;
    while (Date.now() < 끝) {
      const 지금동작 = await 동작();
      if (지금동작 !== 쉼동작 && 지금동작 !== 앞동작) 휘두름 += 1;
      if (지금동작 !== 쉼동작) 본동작.add(지금동작);
      앞동작 = 지금동작;
      const 짧게 = 지금동작.replace(/\D*(-?\d+)\D*/, '$1');
      if (줄.length > 0 && 줄[줄.length - 1][0] === 짧게) 줄[줄.length - 1][1] += 1;
      else 줄.push([짧게, 1]);
      let 이번 = false;
      if (기다림초 > 0) for (const a of (await 악마들(game)).filter((a) => 거리([a.x, a.z], 나) < 3.5)) {
        const hp = await 체력(game, a.주소);
        const 전 = 앞체력.get(a.주소);
        if (전 !== undefined && hp < 전 - 0.5) {
          이번 = true;
          깎임.push(둘(전 - hp));
        }
        앞체력.set(a.주소, hp);
      }
      if (이번) 맞은때 += 1;
      await 쉬기(20);
    }
  } finally {
    if (누름 === '눌러둠') await game.keyUp('Z');
  }
  return { 재Z휘두름: { 누름, 재는초, 곁수: 곁.length, 처음동작, 본동작: [...본동작].join(','), 휘두름, 여러번: String(휘두름 >= 2), 이어짐: 줄.map(([a, n]) => `${a}x${n}`).join(' '), 맞은때, 깎임: 깎임.slice(0, 8).join(',') } };
}

export async function 기절배율재기(game: GameDriver, 자리: 점 = [12.5, 39.2], 한도초 = 50, 거리창: [number, number] = [7, 9]) {
  const r = await 폭탄Z재기(game, 자리, 한도초, 거리창);
  const 그냥 = Math.max(0, ...r.그냥Z);
  const 기절 = Math.max(0, ...r.기절Z);
  if (그냥 === 0 || 기절 === 0) return { 재기절대기: { 고양이: r.고양이, 그냥Z: r.그냥Z.join(','), 기절Z: r.기절Z.join(','), 줄: r.줄.slice(0, 6) } };
  return { 재기절: { 고양이: r.고양이, 평소: 그냥, 기절, 배율: 둘(기절 / 그냥), 그냥Z: r.그냥Z.join(','), 기절Z: r.기절Z.join(','), 줄: r.줄.slice(0, 6) } };
}

async function 휘두름재기(game: GameDriver, 누름: '눌러둠' | '한번', 재는초 = 3) {
  const 동작 = async () => String(await game.get('/Player(Clone)', 'ActionHandler.CurrentActionId').catch(() => '?')).match(/-?\d+/)?.[0] ?? '?';
  const 줄: [string, number][] = [];
  let 휘두름 = 0;
  let 앞 = '-1';
  if (누름 === '눌러둠') await game.keyDown('Z');
  else await game.key('Z', { duration: 0.05 });
  try {
    const 끝 = Date.now() + 재는초 * 1000;
    while (Date.now() < 끝) {
      const 지금 = await 동작();
      if (지금 !== '-1' && 지금 !== 앞) 휘두름 += 1;
      앞 = 지금;
      if (줄.length > 0 && 줄[줄.length - 1][0] === 지금) 줄[줄.length - 1][1] += 1;
      else 줄.push([지금, 1]);
      await 쉬기(15);
    }
  } finally {
    if (누름 === '눌러둠') await game.keyUp('Z');
  }
  const 모두 = 줄.reduce((n, [, k]) => n + k, 0);
  const 공격 = 줄.filter(([a]) => a !== '-1' && a !== '?').reduce((n, [, k]) => n + k, 0);
  return { 누름, 재는초, 휘두름, 끝까지공격: String(모두 > 0 && 공격 === 모두), 공격비율: 둘(공격 / Math.max(1, 모두)), 이어짐: 줄.map(([a, n]) => `${a}x${n}`).join(' ') };
}

export async function 들어가Z불꽃(game: GameDriver, 꽃자리: 점 = [28, 34.3], 재는초 = 3) {
  const 맵 = await 맵만(game);
  if (맵.재맵.장면 !== 'BossRoom3') return { 재한판: { 맵 } };
  await 쉬기(500);
  const 눌러둠 = await 휘두름재기(game, '눌러둠', 재는초);
  await 쉬기(800);
  const 한번 = await 휘두름재기(game, '한번', 재는초);
  const 심 = await 불꽃만심기(game, 꽃자리);
  return { 재Z휘: { 눌러둠, 한번 }, 재불심: 심, 웨이브: (await 판상태(game)).웨이브 };
}

async function 불꽃만심기(game: GameDriver, 자리: 점, 종류 = 'RedFlower') {
  await 걸어가기(game, 자리[0] - 2, 자리[1] - 4, 8, 0.6);
  const 간 = await 걸어가기(game, 자리[0], 자리[1], 8, 0.4);
  const 앞 = (await 심긴식물(game)).length;
  if ((await 미리보기이름(game)) === null) await game.key('X');
  let 이름: string | null = null;
  for (let i = 0; i < 8 && (이름 = await 미리보기이름(game)) === null; i++) await 쉬기(200);
  for (let i = 0; i < 5 && 이름 !== null && !이름.includes(종류); i++) {
    await game.key('E');
    await 쉬기(350);
    이름 = await 미리보기이름(game);
  }
  if (이름 === null || !이름.includes(종류) || !간.닿음) {
    if (이름 !== null) await game.key('F');
    return { 심음: 'false', 도착: 간.자리.map(둘) };
  }
  await game.key('X');
  for (let i = 0; i < 6; i++) {
    await 쉬기(250);
    if ((await 심긴식물(game)).length > 앞) break;
  }
  const 꽃 = (await 심긴식물(game)).filter((p) => p.종류 === 종류).sort((a, b) => 거리(자리, [a.x, a.z]) - 거리(자리, [b.x, b.z]))[0];
  return { 심음: String(꽃 !== undefined), 도착: 간.자리.map(둘), 꽃: 꽃 ? [둘(꽃.x), 둘(꽃.z)] : null };
}

export async function 들어가Z(game: GameDriver, 맵 = '메리 크리스마스', 재는초 = 3) {
  const 판 = await 들어가기(game, 맵);
  if (판.자리 === null) return { 재한판: { 장면: 판.장면 } };
  await 쉬기(500);
  const 눌러둠 = await 휘두름재기(game, '눌러둠', 재는초);
  await 쉬기(800);
  const 한번 = await 휘두름재기(game, '한번', 재는초);
  return { 재Z휘: { 눌러둠, 한번 }, 장면: 판.장면, 웨이브: (await 판상태(game)).웨이브 };
}

export async function 고기재기(game: GameDriver, 기다림초 = 30, 걸음초 = 0.04) {
  const 한도 = Date.now() + 기다림초 * 1000;
  let 고기들: 점[] = [];
  let 고른: 점 | null = null;
  while (Date.now() < 한도 && 고른 === null) {
    const 앞 = await 바닥고기(game);
    await 쉬기(1200);
    고기들 = await 바닥고기(game);
    if ((await 판상태(game)).끝) return { 재고기대기: { 판끝: 'true' } };
    const 선것 = 고기들.filter((g) => 앞.some((h) => 거리(g, h) < 0.05));
    const 나 = await 위치(game);
    선것.sort((a, b) => 거리(a, 나) - 거리(b, 나));
    고른 = 선것[0] ?? null;
  }
  if (고른 === null) return { 재고기대기: { 바닥: 고기들.length } };
  const g = 고른;
  const 덩이 = 고기들.filter((h) => 거리(g, h) < 1.2).length;
  const 간 = await 걸어가기(game, g[0], g[1] - 2.8, 6, 0.3);
  const 시작고기 = (await 판상태(game)).고기;
  let 앞거리 = 거리(await 위치(game), g);
  const 처음거리 = 앞거리;
  let 뒤거리 = NaN;
  let 곁수 = 0;
  for (let i = 0; i < 35; i++) {
    await game.key('UpArrow', { duration: 걸음초 });
    await 쉬기(150);
    const 나 = await 위치(game);
    const 지금 = 거리(나, g);
    if ((await 판상태(game)).고기 > 시작고기) {
      뒤거리 = 지금;
      곁수 = 고기들.filter((h) => 거리(나, h) <= 지금 + 0.3).length;
      break;
    }
    앞거리 = 지금;
  }
  await 쉬기(800);
  const 늘음 = (await 판상태(game)).고기 - 시작고기;
  return {
    재줍: {
      닿음: String(간.닿음),
      처음거리: 둘(처음거리),
      앞거리: 둘(앞거리),
      뒤거리: 둘(뒤거리),
      주움: String(늘음 > 0),
      한발안: String(늘음 > 0 && 뒤거리 < 1.7 && 앞거리 > 뒤거리),
      덩이,
      곁수,
      늘음,
      곁만큼: String(늘음 > 0 && 늘음 === 곁수),
    },
  };
}
