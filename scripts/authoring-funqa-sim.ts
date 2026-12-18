// fun QA 시뮬레이션 — 맵 하나에서 선택한 인원마다 캐릭터 조합 전부를 몬테카를로 + hill climbing 으로 찾고, 휴리스틱 작전(1P · 팀)과 몬테카를로로 비교해 클리어율 · 요구 전력 · 로드아웃 순위를 낸다 (도메인/게임-플레이 "fun QA 작성" "시뮬레이션" · 결정 47)
// CLI(에이전트가 프로세스 4개로 나눠 부른다): npx tsx scripts/authoring-funqa-sim.ts <자료 폴더> <맵 키> → funqa-sim/결과/<맵>.json
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { type 걷는거리, type 규칙, type 모델, type 여럿결과, type 캐릭터몫, type 캐릭터작전, 돌리기여럿, 모델규칙, 문턱격자, 문턱넣기, 캐릭터모델, 팀휴리스틱고르기, 휴리스틱고르기 } from '@platform/kit/gameplay';

import { type 설계, type 선택, 모델만들기, 선택파일, 설계파일, 설계폴더, 읽기, 자료안 } from './authoring-funqa-design.js';
import { type 몬테결과, type 손표본, 몬테실행, 손표본읽기 } from './authoring-funqa-mc.js';
import { 격자걷기 } from './authoring-game-sim-run.js';

/** 판 수 · 걸음 수의 정본 — 12-08 CAT 시험(mc-best)과 같은 값. 몬테는 칸의 최선 작전을 도우미 실력 분포로 실행하는 회차 수다(결정 48 · 사람 싱크 도구와 같은 1000) */
/** 휴리거름 · 휴리거름회수 — 1P 휴리스틱 후보 가운데 앞쪽 몇 개를 몇 회 몬테카를로로 줄 세워 하나를 몬테 비교 후보에 넣나(FQS-F3-01) */
/** 팀휴리틀 · 팀휴리거름 — 2P 이상 1위 팀의 팀 휴리스틱(FQS-F3-02): 1P 순위 앞쪽 몇 틀 × 배치 다섯 가운데 앞쪽 몇 개를 휴리거름회수로 줄 세운다. 4P 한 번이 1P 의 2~4배라 1P 보다 적게 본다(2026-12-14 시작 질문) */
/** 휴리스틱 거름 씨앗 = 몬테 씨앗 + 이 값 */
const 휴리씨차 = 1_000_003;
export const 탐색값 = { 무작위: 120, 오를씨앗: 4, 오를최대: 120, 참을걸음: 40, 견고수: 50, 배수씨앗: 3, 비교무작위: 20, 비교걸음: 60, 비교견고: 30, 배수상한: 128, 몬테: 1000, 몬테후보: 3, 휴리거름: 10, 휴리거름회수: 100, 팀휴리틀: 4, 팀휴리거름: 4 } as const;

const 역할들 = ['공격수', '심기', '둘다'] as const;
type 역할 = (typeof 역할들)[number];
// 아이템 · 회복은 역할과 상관없이 누구나 쓴다 — 빼면 Cats Go! 폭탄을 안 쓰고 클리어율을 낸다(#1472)
const 역할행동: Record<역할, readonly string[]> = { 공격수: ['아이템', '회복', '공격', '줍기', '이동'], 심기: ['아이템', '회복', '먹이', '놓기', '키우기', '줍기', '이동'], 둘다: ['아이템', '회복', '공격', '먹이', '놓기', '키우기', '줍기', '이동'] };
/** 대상이 설치물 이름인 행동 — 고른 설치물 조합에 든 것만 쓴다. 아이템 · 회복의 대상은 아이템 · 회복 이름이다 */
const 설치물행동 = new Set(['먹이', '놓기', '키우기']);
const 흔들값 = { 줍기순서: ['줍기먼저', '공격먼저'] as const, 자리무게: [0, 0.5, 1, 2], 공반경: [undefined, 3, 5, 8] };

