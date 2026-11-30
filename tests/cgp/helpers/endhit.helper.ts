import type { GameDriver } from '@platform/kit';

import { 캐릭터선택으로 } from './play.helper.js';
import { 거리, 걸어가기, 쉬기, 스테이지로, 악마들, 판상태, 위치 } from './stage.helper.js';

type 점 = [number, number];

export async function 맵만들어가기(game: GameDriver, 맵이름: string) {
  const 들어감 = await 캐릭터선택으로(game);
  const 판 = await 스테이지로(game, 맵이름);
  return { 들어감, 판, 상태: await 판상태(game) };
}

export async function 길끝피해(game: GameDriver, 초: number, 끝들: 점[], 반경 = 3) {
  const 시작 = Date.now();
  const 줄: { 초: number; 나무: number; 곁: number[]; 남은: string; 웨이브: string }[] = [];
  const 깎임: { 초: number; 앞: number; 뒤: number; 곁합: number; 사이초: number }[] = [];
  let 앞: { 초: number; 나무: number } | null = null;
  while (Date.now() - 시작 < 초 * 1000) {
    const 상태 = await 판상태(game);
    if (상태.끝) break;
    const 들 = (await 악마들(game)).filter((m) => 끝들.some((e) => 거리([m.x, m.z], e) <= 반경));
    const 산: { x: number; z: number }[] = [];
    for (const m of 들) if (Number(await game.get(m.주소, 'MonsterNetworkHP.HP.Value').catch(() => 0)) > 0) 산.push(m);
    const 곁 = 끝들.map((e) => 산.filter((m) => 거리([m.x, m.z], e) <= 반경).length);
    const t = (Date.now() - 시작) / 1000;
    줄.push({ 초: Number(t.toFixed(1)), 나무: 상태.세계수, 곁, 남은: 상태.남은, 웨이브: 상태.웨이브 });
    if (앞 !== null && 상태.세계수 !== 앞.나무) 깎임.push({ 초: Number(t.toFixed(1)), 앞: 앞.나무, 뒤: 상태.세계수, 곁합: 곁.reduce((a, b) => a + b, 0), 사이초: Number((t - 앞.초).toFixed(1)) });
    if (앞 === null || 상태.세계수 !== 앞.나무) 앞 = { 초: t, 나무: 상태.세계수 };
    await 쉬기(150);
  }
  return { 자리: await 위치(game).catch(() => null), 상태: await 판상태(game), 깎임: 깎임.slice(-40), 줄: 줄.filter((_, i) => i % 3 === 0).slice(-40) };
}

const 악마체력 = async (game: GameDriver, 주소: string) => Number(await game.get(주소, 'MonsterNetworkHP.HP.Value').catch(() => NaN));
const 기절함 = async (game: GameDriver, 주소: string) => String(await game.get(주소, 'MonsterAI.IsStunned').catch(() => 'false')) === 'true';

async function 바라봄(game: GameDriver, 나: 점, 그: 점) {
  const dx = 그[0] - 나[0];
  const dz = 그[1] - 나[1];
  await game.key(Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 'RightArrow' : 'LeftArrow') : dz > 0 ? 'UpArrow' : 'DownArrow', { duration: 0.12 });
}

async function 붙어치기(game: GameDriver, 주소: string): Promise<{ 기절: boolean; 앞: number; 뒤: number; 붙은: number }> {
  {
    const 나 = await 위치(game);
    const 그 = (await 위치(game, 주소).catch(() => null)) as 점 | null;
    const d = 그 === null ? 1 : 거리(나, 그);
    if (그 !== null && (d < 0.6 || d > 1.9)) {
      const 비율 = d < 0.01 ? 0 : (d - 1.2) / d;
      await 걸어가기(game, 나[0] + (그[0] - 나[0]) * 비율, 나[1] + (그[1] - 나[1]) * 비율, 0.8, 0.4);
    }
  }
  const 나 = await 위치(game);
  const 그 = ((await 위치(game, 주소).catch(() => null)) ?? 나) as 점;
  await 바라봄(game, 나, 그);
  const 앞 = await 악마체력(game, 주소);
  const 기절 = await 기절함(game, 주소);
  await game.key('Z');
  let 뒤 = 앞;
  const 친때 = Date.now();
  while (뒤 === 앞 && Date.now() - 친때 < 1000) {
    await 쉬기(50);
    뒤 = await 악마체력(game, 주소);
  }
  return { 기절, 앞, 뒤, 붙은: Number(거리(나, 그).toFixed(1)) };
}

