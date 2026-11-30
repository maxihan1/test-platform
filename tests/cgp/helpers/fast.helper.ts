import type { GameDriver } from '@platform/kit';

import { 더, 위치, 걸어가기, 판상태 } from './stage.helper.js';
import { 심기종류 } from './play.helper.js';

type 점 = [number, number];
type 찾음 = { path: string; x?: number; y?: number; rect?: [number, number, number, number]; active?: false };
export type 눈 = { 기준: Map<string, 점> };

const 길점 = "//*[contains(@name,'WayPoint')]";

export async function 눈만들기(game: GameDriver): Promise<눈> {
  const 기준 = new Map<string, 점>();
  const 읽은: { path: string; v: number[] }[] = [];
  for (const o of (await 더(game).findAll(길점).catch(() => [])) as 찾음[]) {
    const v = (await game.get(o.path, 'Transform.position').catch(() => null)) as number[] | null;
    if (Array.isArray(v)) 읽은.push({ path: o.path, v: v.map(Number) });
  }
  const 바닥 = Math.min(...읽은.map((r) => r.v[1]));
  for (const r of 읽은) if (r.v[1] < 바닥 + 1.2) 기준.set(r.path, [r.v[0], r.v[2]]);
  return { 기준 };
}

function 맞춤(짝들: { w: 점; s: 점 }[]): number[] | null {
  if (짝들.length < 5) return null;
  const N = Array.from({ length: 8 }, () => Array(9).fill(0) as number[]);
  const 더하기 = (a: number[], b: number) => {
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 8; j++) N[i][j] += a[i] * a[j];
      N[i][8] += a[i] * b;
    }
  };
  for (const { w: [X, Z], s: [u, v] } of 짝들) {
    더하기([X, Z, 1, 0, 0, 0, -u * X, -u * Z], u);
    더하기([0, 0, 0, X, Z, 1, -v * X, -v * Z], v);
  }
  for (let i = 0; i < 8; i++) {
    let p = i;
    for (let r = i + 1; r < 8; r++) if (Math.abs(N[r][i]) > Math.abs(N[p][i])) p = r;
    [N[i], N[p]] = [N[p], N[i]];
    if (Math.abs(N[i][i]) < 1e-12) return null;
    for (let r = 0; r < 8; r++) {
      if (r === i) continue;
      const f = N[r][i] / N[i][i];
      for (let c = i; c < 9; c++) N[r][c] -= f * N[i][c];
    }
  }
  return N.map((r, i) => r[8] / r[i]);
}

export type 풀이 = (o: 찾음) => 점 | null;

export async function 화면풀이(game: GameDriver, 눈: 눈): Promise<풀이 | null> {
  const 짝들: { w: 점; s: 점 }[] = [];
  for (const o of (await 더(game).findAll(길점).catch(() => [])) as 찾음[]) {
    const w = 눈.기준.get(o.path);
    if (w && o.x !== undefined && o.y !== undefined) 짝들.push({ w, s: [o.x, o.y] });
  }
  const h = 맞춤(짝들);
  if (h === null) return null;
  const [a, b, c, d, e, f, g, hh] = h;
  return (o) => {
    if (o.x === undefined || o.y === undefined) return null;
    const [u, v] = [o.x, o.y];
    const m00 = a - g * u, m01 = b - hh * u, m10 = d - g * v, m11 = e - hh * v;
    const det = m00 * m11 - m01 * m10;
    if (Math.abs(det) < 1e-9) return null;
    return [((u - c) * m11 - m01 * (v - f)) / det, (m00 * (v - f) - m10 * (u - c)) / det];
  };
}

const 악마이름 = /(Monster\w*|_Boss\w*|MiddleBoss\w*)\(Clone\)(\[\d+\])?$/;

export async function 빠른악마(game: GameDriver, 풀: 풀이): Promise<{ 주소: string; 자리: 점 }[]> {
  const 모두 = [...((await 더(game).findAll("//*[contains(@name,'Monster')]").catch(() => [])) as 찾음[]), ...((await 더(game).findAll("//*[contains(@name,'Boss')]").catch(() => [])) as 찾음[])];
  const 목록: { 주소: string; 자리: 점 }[] = [];
  for (const o of 모두) {
    if (o.active === false || !악마이름.test(o.path) || /Effect|Mark/.test(o.path)) continue;
    const 자리 = 풀(o);
    if (자리 && 자리[1] > -20) 목록.push({ 주소: o.path, 자리 });
  }
  return 목록;
}

