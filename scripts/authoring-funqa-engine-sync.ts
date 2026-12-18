// fun QA 엔진 싱크 — 규칙 확인 측정 기록의 실제 행동을 세계 코드로 재현해 거점 HP 를 비교한다 (도메인/게임-플레이 "게임 규칙 배우기" 2 · 결정 48 · 51)
import { type 걷는거리, type 모델, type 행동, 돌리기, 예상간격초 } from '@platform/kit/gameplay';

import { 규칙확인값 } from './authoring-funqa-check.js';
import type { 측정기록 } from './authoring-funqa-learn.js';

const 둥 = (v: number): number => Math.round(v * 1000) / 1000;

/** 자리는 어긋난 구간마다 첫 시각의 실제 · 시뮬 값이다. 어긋난 점이 없으면 없다. 설계 세션에 되물을 때 싣는다(결정 51) */
export interface 싱크결과 { 싱크: number; 어긋남: string; 자리?: string }
/** 기록 하나를 재현해 비교한 점 수와 어긋난 시각들 — 기록 여럿의 엔진 싱크는 이 점을 모아 낸다. 자리글은 그 시각의 웨이브 · 실제 HP · 시뮬 HP · 남은 적 */
interface 재현비교결과 { 점: number; 틀린초: number[]; 자리글: (t: number) => string }
/** 어긋난 시각들을 이어진 구간으로(앞 다섯 구간) */
const 구간들 = (들: readonly number[]): [number, number][] => {
  const 구간: [number, number][] = [];
  for (const t of 들) {
    const 앞 = 구간.at(-1);
    if (앞 !== undefined && t - 앞[1] <= 규칙확인값.간격초 + 1e-6) 앞[1] = t;
    else 구간.push([t, t]);
  }
  return 구간.slice(0, 5);
};
/** "45~60초 · 95초" */
const 구간글 = (들: readonly number[]): string => 구간들(들).map(([a, b]) => (a === b ? `${Math.round(a)}초` : `${Math.round(a)}~${Math.round(b)}초`)).join(' · ');
const 자리글들 = (r: 재현비교결과): string[] => 구간들(r.틀린초).map(([a]) => r.자리글(a));
/** 계단 줄에서 t 시각의 값 — t 이전 마지막 값, 없으면 처음 값. 음수는 0 */
const 계단값 = (줄: readonly (readonly [number, number])[], t: number, 처음: number): number => {
  let v = 처음;
  for (const [s, x] of 줄) {
    if (s > t) break;
    v = x;
  }
  return Math.max(0, v);
};
/** 시뮬 값은 예상간격초마다만 있어서 비교 시각을 그 격자로 내린다 */
const 격자초 = (t: number): number => Math.floor(t / 예상간격초 + 1e-9) * 예상간격초;

/**
 * 그 행동 직전에 실제로 쥔 재화 — 행동 동안 재화가 처음 준 변화의 앞 값. 안 줄었으면 도착 전 마지막 값, 기록이 없으면 undefined.
 * 도착초보다 먼저 재화가 빠지기 시작하는 일이 있어(도우미가 닿은 뒤 도착을 남긴다) 행동 시작부터 본다
 */
export function 쥔재화(변화: 측정기록['변화'], 시작때: number, 이름: string, x: 행동): number | undefined {
  const 초 = (iso: string): number => (Date.parse(iso) - 시작때) / 1000;
  const 첫내림 = 재화첫내림(변화, 시작때, 이름, x);
  if (첫내림 !== undefined) return 첫내림.before!;
  return 변화.filter((c) => c.prop.includes(이름) && 초(c.occurredAt) <= (x.도착초 ?? x.초)).at(-1)?.value;
}

/**
 * 재현에 실을 재화 — 재화를 쓰는 행동이면 그 직전에 실제로 쥔 재화(재현 지갑이 줍기 어림으로 모자라지 않게 · kit 재현할일)와, 안 된 키우기가 식물에 닿았나.
 * 안 된 키우기는 재화가 실제로 줄었을 때만 닿은 것으로 본다. F4-02 메리 크리스마스 011154 342초: 도우미가 도착했을 때 식물은 굶어 사라졌고
 * "이미 레벨 5" 로 C 를 안 눌렀는데, 재현은 닿은 키우기로 보고 그 식물을 키워 살려 냈다
 */
