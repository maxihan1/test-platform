// fun QA 시뮬 화면의 계산. 클리어 매트릭스 칸 · 핵심 숫자 · 난이도 역전 · 팀 순서 · 최적 배치 좌표 (결정 47)

import type { 리포트스테이지 } from '../authoring/funQa.js';
import type { 시뮬맵, 시뮬상세, 시뮬점, 시뮬칸, 시뮬팀 } from '../authoring/funQaSim.js';

export interface 맵줄 {
  key: string;
  name: string;
  level: string | null;
}

export const 칸키 = (맵: string, 인원: number): string => `${맵}@${인원}P`;

/** stages 줄을 맵 · 인원으로 나눈다. 맵은 처음 나온 순서를 지킨다. key 형태가 다른 줄은 건너뛴다 */
export function 맵과인원(stages: readonly 리포트스테이지[]): { 맵들: 맵줄[]; 인원들: number[] } {
  const 맵들: 맵줄[] = [];
  const 인원 = new Set<number>();
  for (const s of stages) {
    const m = /^(.*)@(\d+)P$/.exec(s.key);
    if (m === null) continue;
    인원.add(Number(m[2]));
    if (!맵들.some((x) => x.key === m[1])) 맵들.push({ key: m[1] as string, name: s.name.replace(/\s*\d+P$/, ''), level: s.level ?? null });
  }
  return { 맵들, 인원들: [...인원].sort((a, b) => a - b) };
}

const 순위 = { clear: 0, skip: 1, fail: 2 } as const;
const 전력순 = (p: number | null): number => p ?? Infinity;

/** 클리어한 팀이 앞, 그다음 팀 비교 점수 · 넘긴 웨이브가 큰 순, 같으면 요구 전력이 작은 순 */
export const 팀순서 = (a: 시뮬팀, b: 시뮬팀): number =>
  순위[a.result] - 순위[b.result] || b.rate - a.rate || b.reached - a.reached || (전력순(a.power) < 전력순(b.power) ? -1 : 전력순(a.power) > 전력순(b.power) ? 1 : 0);

export type 매트릭스칸 =
  | { 종류: 'none' }
  | { 종류: 'skip' }
  | { 종류: 'clear'; rate: number; team: string; 예상: boolean }
  | { 종류: 'fail'; reached: number; waves: number; team: string };

export const 칸찾기 = (sim: 시뮬상세, 키: string): 시뮬칸 | undefined => sim.cells.find((c) => c.stage === 키);

/** stage 가 없으면 none, 칸(cell)이 없으면 더 작은 인원이 클리어해 건너뛴 skip. 클리어 여부는 stage.cleared 가 정한다 */
export function 매트릭스칸계산(stages: readonly 리포트스테이지[], sim: 시뮬상세, 키: string): 매트릭스칸 {
  const s = stages.find((x) => x.key === 키);
  if (s === undefined) return { 종류: 'none' };
  const 칸 = 칸찾기(sim, 키);
  if (칸 === undefined) return { 종류: 'skip' };
  // 실패 칸에 건너뛴(클리어 추정) 팀 이름을 붙이지 않는다. 팀 구성 티어와 말이 어긋난다
  const 팀 = [...칸.teams].filter((x) => s.cleared > 0 || x.result !== 'skip').sort(팀순서)[0];
  const 이름 = 팀?.team.join(' · ') ?? '';
  // 몬테카를로 칸은 흔든 팀 비교 점수가 아니라 도우미 실력으로 실행한 예상 클리어율을 쓴다(결정 48 · 작성-통로-에이전트 §7 계약 블록).
  // mc 가 없는 칸(도우미 실력을 재지 못한 측정 · 결정 48 전 리포트)은 최선 팀의 팀 비교 점수를 그 이름 그대로 보인다
  const 율 = 칸.mc === undefined ? (팀?.rate ?? 0) : Math.round((칸.mc.wins / 칸.mc.runs) * 100);
  return s.cleared > 0 ? { 종류: 'clear', rate: 율, team: 이름, 예상: 칸.mc !== undefined } : { 종류: 'fail', reached: 칸.reached, waves: 칸.waves, team: 이름 };
}

const 클리어함 = (s: 리포트스테이지, sim: 시뮬상세): boolean => s.cleared > 0 || 칸찾기(sim, s.key) === undefined;
const 맵의칸 = (stages: readonly 리포트스테이지[], 맵: string): 리포트스테이지[] => stages.filter((s) => s.key.startsWith(`${맵}@`));
/** 맵이 가장 적게 요구하는 전력. 숫자가 없는 맵(모두 128× 초과)은 Infinity, 시뮬한 칸이 없으면 null */
function 맵전력(stages: readonly 리포트스테이지[], 맵: string): number | null {
  const 값 = 맵의칸(stages, 맵)
    .filter((s) => s.power !== undefined)
    .map((s) => s.power ?? Infinity);
  return 값.length === 0 ? null : Math.min(...값);
}