async function 월드자리들(game: GameDriver, 것들: 찾음[]): Promise<{ 주소: string; 자리: 점 }[]> {
  const 값들 = await Promise.all(것들.map((o) => game.get(o.path, 'Transform.position').catch(() => null)));
  const 목록: { 주소: string; 자리: 점 }[] = [];
  값들.forEach((v, i) => {
    if (Array.isArray(v)) 목록.push({ 주소: 것들[i].path, 자리: [Number(v[0]), Number(v[2])] });
  });
  return 목록;
}

export async function 모든악마(game: GameDriver): Promise<{ 주소: string; 자리: 점 }[]> {
  const 모두 = [...((await 더(game).findAll("//*[contains(@name,'Monster')]").catch(() => [])) as 찾음[]), ...((await 더(game).findAll("//*[contains(@name,'Boss')]").catch(() => [])) as 찾음[])];
  const 고른 = 모두.filter((o, i) => o.active !== false && 악마이름.test(o.path) && !/Effect|Mark/.test(o.path) && 모두.findIndex((x) => x.path === o.path) === i);
  return (await 월드자리들(game, 고른)).filter((m) => m.자리[1] > -20);
}

export async function 모든고기(game: GameDriver): Promise<점[]> {
  const 모두 = ((await 더(game).findAll("//*[contains(@name,'MeatDrop(Clone)')]").catch(() => [])) as 찾음[]).filter((o) => o.active !== false);
  return (await 월드자리들(game, 모두)).map((m) => m.자리);
}

export async function 빠른고기(game: GameDriver, 풀: 풀이): Promise<점[]> {
  const 모두 = ((await 더(game).findAll("//*[contains(@name,'MeatDrop(Clone)')]").catch(() => [])) as 찾음[]).filter((o) => o.active !== false);
  return 모두.map(풀).filter((p): p is 점 => p !== null);
}

export async function 자리대보기(game: GameDriver) {
  const 눈 = await 눈만들기(game);
  const 풀 = await 화면풀이(game, 눈);
  if (풀 === null) return { 못함: '길 점 맞춤 실패', 기준: 눈.기준.size };
  const 줄: string[] = [];
  const 대기 = async (이름: string, 주소: string, 거름 = /./) => {
    for (const o of ((await 더(game).findAll(주소).catch(() => [])) as 찾음[]).filter((o) => 거름.test(o.path) && o.active !== false).slice(0, 8)) {
      const 참 = await 위치(game, o.path).catch(() => null);
      const 셈 = 풀(o);
      const 아래 = o.rect ? 풀({ path: o.path, x: o.rect[0] + o.rect[2] / 2, y: o.rect[1] }) : null;
      if (참 && 셈) 줄.push(`${이름} 참 ${참.map((v) => v.toFixed(1))} 셈 ${셈.map((v) => v.toFixed(1))} 아래 ${아래?.map((v) => v.toFixed(1)) ?? '-'} xy ${o.x},${o.y}`);
    }
  };
  await 대기('악마', "//*[contains(@name,'Monster')]", 악마이름);
  await 대기('고기', "//*[contains(@name,'MeatDrop(Clone)')]");
  await 대기('고양이', '/Player(Clone)');
  return { 기준: 눈.기준.size, 줄 };
}

export async function 기다려대보기(game: GameDriver, 한도초 = 55) {
  const 끝 = Date.now() + 한도초 * 1000;
  while (Date.now() < 끝) {
    const 있음 = ((await 더(game).findAll("//*[contains(@name,'Monster')]").catch(() => [])) as 찾음[]).filter((o) => 악마이름.test(o.path) && o.active !== false);
    if (있음.length >= 3) break;
    await new Promise((r) => setTimeout(r, 500));
  }
  return 자리대보기(game);
}