/** 정책 — 휴리스틱 작전(1P · 팀)이면 순서 · 고르기 · 문턱 · 공반경 대신 이 정책을 쓴다(kit 휴리스틱고르기 · FQS-F3-01). 다른 값(조합 · 담당 · 자리끔 · 줍기순서 · 자리무게)은 그 팀이 찾은 작전 것이다 */
export interface 작전 { 조합: number; 역할: 역할; 담당: number; 순서: number[]; 고르기: Record<number, '높은' | '낮은' | undefined>; 문턱: Record<string, number>; 자리끔: boolean[]; 줍기순서: '줍기먼저' | '공격먼저'; 자리무게: number; 공반경: number | undefined; 정책?: 규칙[] }
export interface 팀결과 { 인원: number; 팀: string[]; 이김: boolean; 견고: number; 배수: number | null; 점: number; 무작위승률: number; 무작위최고점: number; 최선웨이브: number; 짐: string | null; 실행수: number; 역할: { 캐릭터: string; 역할: 역할; 설치물: string; 담당: string }[]; 작전?: 작전[]; 건너뜀?: string; /** 몬테카를로 비교에서 휴리스틱 작전이 이겨 작전을 그것으로 바꿨으면 그 이름. 견고 · 배수 · 점은 찾은 작전 값이다 */ 휴리스틱?: string }
export interface 칸결과 {
  맵: string; 인원: number; 웨이브수: number; 팀들: 팀결과[];
  식물: { 캐릭터번호: number; 캐릭터: string; 역할: 역할; 순위: { 설치물: string; 이김: boolean; 견고: number; 웨이브: number }[] }[];
  최선: {
    팀: string[]; 이김: boolean; 웨이브: { 이름: string; 지킬것: number; 초: number; 처치: number }[]; 행동: Record<string, number | string>[];
    /** 심은 설치물과 키운 레벨 — [fun QA] 화면 최적 배치. 누구는 0 부터 */
    배치: { 누구: number; 종류: string; 자리: [number, number]; 레벨: number }[];
    /** 같은 작전을 재화를 팀이 같이 쓰게 다시 실행한 결과. 1P 는 null (자원 공유 비교) */
    공유: { 이김: boolean; 웨이브: number } | null;
  } | null;
  /** 최선 작전을 도우미 실력 분포로 실행한 몬테카를로. 도우미 실력을 재지 못했으면 null(결정 48) */
  몬테: 몬테결과 | null;
}
export interface 맵결과 {
  맵: string; 칸들: 칸결과[];
  /** 모델의 적 길 · 지킬 대상 — [fun QA] 화면 최적 배치 · 웨이브별 거점 HP 세로축 */
  길: { 이름: string; 점들: [number, number][] }[];
  지킬것: { 자리: [number, number]; 체력: number };
}

/** 걷기 · 걷기글 — 게임 배우기 시뮬과 같은 격자 길찾기(지도 막힘 · 맵 훑기). 격자를 못 지으면 곧은 거리이고 걷기글이 그 이유다 */
export interface 틀 { 설: 설계; m: 모델; 규칙들: 규칙[]; 격자: Record<string, number[]>; 길이름: string[]; 길끝: [number, number][]; 조합들: string[][]; 배모델: (배: number) => 모델; 걷기: 걷는거리; 걷기글: string }
type 판 = { a: 작전[]; 점: number; 이김: boolean };

const 씨수 = (글: string): number => createHash('sha256').update(글).digest().readUInt32BE(0);
/** 결정적 무작위 — 같은 맵 · 같은 설계면 같은 결과(결과 검사가 다시 돌려 본다) */
function 무작위(씨앗: string): { 무: () => number; 하나: <T>(xs: readonly T[]) => T } {
  let 씨 = (createHash('sha256').update(씨앗).digest().readUInt32BE(0) % 2147483646) + 1;
  const 무 = (): number => ((씨 = (씨 * 16807) % 2147483647), 씨 / 2147483647);
  return { 무, 하나: (xs) => xs[Math.floor(무() * xs.length)]! };
}

const 조합만들기 = (이름들: readonly string[], k: number): string[][] => {
  const 들: string[][] = [];
  const 쌓기 = (앞: string[], i: number): void => { if (앞.length === k) return void 들.push(앞); for (let j = i; j < 이름들.length; j += 1) 쌓기([...앞, 이름들[j]!], j + 1); };
  쌓기([], 0);
  return 들;
};
/** 인원마다 캐릭터 조합 전부 — 같은 캐릭터 중복 허용 · 순서 없음 */
export const 팀들 = (이름들: readonly string[], n: number): string[][] => {
  const 들: string[][] = [];
  const 쌓기 = (앞: string[], i: number): void => { if (앞.length === n) return void 들.push(앞); for (let j = i; j < 이름들.length; j += 1) 쌓기([...앞, 이름들[j]!], j); };
  쌓기([], 0);
  return 들;
};
export const 점수 = (r: 여럿결과): number => (r.이김 ? 1000 + (r.웨이브.at(-1)?.끝지킬것 ?? 0) : r.웨이브.length * 10 + ((r.짐?.초 ?? 0) - (r.웨이브.at(-1)?.끝초 ?? 0)) / 100);

export function 틀만들기(자료: string, 설: 설계, 맵: string): 틀 {
  const 세계글 = readFileSync(자료안(자료, 설.세계) ?? '', 'utf8');
  const 배표 = new Map<number, 모델>();
  const 배모델 = (배: number): 모델 => { if (!배표.has(배)) 배표.set(배, 모델만들기(자료, 설, 맵, 세계글, 배)); return 배표.get(배)!; };
  const m = 배모델(1);
  const 걸음 = 격자걷기(자료, m);
  return { 설, m, 규칙들: 모델규칙(m).규칙들, 격자: 문턱격자(m), 길이름: Object.keys(m.길), 길끝: Object.values(m.길).map((g) => [g.at(-1)![0], g.at(-1)![1]]), 조합들: 조합만들기(설.설치물들.map((t) => t.이름), 설.캐릭터당설치물), 배모델, 걷기: 걸음.걷기, 걷기글: 걸음.글 };
}

