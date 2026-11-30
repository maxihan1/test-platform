// 게임 맵 격자 위 길 내기 — 학습의 길찾기 명령 · 시뮬(scripts/authoring-game-path.ts)과 케이스의 걷기(@platform/kit/parts 격자길)가 같이 쓴다 (도메인/게임 §3.10 「맵 파악」 맵 격자 길찾기)
// 격자를 짓는 일(지도 · 판 기록 · 맵 훑기 읽기)은 작성 자료 폴더를 읽어 스크립트에 남고, 지은 격자 위에서 길을 내는 일만 여기 있다(2026-11-30 AIM-F2-01)
import { 걸음됨, 길찾기, 막힘, 모름, 안인가, 칸번호 } from './gridAstar.js';
import type { 점 } from './simInput.js';

export { 걸음됨, 길찾기, 막힘, 모름, 안인가, 칸번호 };

/** 격자 한 칸의 한 변(게임 좌표 단위) — 곳마다 같다 */
export const 칸크기 = 1;

export interface 격자 { 최소i: number; 최소j: number; 너비: number; 높이: number; 칸: Uint8Array; 건너뜀: number; 맨쌍: number }

export const 칸수 = (g: 격자): { 전체: number; 걸음됨: number; 막힘: number; 모름: number } => {
  const 센 = [0, 0, 0];
  for (const v of g.칸) 센[v]! += 1;
  return { 전체: g.칸.length, 걸음됨: 센[걸음됨]!, 막힘: 센[막힘]!, 모름: 센[모름]! };
};

const 가운데 = (i: number, j: number): 점 => [(i + 0.5) * 칸크기, (j + 0.5) * 칸크기];

/** 맨 배열 두 점을 점으로 읽은 수 — 사각형이었으면 { 사각형 } 으로 고쳐 적으라고 알린다 */
export const 맨쌍글 = (g: 격자): string[] => (g.맨쌍 > 0 ? [`맨 배열 [[x,z],[x,z]] ${g.맨쌍}개를 점 둘로 읽음(사각형이면 { 사각형: [[x1,z1],[x2,z2]] } 으로 고쳐 적는다)`] : []);

/** 점이 든 칸 — 막힘이거나 범위 밖이면 가장 가까운 열린 칸. 옮겼으면 옮겼다고 같이 돌려준다. 열린 칸이 하나도 없으면 null */
export function 열린칸(g: 격자, p: 점): { i: number; j: number; 옮김: boolean } | null {
  const i = Math.floor(p[0] / 칸크기);
  const j = Math.floor(p[1] / 칸크기);
  if (안인가(g, i, j) && g.칸[칸번호(g, i, j)] !== 막힘) return { i, j, 옮김: false };
  let 가장: { i: number; j: number; d: number } | null = null;
  for (let b = 0; b < g.높이; b += 1) {
    for (let a = 0; a < g.너비; a += 1) {
      if (g.칸[b * g.너비 + a] === 막힘) continue;
      const d = (g.최소i + a - i) ** 2 + (g.최소j + b - j) ** 2;
      if (가장 === null || d < 가장.d) 가장 = { i: g.최소i + a, j: g.최소j + b, d };
    }
  }
  return 가장 === null ? null : { i: 가장.i, j: 가장.j, 옮김: true };
}

/** 칸 길을 가운데 좌표로 바꾸고 곧은 구간은 꺾이는 점만 남긴다 */
export function 꺾임점(길: ReadonlyArray<{ i: number; j: number }>): 점[] {
  const 점들 = 길.map((c) => 가운데(c.i, c.j));
  return 점들.filter((p, k) => {
    if (k === 0 || k === 점들.length - 1) return true;
    const a = 점들[k - 1]!;
    const b = 점들[k + 1]!;
    return (p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]) !== 0;
  });
}

/** 거쳐 갈 점 줄이기 — 앞 점에서 막힘 칸 · 격자 밖을 안 지나고 곧게 닿는 가장 먼 점으로 건너뛴다(8방향 격자 길은 비스듬히 가면 칸마다 꺾인다 · 판의 손이 칸마다 멈췄다) */
export function 곧게펴기(g: 격자, 점들: readonly 점[]): 점[] {
  const 트임 = (a: 점, b: 점): boolean => {
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (칸크기 / 4));
    for (let k = 1; k < n; k += 1) {
      const [i, j] = [Math.floor((a[0] + ((b[0] - a[0]) * k) / n) / 칸크기), Math.floor((a[1] + ((b[1] - a[1]) * k) / n) / 칸크기)];
      if (!안인가(g, i, j) || g.칸[칸번호(g, i, j)] === 막힘) return false;
    }
    return true;
  };
  const 남긴: 점[] = 점들.length === 0 ? [] : [점들[0]!];
  for (let k = 0; k < 점들.length - 1; ) {
    let 먼 = k + 1;
    for (let m = 점들.length - 1; m > k + 1; m -= 1) if (트임(점들[k]!, 점들[m]!)) { 먼 = m; break; }
    남긴.push(점들[먼]!);
    k = 먼;
  }
  return 남긴;
}

const 길이 = (점들: readonly 점[]): number => 점들.reduce((합, p, k) => (k === 0 ? 합 : 합 + Math.hypot(p[0] - 점들[k - 1]![0], p[1] - 점들[k - 1]![1])), 0);