export async function 고기재기(game: GameDriver, 자리: 점 = [38.5, 43.5], 기다림초 = 30) {
  const 줄: string[] = [];
  const 고기수 = async () => ((await 더(game).findAll("//*[contains(@name,'MeatDrop(Clone)')]").catch(() => [])) as 찾음[]).filter((o) => o.active !== false);
  const 간 = await 걸어가기(game, 자리[0], 자리[1], 8, 0.4);
  const 심은 = 간.닿음 ? await 심기종류(game, -3) : null;
  줄.push(`심기 ${간.닿음} ${심은?.심음}`);
  const 끝 = Date.now() + 기다림초 * 1000;
  while (Date.now() < 끝) {
    const s = await 판상태(game);
    줄.push(`처치 ${s.처치} 고기 ${s.고기} 바닥 ${(await 고기수()).length}`);
    await new Promise((r) => setTimeout(r, 3000));
  }
  const 눈 = await 눈만들기(game);
  for (let i = 0; i < 4; i++) {
    const 풀 = await 화면풀이(game, 눈);
    if (풀 === null) break;
    const 나 = await 위치(game);
    const 모두 = (await 고기수()).map((o) => 풀(o.rect ? { path: o.path, x: o.rect[0] + o.rect[2] / 2, y: o.rect[1] } : o)).filter((p): p is 점 => p !== null);
    const g = 모두.sort((a, b) => Math.hypot(a[0] - 나[0], a[1] - 나[1]) - Math.hypot(b[0] - 나[0], b[1] - 나[1]))[0];
    if (!g) break;
    const 앞 = await 판상태(game);
    const 앞수 = 모두.length;
    const 닿 = await 걸어가기(game, g[0], g[1], 6, 0.6);
    await new Promise((r) => setTimeout(r, 400));
    const 뒤 = await 판상태(game);
    줄.push(`줍기 ${g.map((v) => v.toFixed(1))} 닿음 ${닿.닿음} 고기 ${앞.고기}→${뒤.고기} 바닥 ${앞수}→${(await 고기수()).length} 처치 ${앞.처치}→${뒤.처치}`);
  }
  return 줄;
}


export async function 높이와적읽기재기(game: GameDriver, 기다림초 = 40) {
  const 줄: string[] = [];
  const 나 = (await game.get('/Player(Clone)', 'Transform.position').catch(() => null)) as number[] | null;
  줄.push(`고양이 ${JSON.stringify(나)}`);
  const 높이들: number[] = [];
  for (const o of (await 더(game).findAll(길점).catch(() => [])) as 찾음[]) {
    const v = (await game.get(o.path, 'Transform.position').catch(() => null)) as number[] | null;
    if (Array.isArray(v)) 높이들.push(Math.round(Number(v[1]) * 10) / 10);
  }
  줄.push(`길점 ${높이들.length} 높이 ${[...new Set(높이들)].join(',')}`);
  const 끝 = Date.now() + 기다림초 * 1000;
  let 있음: 찾음[] = [];
  while (Date.now() < 끝) {
    있음 = ((await 더(game).findAll("//*[contains(@name,'Monster')]").catch(() => [])) as 찾음[]).filter((o) => 악마이름.test(o.path) && o.active !== false && !/Effect|Mark/.test(o.path));
    if (있음.length >= 8) break;
    await new Promise((r) => setTimeout(r, 1000));
  }
  const t0 = Date.now();
  const 자리들 = await Promise.all(있음.map((o) => game.get(o.path, 'Transform.position').catch(() => null)));
  줄.push(`적 ${있음.length} 나란히 읽기 ${Date.now() - t0}ms 화면좌표있음 ${있음.filter((o) => o.x !== undefined).length}`);
  줄.push(`적 높이 ${[...new Set(자리들.map((v) => (Array.isArray(v) ? Math.round(Number(v[1]) * 10) / 10 : null)))].join(',')}`);
  const t1 = Date.now();
  for (const o of 있음.slice(0, 5)) await game.get(o.path, 'Transform.position').catch(() => null);
  줄.push(`하나씩 5 ${Date.now() - t1}ms`);
  const 고기 = ((await 더(game).findAll("//*[contains(@name,'MeatDrop(Clone)')]").catch(() => [])) as 찾음[]).filter((o) => o.active !== false);
  const 고기자리 = await Promise.all(고기.slice(0, 5).map((o) => game.get(o.path, 'Transform.position').catch(() => null)));
  줄.push(`고기 ${고기.length} 높이 ${JSON.stringify(고기자리)}`);
  return 줄;
}

export async function 적고기읽기(game: GameDriver) {
  const t0 = Date.now();
  const 적 = await 모든악마(game);
  const t1 = Date.now();
  const 고기 = await 모든고기(game);
  return { 적수: 적.length, 적ms: t1 - t0, 적앞: 적.slice(0, 4).map((m) => m.자리.map((v) => v.toFixed(1)).join(',')), 고기수: 고기.length, 고기ms: Date.now() - t1 };
}
