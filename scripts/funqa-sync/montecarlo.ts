// fun QA 싱크 — 맵마다 몬테카를로 N회 시뮬로 난이도를 잰다. 회차마다 실제 플레이 행동 표본(hand-samples.json)을 복원 추출해
// kit 손 계산으로 손 시간 · 걷기 속도 · 실패 비용을 다시 내고, 보스 식물 기절 씨앗과 보스가 오는 길도 회차마다 달리한다(FQS-F2-02 · F4-02). 표본은 그 맵에서 플레이한 판이 있으면 그것만 쓴다
// 한 번 실행하는 예측은 걷기 속도 0.3 차이로 결과가 뒤집혀(FQS-F2-01) 클리어 확률로 본다
// --players 를 주면 그 인원마다 고양이 조합 전부(중복 허용 · 순서 없음)를 돌리기여럿 으로 실행하고, 고양이마다 같은 작전을 쓴다(FQS-F2-03)
// 작전 파일에 팀 · 정책들이 있으면 그 팀 하나를 고양이마다 그 정책으로 실행한다(--players 는 안 본다). --hand 로 다른 손 표본(4인 실제 기록 · extract-hand --out)을 준다(FQS-F4-04)
// --heuristic 은 맵마다 작전 후보를 만들어 선택한다. 1P 는 kit 휴리스틱고르기(FQS-F3-01)로 후보를 모두 재어 클리어율과 안 깎인 비율(싱크가 맞으려면 거점이 거의 안 깎여야 한다)의 평균이 높은 것을 고르고, --players · --teams 를 주면 팀마다 kit 팀휴리스틱고르기(맡을 길 · 구역 · 고기 쓰는 법 · FQS-F3-02)
// --plan 에 휴리스틱 결과 파일(--heuristic --out)을 주면 맵마다 그 맵 작전으로 재고, 작전이 정한 자리도 모델에 넣는다(FQS-F4-02)
// 실행: npx tsx scripts/funqa-sync/montecarlo.ts [--runs 1000] [--seed 1] [--maps winter,winter2] [--plan <작전 json>] [--hand <손 표본 json>] [--players 2,3,4 | --teams 루미+루미,캣피+캣피+캣피] [--heuristic] [--out <결과 json>] [--db --build 2.1.3-sdk0.20 [--service CAT]]
// --db 는 회차를 운영 DB(DATABASE_URL · 이 맥은 SSH 터널)의 funqa_sim_batch · funqa_sim_round 에 쓴다. 빌드 데이터 · 손 표본 실제 기록은 import-db.ts 로 먼저 넣어 둔다(FQS-F2-05)
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { Client } from 'pg';
import { type 모델, type 규칙, type 시뮬결과, type 캐릭터작전, 돌리기, 돌리기여럿, 손셈, 엔진판, 행동종류들, 난수만들기, 복원추출, 첫웨이브당기기, type 휴리스틱선택, type 휴리스틱틀, 휴리스틱고르기, type 캐릭터몫, 몫싣기, type 팀배치, 팀몫들, 팀배치들, 팀휴리스틱고르기, 틀이름, 배치이름 } from '@platform/kit/gameplay';
// 회차 뽑기는 fun QA 시뮬레이션과 같은 kit 함수다(FQS-F5-04) — 이 파일 테스트가 그대로 가져가게 다시 낸다
export { 난수만들기, 복원추출, 첫웨이브당기기 };
import { 장면격자 } from '../../tests/cat/helpers/grid.helper.js';
import { 맵들, 보스길넣기 } from './build-stages.js';
import { 격자걷기 } from './walk.js';
import type { 표본행동 } from './extract-hand.js';
import { type 회차줄, 맵모델넣기, 묶음넣기, 빌드데이터번호, 실제기록번호들, 작전넣기, 회차넣기 } from './db.js';

/** 고양이 종류별 빌드 값(PlayerData WalkSpeed · AttackDamage). 루미 오라 · 캣피 키우기 할인은 세계 코드가 종류로 센다. 값배는 엔진이 키우기를 고를 때 할인된 값으로 보게 세계 코드 캣피값배와 같게 둔다 */
export const 고양이: Record<string, { 걷기: number; 공격력: number; 값배?: number }> = { 루미: { 걷기: 6, 공격력: 20 }, 보보: { 걷기: 4, 공격력: 30 }, 캣피: { 걷기: 8, 공격력: 10, 값배: 0.75 } };