export interface 핵심숫자 {
  /** 1P 칸이 없는 리포트(1P 를 선택하지 않음)는 null */
  혼자: number | null;
  안에: number;
  실패: number;
  /** 실패한 맵 중 가장 작은 요구 전력. 숫자가 없으면 null */
  최소전력: number | null;
}

export function 핵심숫자계산(stages: readonly 리포트스테이지[], sim: 시뮬상세): 핵심숫자 {
  const { 맵들 } = 맵과인원(stages);
  const 이김 = 맵들.filter((m) => 맵의칸(stages, m.key).some((s) => 클리어함(s, sim)));
  const 혼자 = 맵들.filter((m) => stages.some((s) => s.key === 칸키(m.key, 1) && s.cleared > 0));
  const 진전력 = 맵들
    .filter((m) => !이김.includes(m))
    .map((m) => 맵전력(stages, m.key))
    .filter((p): p is number => p !== null && Number.isFinite(p));
  return { 혼자: stages.some((s) => s.key.endsWith('@1P')) ? 혼자.length : null, 안에: 이김.length, 실패: 맵들.length - 이김.length, 최소전력: 진전력.length === 0 ? null : Math.min(...진전력) };
}

const 난이도순: Record<string, number> = { 쉬움: 0, 보통: 1, 어려움: 2, 지옥: 3 };
const 역전배수 = 1.2;

export interface 역전줄 {
  이름: string;
  난이도: string;
  전력: number;
}
export interface 역전쌍 {
  쉬운: 역전줄;
  어려운: 역전줄;
}

/** 기획 난이도가 더 쉬운데 요구 전력이 1.2배를 넘게 더 높은 맵 쌍. 전력이 Infinity(128× 초과)면 숫자 맵보다 높다 */
export function 역전쌍계산(stages: readonly 리포트스테이지[]): 역전쌍[] {
  const { 맵들 } = 맵과인원(stages);
  const 줄: 역전줄[] = 맵들.flatMap((m) => {
    const 전력 = 맵전력(stages, m.key);
    return m.level !== null && m.level in 난이도순 && 전력 !== null ? [{ 이름: m.name, 난이도: m.level, 전력 }] : [];
  });
  return 줄.flatMap((a) => 줄.filter((b) => (난이도순[b.난이도] ?? 0) > (난이도순[a.난이도] ?? 0) && a.전력 > b.전력 * 역전배수).map((b) => ({ 쉬운: a, 어려운: b })));
}

export interface 배치틀 {
  길: string[];
  거점: { x: number; y: number } | null;
  점: { x: number; y: number; r: number; cat: number; kind: string; level: number }[];
}

/** 모델 좌표 [x, z] 를 폭 × 높이 그림 안에 맞춘다. z 는 위가 큰 값이라 뒤집는다 */
export function 배치계산(맵: 시뮬맵 | undefined, 칸: 시뮬칸 | undefined, 폭: number, 높이: number, 여백: number): 배치틀 {
  const 점들: 시뮬점[] = [...(맵?.paths.flatMap((p) => p.points) ?? []), ...(맵?.base ? [맵.base] : []), ...(칸?.plants.map((p) => p.at) ?? [])];
  if (점들.length === 0) return { 길: [], 거점: null, 점: [] };
  const xs = 점들.map((p) => p[0]);
  const zs = 점들.map((p) => p[1]);
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const k = Math.min((폭 - 2 * 여백) / (x1 - x0 || 1), (높이 - 2 * 여백) / (z1 - z0 || 1));
  const X = (v: number): number => (폭 - k * (x1 - x0)) / 2 + (v - x0) * k;
  const Y = (v: number): number => 높이 - ((높이 - k * (z1 - z0)) / 2 + (v - z0) * k);
  return {
    길: (맵?.paths ?? []).map((p) => p.points.map((q, i) => `${i === 0 ? 'M' : 'L'}${X(q[0]).toFixed(1)} ${Y(q[1]).toFixed(1)}`).join(' ')),
    거점: 맵?.base ? { x: X(맵.base[0]), y: Y(맵.base[1]) } : null,
    점: (칸?.plants ?? []).map((p) => ({ x: X(p.at[0]), y: Y(p.at[1]), r: 3 + p.level * 1.6, cat: p.cat, kind: p.kind, level: p.level })),
  };
}