/** 작전 하나를 엔진의 캐릭터작전으로 — 시뮬과 실제 플레이(authoring-funqa-real.ts)가 같은 함수를 쓴다 */
export function 캐릭터작전만들기(t: 틀, m: 모델, 캐릭터: string, a: 작전): 캐릭터작전 {
  const 캐 = t.설.캐릭터들.find((c) => c.이름 === 캐릭터)!;
  const 정책 = a.정책 ?? 문턱넣기(a.순서.map((i) => { const r = t.규칙들[i]!; return r.행동.무엇 === '키우기' && a.고르기[i] !== undefined ? { ...r, 행동: { ...r.행동, 고르기: a.고르기[i] } } : r.행동.무엇 === '공격' && a.공반경 !== undefined ? { ...r, 행동: { ...r.행동, 반경: a.공반경 } } : r; }), a.문턱);
  const 자리후보 = m.자리후보.filter((_, i) => !a.자리끔[i]);
  // 역할습관 — 공격수 역할은 정책에 줍기 · 놓기가 없어 습관으로도 고기를 안 줍고 먹이를 안 준다(1P 엔진과 합치기 전 여러 캐릭터 엔진이 늘 그랬다)
  return { 종류: 캐.이름, 걷기속도: 캐.걷기속도, 공격: 캐.공격, 정책, 역할습관: true, ...(a.담당 < 0 ? {} : { 담당: t.길끝[a.담당]! }), 줍기순서: a.줍기순서, 자리무게: a.자리무게, 자리후보: 자리후보.length > 2 ? 자리후보 : m.자리후보, ...(캐.값배 === undefined ? {} : { 값배: 캐.값배 }) };
}

export function 탐색기(t: 틀, 씨앗: string) {
  const { 무, 하나 } = 무작위(씨앗);
  const 쓸규칙 = (조합: number, 역: 역할): number[] => t.규칙들.map((r, i) => ({ r, i })).filter(({ r }) => 역할행동[역].includes(r.행동.무엇) && (!설치물행동.has(r.행동.무엇) || t.조합들[조합]!.includes(r.행동.대상 ?? ''))).map(({ i }) => i);
  const 무작위작전 = (혼자: boolean, 강제?: { 조합: number; 역할: 역할 }): 작전 => {
    const 조합 = 강제?.조합 ?? Math.floor(무() * t.조합들.length);
    const 역 = 강제?.역할 ?? 하나(혼자 ? (['심기', '둘다'] as const) : 역할들);
    const 쓸 = 쓸규칙(조합, 역);
    const 이동 = 쓸.filter((i) => t.규칙들[i]!.행동.무엇 === '이동');
    let 순서 = 쓸.filter((i) => t.규칙들[i]!.행동.무엇 !== '이동' && (['공격', '놓기'].includes(t.규칙들[i]!.행동.무엇) || 무() > 0.15));
    for (let k = Math.floor(무() * 3); k > 0 && 순서.length > 1; k -= 1) { const i = Math.floor(무() * 순서.length); const j = Math.floor(무() * 순서.length); 순서.splice(j, 0, 순서.splice(i, 1)[0]!); }
    순서 = [...순서, ...이동];
    const 고르기 = Object.fromEntries(순서.filter((i) => t.규칙들[i]!.행동.무엇 === '키우기').map((i) => [i, 하나([undefined, '높은', '낮은'] as const)]));
    return { 조합, 역할: 역, 담당: Math.floor(무() * (t.길끝.length + 1)) - 1, 순서, 고르기, 문턱: Object.fromEntries(Object.entries(t.격자).map(([k, v]) => [k, 하나(v)])), 자리끔: t.m.자리후보.map(() => 무() < 0.3), 줍기순서: 하나(흔들값.줍기순서), 자리무게: 하나(흔들값.자리무게), 공반경: 하나(흔들값.공반경) };
  };
  /** 한 번에 값 하나를 흔든다 — 고정k 면 그 캐릭터만(설치물 조합 비교) */
  const 흔들기 = (팀: 작전[], 고정k?: number): 작전[] => {
    const k = 고정k ?? Math.floor(무() * 팀.length);
    const a = 팀[k]!;
    const b: 작전 = { ...a, 순서: [...a.순서], 고르기: { ...a.고르기 }, 문턱: { ...a.문턱 }, 자리끔: [...a.자리끔] };
    switch (Math.floor(무() * (고정k === undefined ? 9 : 7))) {
      case 0: { const n = b.순서.length - 1; if (n > 1) { const i = Math.floor(무() * n); const j = Math.floor(무() * n); b.순서.splice(j, 0, b.순서.splice(i, 1)[0]!); } break; }
      case 1: { const ks = Object.keys(b.문턱); if (ks.length > 0) { const key = 하나(ks); b.문턱[key] = 하나(t.격자[key]!); } break; }
      case 2: { if (b.자리끔.length > 0) { const i = Math.floor(무() * b.자리끔.length); b.자리끔[i] = !b.자리끔[i]; } break; }
      case 3: b.줍기순서 = 하나(흔들값.줍기순서); break;
      case 4: b.자리무게 = 하나(흔들값.자리무게); break;
      case 5: b.공반경 = 하나(흔들값.공반경); break;
      case 6: b.담당 = Math.floor(무() * (t.길끝.length + 1)) - 1; break;
      // 설치물 조합 · 역할을 바꾸면 그 캐릭터 작전을 새로 뽑되 담당은 둔다
      default: { const 새 = 무작위작전(팀.length === 1); return 팀.map((x, i) => (i === k ? { ...새, 담당: a.담당 } : x)); }
    }
    return 팀.map((x, i) => (i === k ? b : x));
  };
  const 실행 = (구성: readonly string[], 팀: 작전[], 배 = 1, 함께 = false): 여럿결과 => {
    const m = 배 === 1 ? t.m : t.배모델(배);
    return 돌리기여럿(m, 팀.map((a, k) => 캐릭터작전만들기(t, m, 구성[k]!, a)), 함께, t.걷기);
  };
  const 오르기 = (구성: readonly string[], 씨: 판, 최대: number, 고정k?: number): { 판: 판; 수: number } => {
    let 지금 = 씨; let 참음 = 0; let 수 = 0;
    for (let k = 0; k < 최대 && 참음 < 탐색값.참을걸음; k += 1) {
      const b = 흔들기(지금.a, 고정k); const r = 실행(구성, b); 수 += 1;
      const 점 = 점수(r);
      if (점 > 지금.점) { 지금 = { a: b, 점, 이김: r.이김 }; 참음 = 0; } else { if (점 === 지금.점) 지금 = { a: b, 점, 이김: r.이김 }; 참음 += 1; }
    }
    return { 판: 지금, 수 };
  };
  const 견고재기 = (구성: readonly string[], a: 작전[], 수: number, 고정k?: number): number => Array.from({ length: 수 }, () => 실행(구성, 흔들기(a, 고정k)).이김).filter(Boolean).length / Math.max(1, 수);
  /**
   * 요구 전력(Required Power) — 설치물 발사 간격을 나누는 배수를 0.25~상한 로그 이분 탐색. 1배 · 상한에서 다 못 이기면 null.
   * 엔진은 전력에 대해 단조가 아니다(CAT 가을 맵 같은 작전이 0.8배 클리어 · 1배 패배 · 1.05배 클리어). 그래서 1배에서 이긴 작전은 1배 아래만 찾는다(#16824)
   */
  const 화력 = (구성: readonly string[], 후보: 작전[][]): number | null => {
    let 배수 = Infinity;
    for (const a of 후보) {
      const 이긴곳 = 실행(구성, a).이김 ? 1 : 실행(구성, a, 탐색값.배수상한).이김 ? 탐색값.배수상한 : null;
      if (이긴곳 === null) continue;
      let 낮 = 0.25; let 높 = Math.min(이긴곳, 배수);
      for (let k = 0; k < 8; k += 1) { const 중 = Math.sqrt(낮 * 높); if (실행(구성, a, 중).이김) 높 = 중; else 낮 = 중; }
      배수 = Math.min(배수, 높);
    }
    return Number.isFinite(배수) ? Math.round(배수 * 100) / 100 : null;
  };
  return { 무작위작전, 흔들기, 실행, 오르기, 견고재기, 화력 };
}