export function 재현재화(변화: 측정기록['변화'], 시작때: number, 이름: string, x: 행동): { 재화?: number; 닿음?: false } {
  if (!['놓기', '키우기', '먹이'].includes(x.행동)) return {};
  const v = 쥔재화(변화, 시작때, 이름, x);
  // 재화를 아예 안 읽은 기록은 줄었는지 알 수 없어 닿은 것으로 둔다
  const 안냄 = x.행동 === '키우기' && x.됨 === false && 변화.some((c) => c.prop.includes(이름)) && 재화첫내림(변화, 시작때, 이름, x) === undefined;
  return { ...(v === undefined ? {} : { 재화: v }), ...(안냄 ? { 닿음: false as const } : {}) };
}

/** 행동 동안(시작부터 끝 + 1초) 재화가 처음 준 변화 — 없으면 undefined */
function 재화첫내림(변화: 측정기록['변화'], 시작때: number, 이름: string, x: 행동): 측정기록['변화'][number] | undefined {
  const 초 = (iso: string): number => (Date.parse(iso) - 시작때) / 1000;
  return 변화.find((c) => c.prop.includes(이름) && c.before !== null && c.value < c.before && 초(c.occurredAt) >= x.초 && 초(c.occurredAt) <= (x.끝초 ?? x.초) + 1);
}

/** 엔진 싱크 — 기록 하나를 재현해 맞은 점의 비율과 어긋난 구간. 걷기는 시뮬과 같은 걷는 거리다(재현도 그 길 위 바닥 재화를 지나가며 줍는다 · 없으면 곧은 거리) */
export function 엔진싱크(m: 모델, 실: 측정기록, 키: { hp: string; 적?: string; 재화?: string } = { hp: '지킬것', 적: '남은적' }, 걷기?: 걷는거리): 싱크결과 | { 왜: string } {
  const r = 재현비교(m, 실, 키, 걷기);
  if ('왜' in r) return r;
  return { 싱크: 둥((r.점 - r.틀린초.length) / r.점), 어긋남: 구간글(r.틀린초), ...(r.틀린초.length === 0 ? {} : { 자리: 자리글들(r).join(' / ') }) };
}

/**
 * 같은 맵 측정 기록 여럿의 엔진 싱크 — 기록마다 재현해 비교한 점을 모아 맞은 비율을 낸다. 한 기록에서만 맞는 규칙이 다른 기록의 어긋난 점으로 드러나게 하려는 것이다
 * (명세 "게임 규칙 배우기" 2 "규칙 후보는 기록 여러 개를 같이 재현해 선택한다" · LEFT-F1-90). 어긋난 구간은 기록마다 "N번 기록" 으로 나눠 적는다. 기록이 하나면 엔진싱크와 같다
 */
export function 기록들싱크(m: 모델, 실들: readonly 측정기록[], 걷기?: 걷는거리): 싱크결과 | { 왜: string } {
  const 들 = 실들.map((x) => 재현비교(m, x, undefined, 걷기));
  const 잰 = 들.filter((x): x is 재현비교결과 => !('왜' in x));
  if (잰.length === 0) return { 왜: (들[0] as { 왜: string } | undefined)?.왜 ?? '측정 기록이 없습니다' };
  const 점 = 잰.reduce((a, x) => a + x.점, 0);
  const 틀린 = 잰.reduce((a, x) => a + x.틀린초.length, 0);
  const 어긋남 = 들.length === 1 ? 구간글(잰[0]!.틀린초) : 들.map((x, i) => `${i + 1}번 기록 ${'왜' in x ? `비교 못 함(${x.왜})` : x.틀린초.length === 0 ? '없음' : 구간글(x.틀린초)}`).join(' / ');
  const 자리 = 들.length === 1 ? 자리글들(잰[0]!) : 들.flatMap((x, i) => ('왜' in x ? [] : 자리글들(x).map((s) => `${i + 1}번 기록 ${s}`)));
  return { 싱크: 둥((점 - 틀린) / 점), 어긋남, ...(자리.length === 0 ? {} : { 자리: 자리.join(' / ') }) };
}

