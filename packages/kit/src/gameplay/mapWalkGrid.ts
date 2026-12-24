// 맵 점검의 칸 상태와 걷는 순서. 어느 칸을 걸었는지 적어 두고, 다음에 걸을 곧은 구간과 거기까지 가는 길을 정한다 (도메인/탐색적테스트 §3.18 "맵 점검")
// 게임을 부르지 않는다. 실제로 걷는 것은 mapWalk.ts 이고, 파일에 남기는 것은 작성 스크립트다
import { 꺾임점, 칸크기 } from './grid.js';
import type { 점 } from './simInput.js';

/** 칸 숫자의 뜻(§7 `맵`). 0 훑지 않음 · 1 걸은 칸 · 2 갈 수 없는 칸 · 3 걷지 못한 칸 · 4 닿지 못한 칸. kit `격자자료` 의 숫자와 다르다 */
export const 맵칸 = { 훑지않음: 0, 걸음: 1, 못감: 2, 남음: 3, 못닿음: 4 } as const;

export type 이상종류 = '끼임' | '떨어짐' | '맵 밖 이동' | '닿지 못하는 물건' | '닿지 못하는 칸';
/** 이상한 자리 하나. 자리는 게임 좌표(가로 · 세로), 칸은 상태 배열의 번호 */
export interface 이상한자리 { 종류: 이상종류; 자리: 점; 칸: number; 글: string }

/** 걷기 함수가 부를 때마다 이어 쓰는 상태. 부르는 쪽이 들고 있어 함수가 끊겨도 그때까지 걸은 것이 남는다 */
export interface 맵상태 {
  최소i: number; 최소j: number; 너비: number; 높이: number;
  칸: Uint8Array;
  /** 칸 번호 → 닿지 못한 횟수 */
  실패: Record<number, number>;
  /** 끼이거나 떨어지거나 맵 밖으로 나간 칸. 다른 길이 있으면 다시 지나지 않는다 */
  위험: number[];
  /** 바깥으로 밀어 본 가장자리(칸 번호 × 4 + 방향 순번) */
  민곳: number[];
  /** 가장자리(민곳과 같은 번호) → 가다가 막힌 횟수. 부르기를 넘어 이어 센다. 부를 때마다 다시 세면 같은 곳에서 시간을 다 쓴다 */
  막힌가장자리: Record<number, number>;
  이상들: 이상한자리[];
}

/** 이 횟수만큼 걸어도 닿지 못하면 닿지 못한 칸이다 */
export const 실패한도 = 3;
/** 곧은 구간 하나의 가장 긴 길이. 길면 시간 한도에서 멈출 틈이 없다 */
const 구간상한 = 30;
/** 가장자리를 밀어 보는 간격(칸). 이만큼 이웃한 가장자리는 한 번에 본다 */
const 밀기간격 = 2;