export async function 폭탄Z재기(game: GameDriver, 자리: 점, 한도초 = 50, 거리창: [number, number] = [5, 9]) {
  await 걸어가기(game, 자리[0], 자리[1], 6, 0.5);
  const 시작 = Date.now();
  const 줄: string[] = [];
  const 기절Z: number[] = [];
  const 그냥Z: number[] = [];
  while (기절Z.length < 3 && Date.now() - 시작 < 한도초 * 1000) {
    if ((await 판상태(game)).끝) break;
    const 나 = await 위치(game);
    const 둘레: { 주소: string; x: number; z: number; d: number }[] = [];
    for (const m of await 악마들(game)) {
      const d = 거리(나, [m.x, m.z]);
      if (d <= 9.5) 둘레.push({ ...m, d });
    }
    const 쿨 = Number(await game.get('/Player(Clone)', 'PlayerStatus.BombCoolTime').catch(() => 9));
    if (그냥Z.length < 2 && 둘레.some((m) => m.d < 2.5)) {
      const 곁 = 둘레.sort((a, b) => a.d - b.d)[0];
      if (!(await 기절함(game, 곁.주소))) {
        const 친 = await 붙어치기(game, 곁.주소);
        if (!친.기절 && 친.뒤 < 친.앞) 그냥Z.push(친.앞 - 친.뒤);
        줄.push(`그냥Z ${곁.주소.split('/').pop()} 기절${친.기절} 붙은${친.붙은} ${친.앞}→${친.뒤}`);
        continue;
      }
    }
    둘레.sort((a, b) => a.d - b.d);
    const 앞쪽 = 둘레.filter((m) => m.d >= 거리창[0] && m.d <= 거리창[1]);
    if (쿨 > 0.05 || 앞쪽.length === 0) {
      await 쉬기(120);
      continue;
    }
    await 바라봄(game, 나, [앞쪽[0].x, 앞쪽[0].z]);
    await game.key('Q');
    const 던진때 = Date.now();
    let 맞은: { 주소: string } | null = null;
    while (Date.now() - 던진때 < 2200 && 맞은 === null) {
      for (const m of 둘레.filter((x) => x.d >= 거리창[0] - 2.5).slice(0, 8)) if (await 기절함(game, m.주소)) { 맞은 = m; break; }
      if (맞은 === null) await 쉬기(40);
    }
    if (맞은 === null) {
      줄.push(`Q 겨눔거리${앞쪽[0].d.toFixed(1)} 기절 없음`);
      continue;
    }
    const 기절뒤 = Date.now() - 던진때;
    const 친 = await 붙어치기(game, 맞은.주소);
    if (친.기절 && 친.뒤 < 친.앞) 기절Z.push(친.앞 - 친.뒤);
    줄.push(`기절Z ${맞은.주소.split('/').pop()} Q뒤${기절뒤}ms 기절${친.기절} 붙은${친.붙은} ${친.앞}→${친.뒤} 친때Q뒤${Date.now() - 던진때}ms`);
  }
  const 고양이 = String(await game.get('/Player(Clone)', 'PlayerStatus.Data.name').catch(() => '?'));
  return { 고양이, 기절Z, 그냥Z, 줄, 상태: await 판상태(game) };
}

export async function 폭탄쿨재기(game: GameDriver, 번 = 2) {
  const 쿨 = async () => Number(await game.get('/Player(Clone)', 'PlayerStatus.BombCoolTime').catch(() => NaN));
  const 잰: { 던진뒤: number; 처음쿨: number; 찬초: number }[] = [];
  for (let i = 0; i < 번; i++) {
    for (let j = 0; j < 80 && (await 쿨()) > 0; j++) await 쉬기(100);
    await game.key('Q');
    const 던진때 = Date.now();
    let 처음 = NaN;
    for (let j = 0; j < 20 && !(처음 > 0); j++) {
      await 쉬기(50);
      처음 = await 쿨();
    }
    const 처음때 = (Date.now() - 던진때) / 1000;
    while ((await 쿨()) > 0 && Date.now() - 던진때 < 12_000) await 쉬기(50);
    잰.push({ 던진뒤: Number(처음때.toFixed(2)), 처음쿨: Number(처음.toFixed(2)), 찬초: Number(((Date.now() - 던진때) / 1000).toFixed(2)) });
  }
  return { 잰, 상태: await 판상태(game) };
}

async function 악마몇(game: GameDriver, 수: number): Promise<{ 주소: string; x: number; z: number }[]> {
  const 모두 = (await (game as GameDriver & { findAll(a: string): Promise<{ path: string }[]> }).findAll("//*[contains(@name,'Monster')]").catch(() => []))
    .map((o) => o.path)
    .filter((p) => /Monster\w*\(Clone\)(\[\d+\])?$/.test(p) && !/Effect/.test(p))
    .sort()
    .slice(0, 수);
  const 목록: { 주소: string; x: number; z: number }[] = [];
  for (const 주소 of 모두) {
    const 자리 = await 위치(game, 주소).catch(() => null);
    if (자리) 목록.push({ 주소, x: 자리[0], z: 자리[1] });
  }
  return 목록;
}