/**
 * 재현 비교 — 측정 기록의 실제 행동을 세계 코드로 그대로 재현해 거점 HP 를 간격초마다 비교한다. 그 시각 앞뒤 여유초 안의 실제 값이 최대 체력의 허용 비율 안이면 맞은 점이다(HP싱크).
 * 시계는 첫 적이 나온 때로 맞춘다(남은 적이 처음 늘어난 때 = 시뮬 첫 웨이브 첫 출현). 키는 변화 prop 에서 찾을 글이다 — 사람 기록(real.ts)은 게임 watch 이름이라 정답지 비교가 다른 키를 준다.
 * 적 키가 없으면(사람 기록 · 지도에 남은 적 값 이름이 없다) 시계를 맞추지 않고 판 시작부터 비교한다
 */
function 재현비교(m: 모델, 실: 측정기록, 키: { hp: string; 적?: string; 재화?: string } = { hp: '지킬것', 적: '남은적' }, 걷기?: 걷는거리): 재현비교결과 | { 왜: string } {
  const 웨1 = m.웨이브[0];
  if (웨1 === undefined) return { 왜: '시뮬 모델에 웨이브가 없습니다' };
  const 시작때 = 실.기록.시작때 ?? 실.시작;
  const 초 = (iso: string): number => (Date.parse(iso) - 시작때) / 1000;
  const 시뮬첫출현 = (웨1.시작초 ?? 웨1.쉬는초) + Math.min(...웨1.출현.map((x) => x.처음초));
  const 적 = 키.적;
  const 첫출현 = 적 === undefined ? undefined : 실.변화.find((c) => c.prop.includes(적) && c.value > (c.before ?? 0));
  const 당김 = 첫출현 === undefined ? 0 : 초(첫출현.occurredAt) - 시뮬첫출현;
  const 처음HP = m.지킬것.체력;
  const 실HP = 실.변화.filter((c) => c.prop.includes(키.hp)).map((c) => [초(c.occurredAt) - 당김, c.value] as const);
  const s = (v: number | undefined): number | undefined => (v === undefined ? undefined : Math.max(0, v - 당김));
  // 재화 키가 있으면 재화를 쓰는 행동에 실제 쥔 재화와 키우기가 닿았나를 싣는다(재현재화)
  const 쥔 = (x: 행동): { 재화?: number; 닿음?: false } => (키.재화 === undefined ? {} : 재현재화(실.변화, 시작때, 키.재화, x));
  const 재현: 행동[] = 실.기록.행동기록.map((x) => ({ ...x, ...쥔(x), 초: s(x.초)!, ...(x.시작초 === undefined ? {} : { 시작초: s(x.시작초) }), ...(x.도착초 === undefined ? {} : { 도착초: s(x.도착초) }), ...(x.끝초 === undefined ? {} : { 끝초: s(x.끝초) }) }));
  // 예상 값에 거점 HP · 웨이브를 싣게 볼값 이름을 하나씩 준다 — 지도가 연결을 안 적은 게임도 비교하고 어긋난 자리에 웨이브를 적는다
  const 볼 = m.볼값연결.지킬것 ?? '지킬것';
  const 웨키 = m.볼값연결.웨이브 ?? '웨이브';
  const r = 돌리기({ ...m, 손: { 행동초: 0 }, 볼값연결: { ...m.볼값연결, 지킬것: 볼, 웨이브: 웨키 } }, m.정책들[0] ?? [], 걷기, 재현);
  const 시HP = [...r.예상.flatMap((x) => (typeof x.값[볼] === 'number' ? [[x.초, x.값[볼]!] as const] : [])), ...(r.짐 === undefined ? [] : [[r.짐.초, 0] as const])];
  // 실제 측정 길이까지 비교한다 — 재현이 먼저 지면 그 뒤는 재현의 마지막 HP(0)로 본다. 재현 길이에서 자르면 일찍 진 엔진이 앞 구간만 맞아 100% 가 된다
  const 비교 = HP싱크(실HP, 시HP, 처음HP, 시뮬첫출현, (실.기록.걸린초 ?? 0) - 당김);
  if (비교 === null) return { 왜: '비교할 구간이 없습니다(측정이 첫 적이 나오기 전에 끝났습니다)' };
  // 되묻는 글에 실을 그 시각의 값 — 시각은 시뮬 시계, 괄호 안은 측정 기록의 판 시작부터 초다. 웨이브는 재현이 그 시각에 있던 웨이브
  const 실적 = 적 === undefined ? [] : 실.변화.filter((c) => c.prop.includes(적)).map((c) => [초(c.occurredAt) - 당김, c.value] as const);
  const 자리글 = (t: number): string => {
    const g = 격자초(t);
    const 웨 = r.예상.filter((x) => x.초 <= g + 1e-9).at(-1)?.값[웨키];
    const 남 = 적 === undefined ? '' : ` · 남은 적 ${계단값(실적, g, 0)}`;
    return `${Math.round(t)}초(측정 ${Math.round(t + 당김)}초)${웨 === undefined ? '' : ` 웨이브 ${웨}`}: 실제 HP ${Math.round(계단값(실HP, g, 처음HP))} · 시뮬 HP ${Math.round(계단값(시HP, g, 처음HP))}${남}`;
  };
  return { 점: 비교.점, 틀린초: 비교.틀린초, 자리글 };
}