/** 몬테카를로 씨앗 — 칸의 후보 팀이 같은 씨앗을 써야 운이 아니라 작전 차이로 갈린다 */
export const 몬테씨 = (맵: string, n: number): number => 씨수(`몬테:${맵}:${n}`);

/** 고양이 한 마리만 다른 같은 인원 팀이면 이긴 작전을 그 팀 자리 순서로 옮긴다. 같은 캐릭터는 그 작전을, 바뀐 자리는 빠진 캐릭터의 작전을 받는다 */
export function 이웃작전(w: Pick<팀결과, '팀' | '작전'>, 구성: readonly string[]): 작전[] | null {
  if (w.작전 === undefined || w.팀.length !== 구성.length) return null;
  const 남 = w.팀.map((c, k) => ({ c, a: w.작전![k]! }));
  const 맞춤 = 구성.map((c) => { const i = 남.findIndex((x) => x.c === c); return i < 0 ? undefined : 남.splice(i, 1)[0]!.a; });
  return 남.length === 1 ? 맞춤.map((a) => a ?? 남[0]!.a) : null;
}

/**
 * 진 팀을 고양이 한 마리만 다른 이긴 팀의 작전에서 다시 찾는다. 팀마다 탐색이 따로라 이웃 팀이 이긴 작전을 못 찾고 끝나,
 * 능력이 같거나 나은 캐릭터로 바꾼 팀이 지는 일이 있었다(#16831 57쌍). 다시 찾은 결과가 순위로 앞서면 변경한다
 */
export function 이웃다시찾기(결과들: 팀결과[], 다시: (구성: string[], 씨앗들: 작전[][], 앞: 팀결과) => 팀결과): 팀결과[] {
  return 결과들.map((r) => {
    if (r.이김) return r;
    const 씨앗들 = 결과들.filter((w) => w.이김).flatMap((w) => { const a = 이웃작전(w, r.팀); return a === null ? [] : [a]; });
    if (씨앗들.length === 0) return r;
    const 새 = 다시(r.팀, 씨앗들, r);
    // 진 결과끼리는 배수가 점보다 앞서 순위가 정해져, 점이 무작위 기준선 아래인 결과로 변경하면 결과 · 기준선 검사에 걸린다
    return 순위(새, r) < 0 && 새.점 >= r.무작위최고점 ? 새 : { ...r, 실행수: 새.실행수 };
  });
}