/** 인원 n 의 고양이 조합 전부 — 같은 고양이 중복 허용 · 순서 없음 */
export function 조합들(n: number, 종류들: readonly string[] = Object.keys(고양이)): string[][] {
  return n === 0 ? [[]] : 종류들.flatMap((k, i) => 조합들(n - 1, 종류들.slice(i)).map((r) => [k, ...r]));
}

/** 팀의 캐릭터 작전 — 걷기는 표본(기준 고양이 플레이 · 없으면 루미)에서 잰 속도에 기준 고양이 대비 빌드 걷기 비를 곱한다. 담당 · 줍기순서 · 자리무게는 모델 값을 다 같이 쓴다 */
export function 팀작전(m: 모델, 팀: readonly string[], 정책: readonly 규칙[], 걸음: number, 기준 = '루미'): 캐릭터작전[] {
  return 팀.map((k) => {
    const 값 = 고양이[k]!;
    return {
      종류: k, 걷기속도: 걸음 * (값.걷기 / 고양이[기준]!.걷기), ...(값.값배 === undefined ? {} : { 값배: 값.값배 }), 정책, ...(m.캐릭터.공격 === undefined ? {} : { 공격: { ...m.캐릭터.공격, 공격력: 값.공격력 } }),
      ...(m.담당 === undefined ? {} : { 담당: m.담당 }), ...(m.줍기순서 === undefined ? {} : { 줍기순서: m.줍기순서 }), ...(m.자리무게 === undefined ? {} : { 자리무게: m.자리무게 }),
    };
  });
}

/**
 * 손 재기 — 안 된 시도에 버린초(extract-hand 버린초달기)가 있으면 그 종류의 된 시도 하나에 버린초 합 / 된 수를 더한다(된 시도가 없으면 버린초 합).
 * kit 손셈은 안 된 시도를 손 시간 5초까지만 넣고 못 닿은 걷기 · 뒤따른 다시 계산 대기는 안 넣는다 — 4인 실제는 놓기 하나에 그보다 훨씬 오래 서 있었다(F4-03).
 * 버린초가 하나도 없으면(옛 표본) 손셈 그대로다. 줍기 · 이동은 손셈처럼 뺀다
 */
export function 버린손셈(들: readonly 표본행동[]): ReturnType<typeof 손셈> {
  if (!들.some((x) => x.버린초 !== undefined)) return 손셈(들);
  const 된 = 들.filter((x) => x.됨 !== false);
  const 기본 = 손셈(된);
  const 종류별 = { ...기본?.종류별 };
  for (const k of 행동종류들) {
    if (k === '줍기' || k === '이동') continue;
    const 버린 = 들.filter((x) => x.행동 === k && x.됨 === false).reduce((a, x) => a + (x.버린초 ?? 0), 0);
    if (버린 === 0) continue;
    const 된수 = 된.filter((x) => x.행동 === k).length;
    종류별[k] = Math.round(((종류별[k] ?? (된수 === 0 ? 0 : (기본?.행동초 ?? 2.6))) + 버린 / Math.max(1, 된수)) * 100) / 100;
  }
  return { ...(기본 ?? { 행동초: 2.6 }), ...(Object.keys(종류별).length === 0 ? {} : { 종류별 }) };
}

/** 싱크 비교가 맞은 점으로 치는 깎인 양(최대 체력의 비율). 정본은 authoring-funqa-check.ts 규칙확인값.허용 이다. real.ts 가 측정 컨테이너의 따로 떨어진 폴더에서 이 파일을 불러와 위 폴더를 가져오지 못한다 */
export const 싱크허용 = 0.05;
/** 안깎임 — 이겼고 거점이 싱크허용 안으로만 깎였다. 그보다 깎이면 그 뒤 비교점이 끝까지 어긋나, 이기기만 하는 작전으로는 싱크 95% 가 안 나온다(FQS-F4-02) */
export interface 회차 { 이김: boolean; 안깎임: boolean; 짐웨이브?: string; 짐초?: number; 끝지킬것: number; 웨이브끝지킬것: number[] }
export interface 집계 { 회수: number; 클리어: number; 클리어율: number; 안깎인율: number; 웨이브별짐: Record<string, number>; 세계수: { 평균: number; p10: number; p50: number; p90: number } }