export async function 멈춘악마자리(game: GameDriver, 초: number, 칸 = 2, 몇 = 30) {
  const 시작 = Date.now();
  let 앞: Map<string, 점> = new Map();
  const 모음 = new Map<string, number>();
  const 줄: string[] = [];
  let 앞나무 = NaN;
  while (Date.now() - 시작 < 초 * 1000) {
    const 상태 = await 판상태(game);
    if (상태.끝) break;
    const 지금 = new Map<string, 점>();
    for (const m of await 악마몇(game, 몇)) 지금.set(m.주소, [m.x, m.z]);
    const 선: 점[] = [];
    for (const [k, p] of 지금) {
      const q = 앞.get(k);
      if (q && 거리(p, q) < 0.15) 선.push(p);
    }
    const 깎임 = 상태.세계수 < 앞나무;
    if (깎임) {
      const 묶음 = new Map<string, number>();
      for (const p of 선) {
        const 열쇠 = `${Math.round(p[0] / 칸) * 칸},${Math.round(p[1] / 칸) * 칸}`;
        묶음.set(열쇠, (묶음.get(열쇠) ?? 0) + 1);
        모음.set(열쇠, (모음.get(열쇠) ?? 0) + 1);
      }
      줄.push(`${((Date.now() - 시작) / 1000).toFixed(0)}s 나무${앞나무}→${상태.세계수} 멈춤${선.length}/${지금.size} ${[...묶음.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, n]) => `(${k})${n}`).join(' ')}`);
    }
    앞나무 = 상태.세계수;
    앞 = 지금;
  }
  return { 자리: await 위치(game).catch(() => null), 상태: await 판상태(game), 모음: [...모음.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12), 줄: 줄.slice(-15) };
}

export async function 불꽃둘레재기(game: GameDriver, 꽃: 점, 초 = 50, 반경 = 9) {
  const 시작 = Date.now();
  let 앞 = new Map<string, number>();
  const 번들: { 초: number; 수: number; 피해: number[]; 퍼짐: number; 꽃에서: number[] }[] = [];
  while (Date.now() - 시작 < 초 * 1000) {
    if ((await 판상태(game)).끝) break;
    const 지금 = new Map<string, number>();
    const 자리 = new Map<string, 점>();
    for (const m of await 악마몇(game, 60)) {
      if (거리([m.x, m.z], 꽃) > 반경) continue;
      지금.set(m.주소, Number(await game.get(m.주소, 'MonsterNetworkHP.HP.Value').catch(() => NaN)));
      자리.set(m.주소, [m.x, m.z]);
    }
    const 맞은: string[] = [];
    for (const [k, hp] of 지금) {
      const 전 = 앞.get(k);
      if (전 !== undefined && 전 > 0 && hp < 전) 맞은.push(k);
    }
    if (맞은.length > 0) {
      const 점들 = 맞은.map((k) => 자리.get(k) as 점);
      const 가운데: 점 = [점들.reduce((a, p) => a + p[0], 0) / 점들.length, 점들.reduce((a, p) => a + p[1], 0) / 점들.length];
      번들.push({
        초: Number(((Date.now() - 시작) / 1000).toFixed(1)),
        수: 맞은.length,
        피해: 맞은.map((k) => Number(((앞.get(k) as number) - (지금.get(k) as number)).toFixed(0))),
        퍼짐: Number(Math.max(...점들.map((p) => 거리(p, 가운데)), 0).toFixed(1)),
        꽃에서: 점들.map((p) => Number(거리(p, 꽃).toFixed(1))),
      });
    }
    앞 = 지금;
    await 쉬기(80);
  }
  return { 번들: 번들.slice(-25), 상태: await 판상태(game) };
}

export async function 칸보기(game: GameDriver) {
  const 미리 = async () => ((await (game as GameDriver & { findAll(a: string): Promise<{ path: string; active?: false }[]> }).findAll("//*[contains(@name,'_Preview(Clone)')]").catch(() => [])).filter((o) => o.active !== false).map((o) => o.path.split('/').pop() ?? ''));
  await game.key('X');
  await 쉬기(600);
  const 본: string[] = [];
  for (let i = 0; i < 4; i++) {
    본.push((await 미리()).join('+') || '-');
    await game.key('E');
    await 쉬기(500);
  }
  await game.key('F');
  await 쉬기(400);
  return { 본, 상태: await 판상태(game) };
}