const 순위 = (x: 팀결과, y: 팀결과): number => Number(y.이김) - Number(x.이김) || y.견고 - x.견고 || (x.배수 ?? 999) - (y.배수 ?? 999) || y.점 - x.점;

/**
 * 맵 하나 — 인원마다 팀을 모두 찾는다. 작은 팀이 이긴 조합을 품은 큰 팀을 건너뛰던 것은 뺐다(#16831).
 * 건너뛴 큰 팀은 작전이 없어 칸의 최선 · 몬테카를로 후보에서 빠지고, 약한 팀만 남아 2P 이상 칸의 클리어율이 1P 보다 낮게 나왔다
 */
export function 맵시뮬(자료: string, 설: 설계, 맵: string, 인원들: readonly number[], 알린다: (글: string) => void = () => undefined, 손판들: 손표본['판들'] = []): 맵결과 {
  const t = 틀만들기(자료, 설, 맵);
  알린다(`${맵} ${t.걷기글}`);
  // 규칙커버 · 출현은 시뮬 전 검사에만 쓴다 — 적어 넣은 메모가 작전 탐색의 운을 바꾸지 않게 씨앗에서 뺀다
  const s = 탐색기(t, `${맵}:${JSON.stringify({ ...설, 규칙커버: undefined, 출현: undefined })}`);
  const 이름들 = 설.캐릭터들.map((c) => c.이름);
  const 칸들: 칸결과[] = [];
  const 역할글 = (구성: readonly string[], a: 작전[]) => a.map((x, k) => ({ 캐릭터: 구성[k]!, 역할: x.역할, 설치물: t.조합들[x.조합]!.join('+'), 담당: x.담당 < 0 ? '지킬것' : t.길이름[x.담당]! }));
  for (const n of [...인원들].sort((a, b) => a - b)) {
    const 결과들: 팀결과[] = [];
    // 오른 판들(점 높은 순)로 팀 결과 한 줄 — 무작위 판 값은 결과 · 기준선 검사의 기준이라 처음 찾기의 것을 쓴다
    const 결과만들기 = (구성: string[], 상위: 판[], 수: number, 무작위: Pick<팀결과, '무작위승률' | '무작위최고점'>): 팀결과 => {
      const 가장 = 상위[0]!;
      const 최선 = s.실행(구성, 가장.a);
      const 견고 = 가장.이김 ? s.견고재기(구성, 가장.a, 탐색값.견고수) : 0;
      알린다(`${맵} ${n}P ${구성.join('+')} ${최선.이김 ? `이김 견고 ${Math.round(견고 * 100)}%` : `${최선.웨이브.length}웨이브`}`);
      return {
        인원: n, 팀: 구성, 이김: 최선.이김, 견고: Math.round(견고 * 100), 배수: s.화력(구성, 상위.slice(0, 탐색값.배수씨앗).map((x) => x.a)), 점: 가장.점, ...무작위,
        최선웨이브: 최선.웨이브.length, 짐: 최선.짐 === undefined ? null : `${최선.짐.웨이브}@${Math.round(최선.짐.초)}s`, 실행수: 수, 역할: 역할글(구성, 가장.a), 작전: 가장.a,
      };
    };
    const 오른판들 = (구성: string[], 씨판들: 판[]): { 상위: 판[]; 수: number } => {
      let 수 = 0;
      const 상위 = 씨판들.map((p) => { const o = s.오르기(구성, p, 탐색값.오를최대); 수 += o.수; return o.판; }).sort((x, y) => y.점 - x.점);
      return { 상위, 수 };
    };
    for (const 구성 of 팀들(이름들, n)) {
      const 판들: 판[] = [];
      for (let i = 0; i < 탐색값.무작위; i += 1) { const a = 구성.map(() => s.무작위작전(n === 1)); const r = s.실행(구성, a); 판들.push({ a, 점: 점수(r), 이김: r.이김 }); }
      const o = 오른판들(구성, [...판들].sort((x, y) => y.점 - x.점).slice(0, 탐색값.오를씨앗));
      결과들.push(결과만들기(구성, o.상위, 판들.length + o.수, {
        무작위승률: Math.round((판들.filter((p) => p.이김).length / 판들.length) * 1000) / 10, 무작위최고점: Math.max(...판들.map((p) => p.점)),
      }));
    }
    const 다시찾은 = 이웃다시찾기(결과들, (구성, 씨앗들, 앞) => {
      const o = 오른판들(구성, 씨앗들.map((a) => { const r = s.실행(구성, a); return { a, 점: 점수(r), 이김: r.이김 }; }));
      return 결과만들기(구성, o.상위, 앞.실행수 + 씨앗들.length + o.수, { 무작위승률: 앞.무작위승률, 무작위최고점: 앞.무작위최고점 });
    });
    칸들.push(칸채우기(t, s, 맵, n, 다시찾은, 손판들));
  }
  return { 맵, 칸들, 길: Object.entries(t.m.길).map(([이름, 점들]) => ({ 이름, 점들: 점들.map((p) => [p[0], p[1]] as [number, number]) })), 지킬것: { 자리: [t.m.지킬것.자리[0], t.m.지킬것.자리[1]], 체력: t.m.지킬것.체력 } };
}