const 분위 = (정렬: readonly number[], q: number): number => (정렬.length === 0 ? 0 : 정렬[Math.min(정렬.length - 1, Math.floor(q * 정렬.length))]!);

/** 회차들을 클리어율 · 안 깎인 비율 · 웨이브별 짐 수 · 마지막 세계수 분포(진 회차는 0)로 모은다 */
export function 모으기(회차들: readonly 회차[]): 집계 {
  const 클리어 = 회차들.filter((x) => x.이김).length;
  const 웨이브별짐: Record<string, number> = {};
  for (const x of 회차들) if (!x.이김) 웨이브별짐[x.짐웨이브 ?? '?'] = (웨이브별짐[x.짐웨이브 ?? '?'] ?? 0) + 1;
  const 세계수 = 회차들.map((x) => (x.이김 ? x.끝지킬것 : 0)).sort((a, b) => a - b);
  return {
    회수: 회차들.length, 클리어, 클리어율: 회차들.length === 0 ? 0 : 클리어 / 회차들.length, 안깎인율: 회차들.length === 0 ? 0 : 회차들.filter((x) => x.안깎임).length / 회차들.length, 웨이브별짐,
    세계수: { 평균: Math.round((세계수.reduce((a, v) => a + v, 0) / Math.max(1, 세계수.length)) * 10) / 10, p10: 분위(세계수, 0.1), p50: 분위(세계수, 0.5), p90: 분위(세계수, 0.9) },
  };
}

export const 회차로 = (r: 시뮬결과, 체력: number): 회차 => {
  const 끝지킬것 = r.웨이브.at(-1)?.끝지킬것 ?? 0;
  return { 이김: r.이김, 안깎임: r.이김 && 끝지킬것 >= 체력 * (1 - 싱크허용), ...(r.짐 ? { 짐웨이브: r.짐.웨이브, 짐초: Math.round(r.짐.초) } : {}), 끝지킬것, 웨이브끝지킬것: r.웨이브.map((w) => w.끝지킬것) };
};

/** 양의 정수 옵션 — 아니면 오류로 멈춘다(NaN 이면 회차 0 번으로 빈 결과가 나온다) */
export function 양의정수(이름: string, 글: string): number {
  const n = Number(글);
  if (!Number.isInteger(n) || n <= 0) throw new Error(`--${이름} 은 양의 정수여야 합니다: ${글}`);
  return n;
}

/** 휴리스틱 후보를 비교하는 씨앗 = 보고 씨앗 + 이 값 */
export const 선택씨차 = 1_000_003;

interface 표본판 { 파일: string; 장면: string; 행동들: 표본행동[]; 첫여유초?: number }
interface 표본파일 { 고양이?: string; 판들: 표본판[] }
interface 작전파일 { 정책: 규칙[]; 팀?: string[]; 정책들?: 규칙[][]; 맵작전?: 맵작전파일['맵작전'] }

/**
 * 그 맵에 쓸 표본 판들과 판별 걷기 속도(느린 순) — 그 맵에서 플레이한 판이 있으면 그것만, 없으면 모든 판이다. 놓기 성공률이 맵마다 달라 섞으면 안 된다.
 * 메리 크리스마스 같은 작전을 300회씩 실행하면 1스테이지 표본이 대부분인 손으로는 1웨이브에 1%, 이 맵 표본으로는 14% 졌다(실제 10회 중 2회 · FQS-F4-02)
 */
export function 맵표본(판들: readonly 표본판[], 장면: string): { 판들: readonly 표본판[]; 판속도: number[] } {
  const 그맵 = 판들.filter((p) => p.장면 === 장면);
  const 고른 = 그맵.length > 0 ? 그맵 : 판들;
  return { 판들: 고른, 판속도: 고른.flatMap((p) => { const s = 버린손셈(p.행동들)?.걷기속도; return s === undefined ? [] : [s]; }).sort((a, b) => a - b) };
}

