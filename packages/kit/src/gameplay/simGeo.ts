// 시뮬레이션 엔진의 길 계산 — 두 점 거리 · 길이 원 안을 지나는 길이 · 누적 길이 · 길 위 자리 (sim.ts 가 300줄을 넘어 떼어 냈다)
import type { 점 } from './simInput.js';

export interface 원 { 중심: 점; 반지름: number }
export const 거리 = (a: 점, b: 점): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

/**
 * 움직이는 적을 만날 자리 — 그 자리까지 걷는 시간과 그때 적 자리를 서로 맞춰 간다. 0.5 안으로 모이면 멈춘다(다가오는 적은 두 번으로는 왔다 갔다 한다).
 * 지금 자리로 가면 도착했을 때 적이 사거리 밖이라 헛손질한다(12-08 CAT 헛손질 10연속 · 결정 47)
 */
export function 만날자리(지금: 점, 앞자리: (초: number) => 점 | null, 걸리는초: (p: 점) => number): 점 {
  let p = 지금;
  for (let i = 0; i < 8; i += 1) {
    const q = 앞자리(걸리는초(p)) ?? p;
    if (거리(q, p) < 0.5) return q;
    p = q;
  }
  return p;
}

/** 길(꺾은선)이 원 안을 지나는 길이 — 선분마다 원과 만나는 구간만 센다 */
export function 원안길이(길: readonly 점[], 원: 원): number {
  let 합 = 0;
  for (let i = 0; i + 1 < 길.length; i += 1) {
    const [ax, ay] = 길[i]!;
    const [bx, by] = 길[i + 1]!;
    const [dx, dy, fx, fy] = [bx - ax, by - ay, ax - 원.중심[0], ay - 원.중심[1]];
    const a = dx * dx + dy * dy;
    if (a === 0) continue;
    const b = 2 * (fx * dx + fy * dy);
    const 판별 = b * b - 4 * a * (fx * fx + fy * fy - 원.반지름 ** 2);
    if (판별 <= 0) continue;
    const 근 = Math.sqrt(판별);
    const t1 = Math.max(0, (-b - 근) / (2 * a));
    const t2 = Math.min(1, (-b + 근) / (2 * a));
    if (t2 > t1) 합 += (t2 - t1) * Math.sqrt(a);
  }
  return 합;
}

/**
 * 길이 원 안을 지나면서 덮개 원 가운데 하나에도 드는 길이 — 길을 간격마다 찍어 센다. 놓기 자리 점수에서 같은 종류 설치물이 이미 커버한 길을 뺀다.
 * 빼지 않으면 두 길 맵에서 한쪽 길 같은 구간 옆에만 계속 심어 다른 길이 빈다(12-11 CAT 1스테이지 · 식물 위주 작전이 늘 1웨이브 패배)
 */
export function 겹친길이(길: readonly 점[], 원: 원, 덮개: readonly 원[], 간격 = 0.25): number {
  // 후보 원과 만나는 덮개만 · 선분은 후보 원 안 구간만 찍는다(놓기마다 자리후보 수만큼 불려 길 전체를 찍으면 느리다)
  const 닿는 = 덮개.filter((d) => 거리(d.중심, 원.중심) < d.반지름 + 원.반지름);
  if (닿는.length === 0) return 0;
  let 합 = 0;
  for (let i = 0; i + 1 < 길.length; i += 1) {
    const [a, b] = [길[i]!, 길[i + 1]!];
    const [dx, dy, fx, fy] = [b[0] - a[0], b[1] - a[1], a[0] - 원.중심[0], a[1] - 원.중심[1]];
    const aa = dx * dx + dy * dy;
    if (aa === 0) continue;
    const bb = 2 * (fx * dx + fy * dy);
    const 판별 = bb * bb - 4 * aa * (fx * fx + fy * fy - 원.반지름 ** 2);
    if (판별 <= 0) continue;
    const 근 = Math.sqrt(판별);
    const [t1, t2] = [Math.max(0, (-bb - 근) / (2 * aa)), Math.min(1, (-bb + 근) / (2 * aa))];
    if (t2 <= t1) continue;
    const 길이 = (t2 - t1) * Math.sqrt(aa);
    const n = Math.ceil(길이 / 간격);
    for (let k = 0; k < n; k += 1) {
      const t = t1 + ((t2 - t1) * (k + 0.5)) / n;
      const q: 점 = [a[0] + dx * t, a[1] + dy * t];
      if (닿는.some((d) => 거리(q, d.중심) <= d.반지름)) 합 += 길이 / n;
    }
  }
  return 합;
}

export const 누적길이 = (길: readonly 점[]): number[] => 길.reduce<number[]>((a, p, i) => [...a, i === 0 ? 0 : a[i - 1]! + 거리(길[i - 1]!, p)], []);