/**
 * 1P 팀의 휴리스틱 작전 — 그 팀이 찾은 작전의 캐릭터 값(걷기 · 공격 · 담당 · 자리 후보 · 줍기 순서 · 자리 무게)으로 모델을 만들고, kit 휴리스틱 후보를 몬테카를로 거름 회수로 줄 세워 하나를 고른다.
 * 후보 설치물은 설계서 설치물(캐릭터가 가져갈 수 있는 것)만이고, 조합은 고른 설치물을 모두 담은 첫 조합이다(캐릭터 하나가 설치물 하나만 가져가면 보조를 안 붙인다).
 * 후보가 없거나 담은 조합이 없으면 null — 정책은 다른 설치물을 심는데 조합이 찾은 작전 것으로 남으면 실제 플레이가 그 설치물을 못 가져간다.
 * 역할(공격수 · 심기 · 둘다) 이름은 찾은 작전 것이다
 */
export function 휴리스틱팀(t: 틀, 팀: 팀결과, 클리어율: (팀: 팀결과, 회수: number) => number): 팀결과 | null {
  const 바탕 = 팀.작전![0]!;
  const 바꿈 = (정책: 규칙[]): 팀결과 => ({ ...팀, 작전: [{ ...바탕, 정책 }] });
  const r = 휴리스틱고르기(캐릭터모델(t.m, 캐릭터작전만들기(t, t.m, 팀.팀[0]!, 바탕)), (정책, 회수) => 클리어율(바꿈(정책), 회수), t.걷기,
    { 거름수: 탐색값.휴리거름, 거름회수: 탐색값.휴리거름회수, 남길수: 1, 최종회수: 0, 보조: t.설.캐릭터당설치물 > 1, 종류들: [...new Set(t.조합들.flat())] });
  if (r === null) return null;
  const 쓴 = [r.안.틀.주력, ...(r.안.틀.보조 === undefined ? [] : [r.안.틀.보조])];
  const 조합 = t.조합들.findIndex((c) => 쓴.every((k) => c.includes(k)));
  if (조합 < 0) return null;
  return { ...팀, 작전: [{ ...바탕, 정책: r.안.정책, 조합 }], 역할: 팀.역할.map((x) => ({ ...x, 설치물: t.조합들[조합]!.join('+') })), 휴리스틱: r.안.이름 };
}

/**
 * 2P 이상 팀의 휴리스틱 작전 — 그 팀이 찾은 작전의 캐릭터 값으로 캐릭터 작전을 만들고, kit 팀휴리스틱고르기(1P 순위 앞쪽 틀 × 맡을 길 · 구역 · 고기 쓰는 법)를 몬테카를로 거름 회수로 줄 세워 하나를 고른다(FQS-F3-02).
 * 몫의 길은 담당(길 번호 · 모델 길 차례 = 길끝 차례)으로, 자리는 자리끔으로 옮긴다(받은 자리가 2 곳 이하면 찾은 작전 자리끔 그대로 · 캐릭터작전만들기가 2 곳 이하를 모든 자리로 돌려서다).
 * 조합은 고른 설치물을 모두 담은 첫 조합을 모든 캐릭터에 준다(고기 함께의 심지 않는 캐릭터도 같다). 후보가 없거나 담은 조합이 없으면 null
 */
export function 팀휴리스틱팀(t: 틀, 팀: 팀결과, 클리어율: (팀: 팀결과, 회수: number) => number): 팀결과 | null {
  const 바탕 = 팀.작전!;
  const 실음 = (몫들: readonly 캐릭터몫[], 조합?: number): 작전[] => 바탕.map((a, k) => {
    const x = 몫들[k]!;
    return { ...a, 정책: x.정책, ...(x.길 === undefined ? {} : { 담당: x.길 }), ...(x.자리 === undefined || x.자리.length <= 2 ? {} : { 자리끔: t.m.자리후보.map((_, i) => !x.자리!.includes(i)) }), ...(조합 === undefined ? {} : { 조합 }) };
  });
  const r = 팀휴리스틱고르기(t.m, 팀.팀.map((c, k) => 캐릭터작전만들기(t, t.m, c, 바탕[k]!)), (몫들, 회수) => 클리어율({ ...팀, 작전: 실음(몫들) }, 회수), t.걷기,
    { 틀수: 탐색값.팀휴리틀, 거름수: 탐색값.팀휴리거름, 거름회수: 탐색값.휴리거름회수, 남길수: 1, 최종회수: 0, 보조: t.설.캐릭터당설치물 > 1, 종류들: [...new Set(t.조합들.flat())] });
  if (r === null) return null;
  const 쓴 = [r.안.틀.주력, ...(r.안.틀.보조 === undefined ? [] : [r.안.틀.보조])];
  const 조합 = t.조합들.findIndex((c) => 쓴.every((k) => c.includes(k)));
  if (조합 < 0) return null;
  const 작전 = 실음(r.안.몫들, 조합);
  return { ...팀, 작전, 역할: 팀.역할.map((x, k) => ({ ...x, 설치물: t.조합들[조합]!.join('+'), 담당: 작전[k]!.담당 < 0 ? '지킬것' : t.길이름[작전[k]!.담당]! })), 휴리스틱: r.안.이름 };
}