/** 작전 후보를 세울 모델 — 표본 판들을 합친 보통 손 시간 · 걷기 속도. 모델 기본(손 시간 0)으로 세우면 먹이 나중 같은 차이가 판에 안 나타나 같은 판으로 묶여 빠진다 */
export function 보통모델(기본: 모델, 판들: readonly 표본판[]): 모델 {
  const 잰 = 버린손셈(판들.flatMap((p) => p.행동들));
  return { ...기본, 손: { 행동초: 잰?.행동초 ?? 2.6, ...(잰?.종류별 ? { 종류별: 잰.종류별 } : {}) }, 캐릭터: { ...기본.캐릭터, 걷기속도: 잰?.걷기속도 ?? 기본.캐릭터.걷기속도 } };
}

/**
 * 회차 하나의 모델 — 표본 판 하나를 뽑아 그 행동을 복원 추출해 손 시간 · 걷기 속도를 다시 내고, 같은 맵 판이면 첫 웨이브를 당기고, 보스 식물 기절 씨앗과 보스가 오는 길을 뽑는다.
 * 걷기 속도가 안 나온 회차(걸은 시간 3초 미만)는 판별 측정 걷기 속도의 중앙값(판속도) — 빌드 값은 실제보다 빠르다
 */
export function 회차모델(기본: 모델, 장면: string, 판들: readonly 표본판[], 판속도: readonly number[], 난수: () => number, 인원: number, 정책들: 규칙[][]): { m: 모델 & { 기절씨: number; 인원: number }; 걸음: number; 손: 모델['손'] } {
  const 판 = 판들[Math.floor(난수() * 판들.length)]!;
  const 잰 = 버린손셈(복원추출(판.행동들, 난수));
  const 손 = { 행동초: 잰?.행동초 ?? 2.6, ...(잰?.종류별 ? { 종류별: 잰.종류별 } : {}) };
  const 걸음 = 잰?.걷기속도 ?? (판속도.length > 0 ? 분위(판속도, 0.5) : 기본.캐릭터.걷기속도);
  // 기절씨 · 인원은 build-stages 가 고친 세계 코드만 읽는 값이라 kit 모델 타입에 없다
  const m = { ...기본, 웨이브: 첫웨이브당기기(기본.웨이브, 판.장면 === 장면 ? 판.첫여유초 : undefined), 기절씨: Math.floor(난수() * 1e6), 인원, 손, 캐릭터: { ...기본.캐릭터, 걷기속도: 걸음 }, 정책들 };
  const 길들 = Object.keys(기본.길);
  return { m: 보스길넣기(m, 길들[Math.floor(난수() * 길들.length)]), 걸음, 손 };
}

/** 1P 정책 하나의 몬테카를로 점수 — 클리어율과 안 깎인 비율의 평균. 씨앗이 같으면 같은 회차들이라 후보끼리 운이 아니라 작전 차이로 갈린다 */
export function 작전점수(기본: 모델, 장면: string, 판들: readonly 표본판[], 판속도: readonly number[], 씨: number, 정책: 규칙[], 회수: number, 걷기: Parameters<typeof 돌리기>[2]): number {
  const 난수 = 난수만들기(씨);
  const s = 모으기(Array.from({ length: 회수 }, () => 회차로(돌리기(회차모델(기본, 장면, 판들, 판속도, 난수, 1, [정책]).m, 정책, 걷기), 기본.지킬것.체력)));
  return (s.클리어율 + s.안깎인율) / 2;
}

/** 팀 몫들의 몬테카를로 클리어율 — 1P 작전점수와 같은 회차 뽑기에 팀 작전(팀작전 + 몫싣기)을 싣는다 */
export function 팀클리어율(기본: 모델, 장면: string, 판들: readonly 표본판[], 판속도: readonly number[], 씨: number, 팀: readonly string[], 몫들: readonly 캐릭터몫[], 회수: number, 걷기: Parameters<typeof 돌리기>[2], 기준고양이?: string): number {
  const 난수 = 난수만들기(씨);
  let 이김 = 0;
  for (let i = 0; i < 회수; i += 1) {
    const { m, 걸음 } = 회차모델(기본, 장면, 판들, 판속도, 난수, 팀.length, 몫들.map((x) => x.정책));
    if (돌리기여럿(m, 몫싣기(m, 팀작전(m, 팀, [], 걸음, 기준고양이), 몫들), false, 걷기).이김) 이김 += 1;
  }
  return 이김 / 회수;
}