/** 길 위에서 진행만큼 간 자리 */
export function 길위자리(길: readonly 점[], 누적: readonly number[], 진행: number): 점 {
  let i = 1;
  while (i < 누적.length - 1 && 누적[i]! < 진행) i += 1;
  const [a, b] = [길[i - 1]!, 길[i]!];
  const 구간 = 누적[i]! - 누적[i - 1]!;
  const t = 구간 === 0 ? 0 : Math.min(1, (진행 - 누적[i - 1]!) / 구간);
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

/**
 * 공격 · 아이템이 칠 적 — 길 끝에 가장 가까운 것(남은 길이 짧은 것)부터, 사거리 0.9 만큼 떨어진 칠 자리에 걸어서 갈 수 있는 첫 적. 사거리 안이면 그 자리에서 친다.
 * 시뮬과 순서대로 하기가 같이 쓴다 — 2026-11-28 16108 첫 맵은 게임만 지킬것에 가장 가까운 적을 갈 수 있는지 안 보고 골라 물 건너 한 점을 40~50초 쳤다
 */
export function 칠적<T extends { 자리: 점; 남은: number }>(적: readonly T[], 캐자리: 점, 사거리: number, 갈수: (p: 점) => boolean): { 적: T; 설자리: 점 } | null {
  for (const e of [...적].sort((a, b) => a.남은 - b.남은)) {
    // 사거리 안이면 선 자리에서 친다. 아니면 캐릭터 쪽 칠 자리 — 못 서는 칸이면 적 둘레로 돌려 본다(2026-11-29 16119 — 지킬것에 붙은 적의 칠 자리가 세계수 막힌 범위에 떨어진다)
    if (거리(캐자리, e.자리) <= 사거리) return { 적: e, 설자리: 캐자리 };
    const 설자리 = 둘레점(e.자리, 캐자리, [사거리 * 0.9], 갈수);
    if (설자리 !== null) return { 적: e, 설자리 };
  }
  return null;
}

/** 둘레에서 서는 자리 — 거리마다 캐릭터 쪽에서 좌우로 30도씩(90도까지) 돌려 갈수 가 참인 첫 점. 없으면 null */
function 둘레점(중심: 점, 캐자리: 점, 거리들: readonly number[], 갈수: (p: 점) => boolean): 점 | null {
  const 각 = Math.atan2(캐자리[1] - 중심[1], 캐자리[0] - 중심[0]);
  for (const r of 거리들) {
    for (const 돌림 of [0, 30, -30, 60, -60, 90, -90]) {
      const a = 각 + (돌림 * Math.PI) / 180;
      const p: 점 = [중심[0] + r * Math.cos(a), 중심[1] + r * Math.sin(a)];
      if (갈수(p)) return p;
    }
  }
  return null;
}

/** 지킬것을 지키러 설 때 지킬것에서 떨어지는 거리 — 한가운데는 못 선다(16108 세계수 줄기 둘레 0.6 안에 못 서 이동이 두 번 못 닿았다) */
export const 지킬것서는거리 = 1.5;
/** 그 자리가 걸어서 못 가는 곳이면 이만큼까지 0.5 씩 멀리 선다(첫 값) */
export const 지킬것서는거리최대 = 3;
/**
 * 지킬것을 지키러 설 자리 — 지킬것에서 캐릭터 쪽으로 지킬것서는거리. 이미 그 안이면 null(지키고 있다).
 * 그 점에 걸어서 못 가면 0.5 씩 멀리(지킬것서는거리최대까지), 거리마다 캐릭터 쪽에서 좌우로 30도씩(90도까지) 돌려 갈 수 있는 첫 점. 다 못 가면 null
 * (2026-11-29 16119 첫 맵 — 세계수 막힌 범위가 1.5 보다 넓어 막힌 점 (18.5,40) 으로 가다 못 닿았다)
 */
export function 지킬자리(지킬것: 점, 캐자리: 점, 갈수: (p: 점) => boolean = () => true): 점 | null {
  const d = 거리(지킬것, 캐자리);
  if (d <= 지킬것서는거리 + 0.5) return null;
  const 거리들 = Array.from({ length: Math.floor((지킬것서는거리최대 - 지킬것서는거리) / 0.5) + 1 }, (_, k) => 지킬것서는거리 + k * 0.5);
  return 둘레점(지킬것, 캐자리, 거리들, 갈수);
}

/** 걷는 중 — 출발초부터 도착초까지 점들을 따라 같은 빠르기로 간다 */
export interface 걷는중 { 점들: readonly 점[]; 누적: readonly number[]; 출발초: number; 도착초: number }
/** a 에서 b 로 걷기 시작 — 걷기에 거쳐 갈 점(길)이 있으면 그 점들을, 없으면 곧게. 걷는 동안 캐릭터 자리가 이 길을 따라 가 바닥 재화를 지나가며 줍는다 */
export function 걷기시작(걷기: { 길?: (a: 점, b: 점) => readonly 점[] | null } | undefined, a: 점, b: 점, 출발초: number, 도착초: number): 걷는중 {
  const 점들 = [a, ...(걷기?.길?.(a, b) ?? []), b];
  return { 점들, 누적: 누적길이(점들), 출발초, 도착초 };
}
export const 걷는자리 = (w: 걷는중, 지금: number): 점 =>
  길위자리(w.점들, w.누적, w.누적.at(-1)! * Math.min(1, Math.max(0, (지금 - w.출발초) / Math.max(1e-6, w.도착초 - w.출발초))));