/** 인원마다 가장 좋은 팀(1P 는 캐릭터마다)에서 캐릭터 하나씩 설치물 조합을 모두 고정해 다시 찾아 순위를 낸다 · 가장 좋은 팀의 웨이브 · 행동을 다시 실행해 싣는다 */

function 칸채우기(t: 틀, s: ReturnType<typeof 탐색기>, 맵: string, n: number, 결과들: 팀결과[], 손판들: 손표본['판들']): 칸결과 {
  let 실제 = 결과들.filter((x) => x.작전 !== undefined).sort(순위);
  // 팀 순위는 흔든 클리어율(손이 완벽하다고 본 값)이고 칸의 클리어율은 도우미 실력 몬테카를로다. 기준이 달라 순위 1등이 몬테카를로로도 1등이라는 보장이 없어
  // 상위 몇 팀에 몬테카를로를 실행해 가장 많이 이긴 팀을 칸의 최선으로 한다(#16831). 팀마다 1000회면 시뮬레이션이 너무 길어져 상위만 본다(결정 48)
  const 팀몬테 = (팀: 팀결과, 회수: number, 씨 = 몬테씨(맵, n)) => 몬테실행(t.m, 맵, 손판들, 회수, 씨, t.설.캐릭터들[0]!.걷기속도,
    (m, 배) => 팀.팀.map((c, k) => { const x = 캐릭터작전만들기(t, m, c, 팀.작전![k]!); return { ...x, 걷기속도: x.걷기속도 * 배 }; }), t.걷기);
  const 후보팀 = 손판들.length === 0 ? [] : 실제.slice(0, 탐색값.몬테후보);
  // 1P 는 상위 팀마다 휴리스틱 작전 하나, 2P 이상은 1위 팀에 팀 휴리스틱 작전 하나를 같이 비교한다. 같은 수면 찾은 작전이 앞이라 남는다(FQS-F3-01 · F3-02).
  // 휴리스틱 거름은 보고하는 회차와 다른 씨앗으로 한다 — 같은 회차에서 가장 많이 이긴 후보를 그 회차로 보고하면 클리어율이 부풀려진다.
  // 찾은 작전이 이긴 팀은 한 번 실행에서도 이기는 휴리스틱만 넣는다 — 클리어 칸은 최선의 한 번 실행이 이긴 칸이라, 지는 작전으로 바뀌면 그 칸이 클리어 칸에서 빠져 실제 플레이 순서 · 비교가 달라진다
  const 휴리팀 = (n === 1 ? 후보팀 : 후보팀.slice(0, 1)).flatMap((팀) => {
    const h = (n === 1 ? 휴리스틱팀 : 팀휴리스틱팀)(t, 팀, (x, 회수) => 팀몬테(x, 회수, 몬테씨(맵, n) + 휴리씨차).이김 / 회수);
    return h === null || (팀.이김 && !s.실행(h.팀, h.작전!).이김) ? [] : [h];
  });
  const 몬테들 = [...후보팀, ...휴리팀].map((팀) => ({ 팀, 몬테: 팀몬테(팀, 탐색값.몬테) }));
  const 고른 = 몬테들.reduce<(typeof 몬테들)[number] | undefined>((a, x) => (a === undefined || x.몬테.이김 > a.몬테.이김 ? x : a), undefined);
  // 휴리스틱 작전이 이기면 팀 목록의 그 팀 작전도 바꾼다 — 실제 플레이 · 작전 저장이 팀 목록에서 최선 팀의 작전을 읽는다
  if (고른?.팀.휴리스틱 !== undefined) {
    const 바꿀 = 고른.팀;
    결과들 = 결과들.map((r) => (r.팀.join('+') === 바꿀.팀.join('+') && r.건너뜀 === undefined ? 바꿀 : r));
    실제 = 실제.map((r) => (r.팀.join('+') === 바꿀.팀.join('+') ? 바꿀 : r));
  }
  const 최선팀 = 고른?.팀 ?? 실제[0];
  const 몬테 = 고른?.몬테 ?? null;
  const 식물: 칸결과['식물'] = [];
  // 2P 이상 설치물 순위는 찾은 작전으로 비교한다 — 팀 휴리스틱 작전이면 동료 정책이 그 설치물에 묶여(고기 함께의 동료는 주력만 키운다) 다른 설치물이 모두 지는 순위가 나온다(FQS-F3-02 끝 검사)
  const 순위팀 = 최선팀?.휴리스틱 !== undefined && n > 1 ? 후보팀.find((x) => x.팀.join('+') === 최선팀.팀.join('+')) ?? 최선팀 : 최선팀;
  for (const 후보 of n === 1 ? 실제 : 순위팀 === undefined ? [] : [순위팀]) {
    for (let k = 0; k < n; k += 1) {
      const 내것 = 후보.작전![k]!;
      const 비교 = t.조합들.map((_, c) => {
        let 가장: 판 | null = null;
        for (let i = 0; i < 탐색값.비교무작위; i += 1) {
          const a = 후보.작전!.map((x, j) => (j === k ? { ...s.무작위작전(n === 1, { 조합: c, 역할: 내것.역할 }), 담당: 내것.담당 } : x));
          const r = s.실행(후보.팀, a);
          if (가장 === null || 점수(r) > 가장.점) 가장 = { a, 점: 점수(r), 이김: r.이김 };
        }
        const o = s.오르기(후보.팀, 가장!, 탐색값.비교걸음, k).판;
        const 견고 = o.이김 ? s.견고재기(후보.팀, o.a, 탐색값.비교견고, k) : 0;
        return { 설치물: t.조합들[c]!.join('+'), 이김: o.이김, 견고: Math.round(견고 * 100), 웨이브: o.이김 ? t.m.웨이브.length : Math.floor(o.점 / 10) };
      }).sort((x, y) => Number(y.이김) - Number(x.이김) || y.견고 - x.견고 || y.웨이브 - x.웨이브);
      식물.push({ 캐릭터번호: k, 캐릭터: 후보.팀[k]!, 역할: 내것.역할, 순위: 비교 });
    }
  }
  const r = 최선팀 === undefined ? null : s.실행(최선팀.팀, 최선팀.작전!);
  const 최선 = 최선팀 === undefined || r === null ? null : {
    팀: 최선팀.팀, 이김: r.이김,
    웨이브: r.웨이브.map((w) => ({ 이름: w.이름, 지킬것: w.끝지킬것, 초: Math.round(w.끝초), 처치: w.처치 })),
    행동: 최선팀.팀.map((c, k) => ({ 캐릭터: c, ...Object.fromEntries(['공격', '놓기', '키우기', '먹이', '줍기'].map((h) => [h, r.행동기록.filter((x) => x.누구 === k && x.행동 === h && x.됨).length])) })),
    배치: 배치(r),
    공유: n === 1 ? null : ((함께) => ({ 이김: 함께.이김, 웨이브: 함께.웨이브.length }))(s.실행(최선팀.팀, 최선팀.작전!, 1, true)),
  };
  return { 맵, 인원: n, 웨이브수: t.m.웨이브.length, 팀들: 결과들, 식물, 최선, 몬테 };
}