/** 작전이 정한 자리 — 심을 자리(자리후보) · 고양이가 서는 자리(담당) · 거점에서 먼 자리를 깎는 정도(자리무게). 정책은 "심는다" 까지만 정하고 자리는 모델 값으로 고른다 */
export type 작전자리 = Partial<Pick<모델, '자리후보' | '담당' | '자리무게'>>;
interface 맵작전파일 { 정책?: 규칙[]; 맵작전?: Record<string, { 정책: 규칙[]; 모델?: 작전자리 }> }
const 맵이름 = (모델파일: string): string => basename(모델파일).replace(/_lumi\.json$/, '');

/** 작전을 실은 모델 — 그 맵 작전이 자리를 정했으면(tune-plan.ts) 모델에 덮고 정책을 싣는다. 실제 플레이(real.ts) · 싱크(sync.ts) · 몬테카를로가 같은 자리에 심고 선다 */
export function 작전싣기<M extends 모델>(m: M, 작전: 맵작전파일, 모델파일: string): M {
  return { ...m, ...작전.맵작전?.[맵이름(모델파일)]?.모델, 정책들: [맵정책(작전, 모델파일)] };
}

/**
 * 1P 작전 파일의 정책 — 휴리스틱 결과(--heuristic --out 의 맵작전)면 모델 파일 이름(stages/<맵>_lumi.json)의 맵 작전을, 아니면 정책을 쓴다.
 * 실제 플레이(real.ts) · 싱크(sync.ts)가 휴리스틱이 선택한 작전을 옮겨 적지 않고 그대로 쓴다(FQS-F4-01). 그 맵 작전이 없으면 오류로 멈춘다
 */
export function 맵정책(작전: 맵작전파일, 모델파일: string): 규칙[] {
  if (작전.맵작전 === undefined) return 작전.정책 ?? [];
  const 맵 = 맵이름(모델파일);
  const 정책 = 작전.맵작전[맵]?.정책;
  if (정책 === undefined) throw new Error(`휴리스틱 결과에 ${맵} 작전이 없습니다(있는 맵: ${Object.keys(작전.맵작전).join(' · ')})`);
  return 정책;
}

/** --teams 글 — 쉼표로 팀, + 로 고양이. 모르는 고양이면 오류로 멈춘다 */
export function 팀글읽기(글: string): string[][] {
  return 글.split(',').map((t) => {
    const 팀 = t.split('+');
    const 모름 = 팀.find((k) => 고양이[k] === undefined);
    if (모름 !== undefined) throw new Error(`--teams 의 고양이는 ${Object.keys(고양이).join(' · ')} 중 하나여야 합니다: ${모름}`);
    return 팀;
  });
}

/** 팀 휴리스틱 값 — 1P 순위 앞쪽 4틀 × 배치 다섯 가운데 앞쪽 4개를 거름회수로 보고 그 클리어율로 고른다(4P 한 번이 1P 의 2~4배라 최종 평가는 안 한다 · 2026-12-14 FQS-F3-02 시작 질문) */
export const 팀휴리값 = { 틀수: 4, 거름수: 4, 남길수: 1, 최종회수: 0 } as const;

/** DATABASE_URL 로 한 번 붙어 일을 하고 닫는다 — 시뮬이 몇 분씩 걸려 그동안 연결을 들고 있지 않는다(SSH 터널이 끊길 수 있다) */
async function 연결해서<T>(일: (c: Client) => Promise<T>): Promise<T> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('--db 는 DATABASE_URL 이 필요합니다');
  const c = new Client({ connectionString: url });
  await c.connect();
  try { return await 일(c); } finally { await c.end(); }
}