/**
 * 실제 · 시뮬 HP 줄을 첫출현초부터 끝초 앞까지 간격초마다 비교한다. 실제는 앞뒤 여유초 안의 값을 본다. 끝 시각은 넣지 않는다(첫 적이 나온 순간 끝난 측정이 한 점으로 100% 가 되지 않게).
 * 시뮬 값은 예상간격초마다만 있어서 비교 시각을 그 격자로 내린다. 안 내리면 묵은 시뮬 값을 그 순간의 실제 값과 비교해
 * HP 가 빨리 줄 때 엔진이 맞아도 어긋난다(FQS-F4-01 · 1.5초 묵은 값과 비교해 4 차이). 비교할 점이 없으면 null
 */
export function HP싱크(실HP: readonly (readonly [number, number])[], 시HP: readonly (readonly [number, number])[], 처음HP: number, 첫출현초: number, 끝초: number): { 싱크: number; 틀린초: number[]; 점: number } | null {
  const 표본: number[] = [];
  for (let t = Math.max(0, 첫출현초); t < 끝초; t += 규칙확인값.간격초) 표본.push(t);
  if (표본.length === 0) return null;
  // 실제 값은 그 시각 앞뒤 여유초 안의 값 가운데 시뮬과 가장 가까운 것으로 본다(계단이라 창 시작 값과 창 안에서 바뀐 값만 보면 된다)
  const 맞나 = (t: number): boolean => {
    const [g, 여] = [격자초(t), 규칙확인값.여유초];
    const 시 = 계단값(시HP, g, 처음HP);
    const 실들 = [계단값(실HP, g - 여, 처음HP), ...실HP.filter(([s]) => s > g - 여 && s <= g + 여).map(([, x]) => Math.max(0, x))];
    return 실들.some((x) => Math.abs(x - 시) <= 처음HP * 규칙확인값.허용);
  };
  const 틀린초 = 표본.filter((t) => !맞나(t));
  return { 싱크: 둥((표본.length - 틀린초.length) / 표본.length), 틀린초, 점: 표본.length };
}

/** 문턱 미만인 맵 글 — 검사 명령(싱크) 출력과 설계 세션에 되묻는 글이 같이 쓴다. 미만이 아니거나 재지 못했으면 빈 목록 */
export const 모자란글 = (맵: string, x: 싱크결과 | { 왜: string }): string[] =>
  '싱크' in x && x.싱크 < 규칙확인값.문턱 ? [`${맵} ${Math.round(x.싱크 * 100)}%(어긋난 구간 ${x.어긋남}${x.자리 === undefined ? '' : ` · 어긋난 자리 ${x.자리}`})`] : [];