/** 놓기로 심은 자리마다 레벨 1, 키우기는 같은 종류 중 가장 가까운 자리를 한 단계 올린다 (12-08 시험 mc-best 와 같은 셈) */
function 배치(r: { 행동기록: { 누구: number; 행동: string; 대상?: string; 자리?: readonly number[]; 됨?: boolean }[] }): NonNullable<칸결과['최선']>['배치'] {
  const 탑: NonNullable<칸결과['최선']>['배치'] = [];
  for (const x of r.행동기록) {
    if (!x.됨 || x.자리 === undefined || x.대상 === undefined) continue;
    const 자리: [number, number] = [x.자리[0]!, x.자리[1]!];
    if (x.행동 === '놓기') 탑.push({ 누구: x.누구, 종류: x.대상, 자리, 레벨: 1 });
    if (x.행동 === '키우기') {
      const 가까운 = 탑.filter((v) => v.종류 === x.대상).sort((a, b) => Math.hypot(a.자리[0] - 자리[0], a.자리[1] - 자리[1]) - Math.hypot(b.자리[0] - 자리[0], b.자리[1] - 자리[1]))[0];
      if (가까운 !== undefined) 가까운.레벨 += 1;
    }
  }
  return 탑;
}

export const 결과파일 = (자료: string, 맵: string): string => join(자료, 설계폴더, '결과', `${맵.replace(/[^\p{L}\p{N}_-]+/gu, '_')}-${createHash('sha256').update(맵).digest('hex').slice(0, 8)}.json`);

if (process.argv[1]?.endsWith('authoring-funqa-sim.ts')) {
  const [자료, 맵] = process.argv.slice(2);
  const 설 = 자료 === undefined ? null : 읽기<설계>(설계파일(자료));
  const 고른 = 자료 === undefined ? null : 읽기<선택>(선택파일(자료));
  if (자료 === undefined || 맵 === undefined || 설 === null || 고른 === null) {
    console.error('쓰는 법: npx tsx scripts/authoring-funqa-sim.ts <자료 폴더> <맵 키> — funqa-sim/설계.json · 선택.json 이 있어야 한다');
    process.exit(2);
  }
  const 결과 = 맵시뮬(자료, 설, 맵, 고른.players, (글) => console.log(글), 손표본읽기(자료));
  mkdirSync(join(자료, 설계폴더, '결과'), { recursive: true });
  writeFileSync(결과파일(자료, 맵), JSON.stringify(결과));
}