async function 실행(): Promise<void> {
  const { values: v } = parseArgs({ options: { runs: { type: 'string', default: '1000' }, maps: { type: 'string' }, plan: { type: 'string' }, hand: { type: 'string' }, players: { type: 'string' }, teams: { type: 'string' }, out: { type: 'string' }, seed: { type: 'string', default: '1' }, db: { type: 'boolean', default: false }, heuristic: { type: 'boolean', default: false }, build: { type: 'string' }, service: { type: 'string', default: 'CAT' } } });
  const 회수 = 양의정수('runs', v.runs), 씨 = 양의정수('seed', v.seed);
  if (v.db && v.build === undefined) throw new Error('--db 는 --build <빌드 번호> 가 필요합니다');
  // 휴리스틱은 작전 파일 대신 맵(1P) · 팀과 맵(멀티)마다 선택한 작전을 쓴다
  const 휴리 = v.heuristic;
  if (휴리 && (v.plan !== undefined || v.db)) throw new Error('--heuristic 은 작전 파일 · DB 저장을 쓰지 않습니다(--plan · --db 없이) — DB 작전 표가 맵마다 다른 작전을 담지 못한다');
  const 휴리작전: Record<string, { 이름: string; 틀: 휴리스틱틀; 정책: 규칙[]; 후보: { 이름: string; 점수: number; 회수: number }[] }> = {};
  // 팀 휴리스틱 — 팀(+ 로 이음)마다 맵마다. 기준은 고른 틀을 담당 그대로(모델 담당) 각자 따라 한(배치 첫째 · 1P 작전을 다 같이 따라 하던 것) 보고 회차 클리어율이다
  const 팀휴리작전: Record<string, Record<string, { 이름: string; 틀: 휴리스틱틀; 배치: 팀배치; 몫들: 캐릭터몫[]; 후보: 휴리스틱선택['후보']; 기준: { 이름: string; 클리어율: number } }>> = {};
  const 자료 = join(dirname(fileURLToPath(import.meta.url)), 'data');
  const 작전이름 = 휴리 ? 'heuristic' : v.plan ?? 'best_upgrade_focus_lumi.json';
  const 작전 = JSON.parse(readFileSync(v.plan ?? join(자료, 'best_upgrade_focus_lumi.json'), 'utf8')) as 작전파일;
  if (v.db && 작전.맵작전 !== undefined) throw new Error('--db 는 휴리스틱 결과 파일(--plan)과 같이 쓰지 않습니다 — DB 작전 표가 맵마다 다른 작전을 담지 못한다');
  // 고양이 j 의 정책 — 작전에 정책들이 있으면 j 번째, 없으면 모두 같은 정책
  const 정책 = (j: number): 규칙[] => 작전.정책들?.[j] ?? 작전.정책;
  const 손파일 = JSON.parse(readFileSync(v.hand ?? join(자료, 'hand-samples.json'), 'utf8')) as 표본파일;
  // 표본이 어느 맵 플레이인지 — 표본이 없는 맵에는 다른 맵 손을 쓰므로 결과와 함께 남긴다
  const 표본장면 = 손파일.판들.map((p) => `${p.파일} ${p.장면}`);
  console.log(`행동 표본: ${표본장면.join(' · ')}`);
  // 시뮬 전에 DB 에 필요한 줄이 다 있는지 본다 — 몇 분 실행한 뒤에 빌드 데이터가 없어 멈추지 않게
  const 디비 = v.db ? await 연결해서(async (c) => {
    const { serviceId, buildDataId } = await 빌드데이터번호(c, v.service, v.build!);
    return { serviceId, buildDataId, handPlayIds: await 실제기록번호들(c, serviceId, 손파일.판들.map((p) => p.파일)) };
  }) : null;
  const 줄들: { 파일: string; 장면: string; 줄: Omit<회차줄, 'mapModelId' | 'planId'> }[] = [];
  const 고른 = v.maps?.split(',');
  // 인원을 안 주면 1P 루미 하나(돌리기) · 주면 인원마다 조합 전부 · --teams 면 그 팀들. 팀 이름은 고양이를 + 로 잇는다
  const 팀들 = 작전.팀 !== undefined ? [작전.팀] : v.teams !== undefined ? 팀글읽기(v.teams) : v.players === undefined ? [null] : v.players.split(',').flatMap((n) => 조합들(양의정수('players', n)));
  const 결과: Record<string, Record<string, 집계>> = {};
  for (const 팀 of 팀들) for (const [파일, 장면, 이름] of 맵들) {
    if (고른 !== undefined && !고른.includes(파일)) continue;
    const 맵모델 = (JSON.parse(readFileSync(join(자료, `stages/${파일}_lumi.json`), 'utf8')) as { 모델: 모델 }).모델;
    // 휴리스틱 결과 파일을 --plan 으로 주면 그 맵 작전(정한 자리까지)을 잰다
    const f = { 모델: 휴리 || 작전.맵작전 === undefined ? 맵모델 : 작전싣기(맵모델, 작전, 파일) };
    const { 걷기 } = 격자걷기(장면격자[장면]!);
    const { 판들, 판속도 } = 맵표본(손파일.판들, 장면);
    const 난수 = 난수만들기(씨);
    const 회차들: 회차[] = [];
    // 휴리스틱 — 맵마다 후보를 만들어 같은 씨앗의 점수(클리어율과 안 깎인 비율의 평균)로 선택하고, 선택한 정책으로 아래 회차들을 실행한다(FQS-F3-01).
    // 선택은 보고하는 회차와 다른 씨앗으로 한다 — 같은 회차에서 가장 많이 이긴 후보를 그 회차로 보고하면 클리어율이 부풀려진다
    // 후보는 보통 손으로 세워 모두 40회씩 재고 앞 5개를 다시 잰다. 한 번 실행한 차례의 앞 20개만 재면 가을은 1위 작전(보통 손 113위 · 클리어 25%)을 놓치고 5% 짜리를 골랐다(FQS-F4-02)
    const 휴리안 = 휴리 && 팀 === null ? 휴리스틱고르기(보통모델(f.모델, 판들), (p, n) => 작전점수(f.모델, 장면, 판들, 판속도, 씨 + 선택씨차, p, n, 걷기), 걷기, { 거름수: Infinity, 거름회수: Math.min(40, 회수), 남길수: 5, 최종회수: 회수 }) : null;
    if (휴리안 !== null) {
      const 후보 = 휴리안.후보.slice(0, 20).map((x) => ({ 이름: x.이름, 점수: x.클리어율, 회수: x.회수 }));
      휴리작전[파일] = { 이름: 휴리안.안.이름, 틀: 휴리안.안.틀, 정책: 휴리안.안.정책, 후보 };
      console.log(`${이름}(${파일}) 후보 ${휴리안.후보.length}개 가운데 점수(클리어율과 안 깎인 비율의 평균) ${후보.map((x) => `${x.이름} ${(x.점수 * 100).toFixed(1)}/${x.회수}`).join(' | ')}`);
    }
    // 팀 휴리스틱 — 인원을 담은 모델 · 판별 걷기 속도 중앙값으로 후보를 세우고 다른 씨앗의 팀 클리어율로 고른다(FQS-F3-02)
    const 팀모델 = 휴리 && 팀 !== null ? { ...f.모델, 인원: 팀.length } as 모델 : null;
    const 팀안 = 팀모델 !== null ? 팀휴리스틱고르기(팀모델!, 팀작전(팀모델!, 팀!, [], 판속도.length > 0 ? 분위(판속도, 0.5) : f.모델.캐릭터.걷기속도, 손파일.고양이), (몫들, n) => 팀클리어율(f.모델, 장면, 판들, 판속도, 씨 + 선택씨차, 팀!, 몫들, n, 걷기, 손파일.고양이), 걷기,
      { ...팀휴리값, 거름회수: Math.min(100, 회수) }) : null;
    if (팀안 !== null) {
      const 기준몫 = 팀몫들(팀모델!, 팀!.length, 팀안.안.틀, 팀배치들[0]!);
      const 기준 = { 이름: `${틀이름(팀안.안.틀)} · ${배치이름(팀배치들[0]!)}`, 클리어율: 팀클리어율(f.모델, 장면, 판들, 판속도, 씨, 팀!, 기준몫, 회수, 걷기, 손파일.고양이) };
      (팀휴리작전[팀!.join('+')] ??= {})[파일] = { 이름: 팀안.안.이름, 틀: 팀안.안.틀, 배치: 팀안.안.배치, 몫들: 팀안.안.몫들, 후보: 팀안.후보, 기준 };
      console.log(`[${팀!.join('+')}] ${이름}(${파일}) 후보 ${팀안.후보.map((x) => `${x.이름} ${(x.클리어율 * 100).toFixed(1)}%/${x.회수}`).join(' | ')} · 기준 ${(기준.클리어율 * 100).toFixed(1)}%`);
    }
    const 맵정책 = 휴리안?.안.정책 ?? (작전.맵작전 === undefined ? 작전.정책 : f.모델.정책들[0]!);
    for (let i = 0; i < 회수; i += 1) {
      const { m, 걸음, 손 } = 회차모델(f.모델, 장면, 판들, 판속도, 난수, 팀?.length ?? 1, 팀안?.안.몫들.map((x) => x.정책) ?? 작전.정책들 ?? [맵정책]);
      const r = 팀 === null ? 돌리기(m, 맵정책, 걷기)
        : 팀안 !== null ? 돌리기여럿(m, 몫싣기(m, 팀작전(m, 팀, [], 걸음, 손파일.고양이), 팀안.안.몫들), false, 걷기)
        : 돌리기여럿(m, 팀.map((k, j) => 팀작전(m, [k], 정책(j), 걸음, 손파일.고양이)[0]!), false, 걷기);
      const x = 회차로(r, f.모델.지킬것.체력);
      회차들.push(x);
      if (디비) 줄들.push({ 파일, 장면, 줄: { team: 팀 === null ? ['루미'] : [...팀], hand: { ...손, 걷기속도: 걸음 }, seed: m.기절씨, win: x.이김, lostWave: x.짐웨이브 ?? null, lostAt: x.짐초 ?? null, waveHp: x.웨이브끝지킬것 } });
    }
    const s = 모으기(회차들);
    (결과[팀?.join('+') ?? '루미'] ??= {})[파일] = s;
    const 짐 = Object.entries(s.웨이브별짐).map(([w, n]) => `${w} ${n}`).join(' · ');
    console.log(`${팀 === null ? '' : `[${팀.join('+')}] `}${이름}(${파일}) ${s.회수}회(표본 ${판들.length}판) · 클리어 ${(s.클리어율 * 100).toFixed(1)}% · 안 깎임 ${(s.안깎인율 * 100).toFixed(1)}% · 마지막 세계수 평균 ${s.세계수.평균} · p10/50/90 ${s.세계수.p10}/${s.세계수.p50}/${s.세계수.p90}${짐 ? ` · 짐 ${짐}` : ''}`);
  }
  // 결과 파일을 DB 보다 먼저 쓴다 — 끝에 SSH 터널이 끊겨도 몇 분 실행한 결과는 남는다
  if (v.out) writeFileSync(v.out, JSON.stringify(팀들[0] === null ? { 작전: 작전이름, 인원: 1, 회수, 씨, 표본장면, 결과: 결과['루미'], ...(휴리 ? { 고르는기준: '후보 점수 = 클리어율과 안 깎인 비율(이겼고 거점이 최대 체력의 5% 안으로만 깎임)의 평균', 맵작전: 휴리작전 } : {}) } : { 작전: 작전이름, 인원: 작전.팀?.length ?? v.teams ?? v.players, 회수, 씨, 표본장면, 걷기: `표본 속도 × 빌드 걷기 / ${손파일.고양이 ?? '루미'} ${고양이[손파일.고양이 ?? '루미']!.걷기}`, 결과, ...(휴리 ? { 팀작전: 팀휴리작전 } : {}) }, null, 1));
  if (디비) {
    // 묶음 · 작전 · 맵 모델 · 회차를 한 트랜잭션으로 — 중간에 끊기면 반쪽 묶음을 남기지 않는다
    const 커밋 = (() => { try { return execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(); } catch { return null; } })();
    const 묶음번호 = await 연결해서(async (c) => {
      await c.query('BEGIN');
      try {
        const planId = await 작전넣기(c, 디비.serviceId, basename(작전이름, '.json'), 작전);
        const 모델번호 = new Map<string, number>();
        for (const [파일, 장면] of new Map(줄들.map((x) => [x.파일, x.장면]))) {
          const 모델파일 = JSON.parse(readFileSync(join(자료, `stages/${파일}_lumi.json`), 'utf8')) as object;
          모델번호.set(파일, await 맵모델넣기(c, 디비.serviceId, 디비.buildDataId, { map: 파일, scene: 장면, name: `${파일}_lumi`, source: 'build', model: 모델파일, grid: 장면격자[장면]! }));
        }
        const batchId = await 묶음넣기(c, { serviceId: 디비.serviceId, command: ['montecarlo.ts', ...process.argv.slice(2)].join(' '), gitCommit: 커밋, engineVersion: 엔진판, handPlayIds: 디비.handPlayIds });
        await 회차넣기(c, 디비.serviceId, batchId, 줄들.map((x) => ({ ...x.줄, mapModelId: 모델번호.get(x.파일)!, planId })));
        await c.query('COMMIT');
        return batchId;
      } catch (e) { await c.query('ROLLBACK'); throw e; }
    });
    console.log(`DB 실행 묶음 ${묶음번호} · 회차 ${줄들.length}줄`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await 실행();