/** 순번이 `민곳` 에 들어간다. 바꾸면 남긴 상태를 잘못 읽는다 */
export const 네방향 = [['오른쪽', 1, 0], ['왼쪽', -1, 0], ['위', 0, 1], ['아래', 0, -1]] as const;
export type 방향 = (typeof 네방향)[number][0];
const 여덟 = [...네방향.map(([, a, b]) => [a, b] as const), [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;

/** 훑기가 답한 칸으로 상태를 만든다. `이전` 은 앞선 점검이 그 칸에 남긴 숫자다. 걸은 칸과 닿지 못한 칸을 이어받는다 */
export function 맵상태만들기(열림: readonly (readonly [number, number])[], 막힘들: readonly (readonly [number, number])[], 이전: (i: number, j: number) => number = () => 0): 맵상태 {
  const 끝 = { 최소i: Infinity, 최소j: Infinity, 최대i: -Infinity, 최대j: -Infinity };
  for (const 들 of [열림, 막힘들]) {
    for (const [i, j] of 들) [끝.최소i, 끝.최소j, 끝.최대i, 끝.최대j] = [Math.min(끝.최소i, i), Math.min(끝.최소j, j), Math.max(끝.최대i, i), Math.max(끝.최대j, j)];
  }
  const { 최소i, 최소j } = 끝;
  const [너비, 높이] = 열림.length === 0 ? [0, 0] : [끝.최대i - 최소i + 1, 끝.최대j - 최소j + 1];
  const 칸 = new Uint8Array(너비 * 높이);
  if (칸.length > 0) {
    for (const [i, j] of 막힘들) 칸[(j - 최소j) * 너비 + i - 최소i] = 맵칸.못감;
    for (const [i, j] of 열림) {
      const 앞 = 이전(i, j);
      칸[(j - 최소j) * 너비 + i - 최소i] = 앞 === 맵칸.걸음 || 앞 === 맵칸.못닿음 ? 앞 : 맵칸.남음;
    }
  }
  return { 최소i, 최소j, 너비, 높이, 칸, 실패: {}, 위험: [], 민곳: [], 막힌가장자리: {}, 이상들: [] };
}

export const 갈수있나 = (v: number | undefined): boolean => v === 맵칸.걸음 || v === 맵칸.남음 || v === 맵칸.못닿음;
export const 가운데 = (s: 맵상태, k: number): 점 => [(s.최소i + (k % s.너비) + 0.5) * 칸크기, (s.최소j + Math.floor(k / s.너비) + 0.5) * 칸크기];
/** 그 자리의 칸 번호. 격자 밖이면 -1 */
export function 칸찾기(s: 맵상태, p: 점): number {
  const [a, b] = [Math.floor(p[0] / 칸크기) - s.최소i, Math.floor(p[1] / 칸크기) - s.최소j];
  return a >= 0 && b >= 0 && a < s.너비 && b < s.높이 ? b * s.너비 + a : -1;
}
/** (a, b) 만큼 옮긴 칸. 격자 밖이면 -1 */
const 옆칸 = (s: 맵상태, k: number, a: number, b: number): number => {
  const [x, y] = [(k % s.너비) + a, Math.floor(k / s.너비) + b];
  return x >= 0 && y >= 0 && x < s.너비 && y < s.높이 ? y * s.너비 + x : -1;
};

/** 갈 수 있는 칸 가운데 그 자리에서 가장 가까운 것과 거리(칸 테두리까지). `한도` 안에 없으면 null */
export function 가까운칸(s: 맵상태, p: 점, 한도: number): { 칸: number; 거리: number } | null {
  const 반 = Math.ceil(한도 / 칸크기);
  const [ci, cj] = [Math.floor(p[0] / 칸크기) - s.최소i, Math.floor(p[1] / 칸크기) - s.최소j];
  let 답: { 칸: number; 거리: number } | null = null;
  for (let b = Math.max(0, cj - 반); b <= Math.min(s.높이 - 1, cj + 반); b += 1) {
    for (let a = Math.max(0, ci - 반); a <= Math.min(s.너비 - 1, ci + 반); a += 1) {
      if (!갈수있나(s.칸[b * s.너비 + a])) continue;
      const [x, z] = [(s.최소i + a) * 칸크기, (s.최소j + b) * 칸크기];
      const 거리 = Math.hypot(Math.max(x - p[0], 0, p[0] - x - 칸크기), Math.max(z - p[1], 0, p[1] - z - 칸크기));
      if (거리 <= 한도 && (답 === null || 거리 < 답.거리)) 답 = { 칸: b * s.너비 + a, 거리 };
    }
  }
  return 답;
}

/**
 * 시작 칸에서 번져 가장 가까운 목적지까지의 칸 길(시작 칸부터). 거리가 같은 목적지가 여럿이면 점수가 높은 것이다. 대각선은 양옆 두 칸을 다 지날 수 있을 때만 간다.
 * ponytail: 한 칸 거리를 모두 1 로 세는 번지기다. 대각선이 조금 길게 나오지만 다음 칸이 거의 늘 바로 옆이라 충분하다
 */
function 번지기(s: 맵상태, 시작: number, 지날까: (k: number) => boolean, 목적지: (k: number) => boolean, 점수: (k: number) => number): number[] | null {
  const 앞 = new Int32Array(s.칸.length).fill(-1);
  앞[시작] = 시작;
  for (let 줄 = [시작]; 줄.length > 0; ) {
    const 후보 = 줄.filter(목적지);
    if (후보.length > 0) {
      const 값 = 후보.map(점수);
      const 길: number[] = [후보[값.indexOf(Math.max(...값))]!];
      while (길.at(-1) !== 시작) 길.push(앞[길.at(-1)!]!);
      return 길.reverse();
    }
    const 다음: number[] = [];
    for (const k of 줄) {
      for (const [a, b] of 여덟) {
        const n = 옆칸(s, k, a, b);
        if (n < 0 || 앞[n] !== -1 || !지날까(n)) continue;
        if (a !== 0 && b !== 0 && !(지날까(옆칸(s, k, a, 0)) && 지날까(옆칸(s, k, 0, b)))) continue;
        앞[n] = k;
        다음.push(n);
      }
    }
    줄 = 다음;
  }
  return null;
}

/** 다음에 걸을 것. 점들은 차례로 걸어갈 자리, 칸들은 지나갈 칸이다. 묶음은 이 걸음이 실패하면 같이 실패로 세는 칸이다 */
export interface 걸음 { 점들: 점[]; 칸들: number[]; 묶음: number[] | null }

const 남았나 = (s: 맵상태) => (k: number): boolean => s.칸[k] === 맵칸.남음;

/** 걷지 않은 칸이 곧게 이어진 가장 긴 구간(그 칸부터). 실패한 적이 있는 칸은 그 칸만 따로 간다 */
function 곧은구간(s: 맵상태, k: number): number[] {
  let 긴: number[] = [k];
  if (s.실패[k] !== undefined) return 긴;
  for (const [, a, b] of 네방향) {
    const 들 = [k];
    for (let n = 옆칸(s, k, a, b); 들.length < 구간상한 && n >= 0 && 남았나(s)(n) && s.실패[n] === undefined; n = 옆칸(s, n, a, b)) 들.push(n);
    if (들.length > 긴.length) 긴 = 들;
  }
  return 긴;
}

/**
 * 칸 길을 걸어갈 자리로. 꺾이는 칸마다 들른다. 시뮬의 길처럼 곧게 펴지 않는다. 이동 키는 여덟 방향뿐이라 비스듬한 직선을 그대로 따라가지 못하고 벽에 걸린다
 * (Cats Go! 들쑥날쑥 해변 2 격자로 계산했을 때 멀쩡한 칸 13곳이 닿지 못한 칸으로 나왔다)
 */
function 자리들(s: 맵상태, 칸들: readonly number[]): 점[] {
  const 점들 = 꺾임점(칸들.map((k) => ({ i: s.최소i + (k % s.너비), j: s.최소j + Math.floor(k / s.너비) })));
  return 점들.length > 1 ? 점들.slice(1) : 점들;
}

/**
 * 다음에 걸을 구간. 걷지 않은 칸이 없으면 null. 덜 실패한 칸부터, 가까운 칸부터다.
 * 위험한 칸과 닿지 못한 칸은 피한다. 피해서는 갈 수 없으면 그대로 지나가 보고, 그때 실패하면 이어진 칸을 한 묶음으로 센다. 칸마다 세 번씩 세면 막힌 방 하나에 몇 시간을 쓴다
 */
export function 다음걸음(s: 맵상태, 지금: number): 걸음 | null {
  if (!s.칸.includes(맵칸.남음)) return null;
  const 위험 = new Set(s.위험);
  const 조심 = (k: number): boolean => k === 지금 || ((s.칸[k] === 맵칸.걸음 || s.칸[k] === 맵칸.남음) && !위험.has(k));
  // 벽이나 걸은 칸에 붙은 칸부터 가야 나중에 외딴 칸이 남지 않는다
  const 점수 = (k: number): number => 곧은구간(s, k).length - 100 * 네방향.filter(([, a, b]) => s.칸[옆칸(s, k, a, b)] === 맵칸.남음).length;
  const 짓기 = (길: number[], 묶음: number[] | null): 걸음 => {
    const 칸들 = [...길, ...(묶음 === null ? 곧은구간(s, 길.at(-1)!).slice(1) : [])];
    return { 점들: 자리들(s, 칸들), 칸들, 묶음 };
  };
  for (let n = 0; n < 실패한도; n += 1) {
    const 길 = 번지기(s, 지금, 조심, (k) => 남았나(s)(k) && (s.실패[k] ?? 0) <= n, 점수);
    if (길 !== null) return 짓기(길, null);
  }
  const 다 = (k: number): boolean => 갈수있나(s.칸[k]);
  const 길 = 번지기(s, 지금, 다, 남았나(s), 점수);
  if (길 === null) return null;
  return 짓기(길, 이어진칸(s, 길.at(-1)!, 남았나(s)));
}

/** 그 칸에서 여덟 방향으로 이어진 칸들 */
export function 이어진칸(s: 맵상태, 시작: number, 맞나: (k: number) => boolean): number[] {
  const 본 = new Set([시작]);
  for (const k of 본) for (const [a, b] of 여덟) { const n = 옆칸(s, k, a, b); if (n >= 0 && 맞나(n)) 본.add(n); }
  return [...본];
}

/** 맵 바깥에 닿은 가장자리 가운데 밀어 볼 곳(칸 번호 × 4 + 방향 순번). 맵 안쪽 장애물은 밀지 않는다 */
export function 밀곳들(s: 맵상태): number[] {
  if (s.칸.length === 0) return [];
  const 바깥 = new Set<number>();
  for (let k = 0; k < s.칸.length; k += 1) {
    const [a, b] = [k % s.너비, Math.floor(k / s.너비)];
    if ((a === 0 || b === 0 || a === s.너비 - 1 || b === s.높이 - 1) && !갈수있나(s.칸[k])) 바깥.add(k);
  }
  for (const k of 바깥) for (const [, a, b] of 네방향) { const n = 옆칸(s, k, a, b); if (n >= 0 && !갈수있나(s.칸[n])) 바깥.add(n); }
  const 답: number[] = [];
  const 위험 = new Set(s.위험);
  s.칸.forEach((v, k) => {
    // 끼이거나 떨어진 칸으로는 밀러 가지 않는다. 가면 또 끼인다
    if (v !== 맵칸.걸음 || 위험.has(k)) return;
    네방향.forEach(([, a, b], d) => {
      const n = 옆칸(s, k, a, b);
      // 가장자리를 따라 몇 칸마다 한 번이다. 모서리와 짧은 턱은 이어진 가장자리의 첫 칸이라 늘 든다
      const 가장자리 = (x: number): boolean => x >= 0 && s.칸[x] === 맵칸.걸음 && ((m) => m < 0 || 바깥.has(m))(옆칸(s, x, a, b));
      if (!(n < 0 || 바깥.has(n))) return;
      let 앞 = 0;
      for (let x = 옆칸(s, k, -Math.abs(b), -Math.abs(a)); 가장자리(x); x = 옆칸(s, x, -Math.abs(b), -Math.abs(a))) 앞 += 1;
      if (앞 % 밀기간격 === 0) 답.push(k * 4 + d);
    });
  });
  return 답;
}

/** 남은 밀 곳 가운데 가장 가까운 것까지의 길. 위험한 칸은 피하고, 피해서는 갈 수 없으면 지나간다. 그래도 갈 길이 없으면 null */
export function 밀러가기(s: 맵상태, 지금: number, 남은: ReadonlySet<number>): 걸음 | null {
  const 위험 = new Set(s.위험);
  const 가까운 = (지날까: (k: number) => boolean): number[] | null => 번지기(s, 지금, (k) => k === 지금 || (s.칸[k] === 맵칸.걸음 && 지날까(k)), (k) => [0, 1, 2, 3].some((d) => 남은.has(k * 4 + d)), () => 0);
  const 길 = 가까운((k) => !위험.has(k)) ?? 가까운(() => true);
  return 길 === null ? null : { 점들: 자리들(s, 길), 칸들: 길, 묶음: null };
}

/** 이웃한 같은 종류의 이상한 자리를 하나로 묶고 칸이 많은 것부터 상한까지 준다. 자리는 묶음 가운데에 가장 가까운 것이다 */
export function 이상묶기(s: 맵상태, 상한 = 10): { 들: (이상한자리 & { 칸수: number })[]; 빠진: number } {
  const 묶음들: 이상한자리[][] = [];
  for (const 종류 of new Set(s.이상들.map((x) => x.종류))) {
    const 들어온 = s.이상들.filter((x) => x.종류 === 종류);
    // 격자 밖의 것은 칸 번호가 없어 하나씩 둔다
    묶음들.push(...들어온.filter((x) => x.칸 < 0).map((x) => [x]));
    const 칸별 = new Map(들어온.filter((x) => x.칸 >= 0).map((x) => [x.칸, x]));
    for (const k of [...칸별.keys()]) {
      if (!칸별.has(k)) continue;
      const 들 = 이어진칸(s, k, (n) => 칸별.has(n));
      묶음들.push(들.map((n) => 칸별.get(n)!));
      for (const n of 들) 칸별.delete(n);
    }
  }
  const 답 = 묶음들.map((들) => {
    const 중 = [0, 1].map((a) => 들.reduce((합, x) => 합 + x.자리[a as 0 | 1], 0) / 들.length) as [number, number];
    const 멀기 = (x: 이상한자리): number => Math.hypot(x.자리[0] - 중[0], x.자리[1] - 중[1]);
    return { ...들.reduce((a, b) => (멀기(b) < 멀기(a) ? b : a)), 칸수: 들.length };
  }).sort((a, b) => b.칸수 - a.칸수);
  return { 들: 답.slice(0, 상한), 빠진: Math.max(0, 답.length - 상한) };
}

export const 맵칸셈 = (칸: Iterable<number>): { 갈수있는: number; 걸음: number; 남음: number; 못닿음: number } => {
  const 셈 = [0, 0, 0, 0, 0];
  for (const v of 칸) 셈[v]! += 1;
  return { 갈수있는: 셈[1]! + 셈[3]! + 셈[4]!, 걸음: 셈[1]!, 남음: 셈[3]!, 못닿음: 셈[4]! };
};