export type 길결과 = { 점들: 점[]; 길이: number; 요약: string } | { 틀림: string; 길없음?: true };

/** 격자 위에서 출발 → 도착 거쳐 갈 점과 요약 한 줄 */
export function 길내기(g: 격자, 출발: 점, 도착: 점): 길결과 {
  const 시작 = 열린칸(g, 출발);
  const 끝 = 열린칸(g, 도착);
  if (시작 === null || 끝 === null) return { 틀림: '열린 칸이 하나도 없다', 길없음: true };
  const 길 = 길찾기(g, 시작, 끝);
  const 센 = 칸수(g);
  const 옮김 = [...(시작.옮김 ? [`출발이 막혀 칸 ${시작.i},${시작.j} 로 옮김`] : []), ...(끝.옮김 ? [`도착이 막혀 칸 ${끝.i},${끝.j} 로 옮김`] : [])];
  const 덧 = [...옮김, ...(g.건너뜀 > 0 ? [`형태를 모르는 막힘 ${g.건너뜀}개 건너뜀`] : []), ...맨쌍글(g)];
  const 글 = `칸 ${센.전체} · 걸음됨 ${센.걸음됨} · 막힘 ${센.막힘} · 모름 ${센.모름}`;
  if (길 === null) return { 틀림: `${글} · 길 없음 — 출발과 도착 사이가 막혀 있다${덧.length === 0 ? '' : ` · ${덧.join(' · ')}`}`, 길없음: true };
  const 점들 = 꺾임점(길);
  // 끝 점은 칸 가운데 대신 실제 출발 · 도착 — 가운데로 두면 반 칸 뒤로 갔다가 출발한다. 막혀 옮겼으면 옮긴 칸 가운데
  if (!시작.옮김) 점들[0] = 출발;
  if (!끝.옮김) 점들[점들.length - 1] = 도착;
  const 잰 = Math.round(길이(점들) * 100) / 100;
  return { 점들, 길이: 잰, 요약: `${글} · 길 길이 ${잰.toString()}${덧.length === 0 ? '' : ` · ${덧.join(' · ')}`}` };
}

/**
 * 그 자리에 설 수 있나 — 칸이 열렸고 격자 안이다. 길내기는 막힌 도착을 가까운 열린 칸으로 옮겨 길이를 내 주니, 시뮬이 기하로 계산해 서는 자리(지킬것 둘레 · 칠 자리)는
 * 이것으로 따로 본다(2026-11-29 16119 첫 맵 — 세계수 둘레 (18.5,40) 이 막힌 칸인데 걸을 수 있다고 골라 손이 그 점으로 가다 못 닿았다)
 */
export const 설수있나 = (g: 격자, p: 점): boolean => 열린칸(g, p)?.옮김 === false;

/**
 * 케이스가 도우미 파일에 값으로 두는 격자 — `npx tsx scripts/authoring-game-path.ts <자료 폴더> <곳 열쇠> --case` 가 찍는다.
 * 칸은 아래 줄부터 한 줄에 너비 글자씩 이어 붙인 글이다(0 모름 · 1 걸음됨 · 2 막힘). 케이스가 도는 러너에는 작성 자료 폴더가 없어 지은 격자를 그대로 싣는다
 */
export interface 격자자료 { 최소i: number; 최소j: number; 너비: number; 높이: number; 칸: string }

/** 지은 격자를 도우미 파일에 둘 값으로 */
export const 격자자료로 = (g: 격자): 격자자료 => ({ 최소i: g.최소i, 최소j: g.최소j, 너비: g.너비, 높이: g.높이, 칸: g.칸.join('') });

/** 도우미 파일의 값을 격자로 — 크기가 안 맞거나 모르는 칸 글자가 있으면 던진다(손으로 고친 값이 조용히 엉뚱한 길을 내지 않게) */
export function 격자읽기(자료: 격자자료): 격자 {
  const { 최소i, 최소j, 너비, 높이, 칸 } = 자료;
  if (!Number.isInteger(너비) || !Number.isInteger(높이) || 너비 <= 0 || 높이 <= 0 || 칸.length !== 너비 * 높이 || /[^012]/.test(칸)) {
    throw new Error(`격자자료가 틀렸다 — 칸 글자 수가 너비 × 높이(${String(너비)}×${String(높이)})와 같고 0 · 1 · 2 만 써야 한다. authoring-game-path.ts --case 가 찍은 값을 그대로 둔다`);
  }
  return { 최소i, 최소j, 너비, 높이, 칸: Uint8Array.from(칸, Number), 건너뜀: 0, 맨쌍: 0 };
}

/** 격자자료로 두 점 사이 거쳐 갈 점을 내는 함수 — 시뮬과 같은 길(길내기 → 곧게펴기)이다. 길이 없으면 null(그때는 곧게 간다 · followWalk.ts) */
export function 격자길(자료: 격자자료): (a: 점, b: 점) => 점[] | null {
  const g = 격자읽기(자료);
  return (a, b) => {
    const r = 길내기(g, a, b);
    return '점들' in r ? 곧게펴기(g, r.점들) : null;
  };
}
