// fun QA 시뮬 설계서 — AI 가 쓴 funqa-sim/설계.json 을 읽고, 숫자마다 지도 근거가 있는지 보고(입력 검사), 맵마다 시뮬 모델을 만든다 (도메인/게임-플레이 "fun QA 작성" "엔진 설계" · "검사 넷" ① · 결정 47)
import { existsSync, readFileSync, readdirSync, realpathSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';

import { type 모델, 입력읽기 } from '@platform/kit/gameplay';

import type { 지도줄 } from './authoring-game-find.js';
import { 심기지도읽기 } from './authoring-game-nav-file.js';
import { 규칙빠짐 } from './authoring-game-sim-plan.js';

export const 설계폴더 = 'funqa-sim';
export const 설계파일 = (자료: string): string => join(자료, 설계폴더, '설계.json');
/** 에이전트가 작성 요청 params 에서 옮겨 둔 선택 — AI 의 자기 검사 명령도 같은 범위를 본다 */
export const 선택파일 = (자료: string): string => join(자료, 설계폴더, '선택.json');

type 근거 = { 근거: string[] };
export interface 캐릭터설계 extends 근거 {
  이름: string;
  걷기속도: number;
  공격: { 사거리: number; 공격력: number; 간격: number };
  /** 키우기 값 배율 — 싸게 키우는 캐릭터(CAT 캣피 0.8). 실제로 내는 값은 세계 코드가 센다 */
  값배?: number;
  /** 캐릭터마다 다른 체력 — 모델 팀(m.팀[k].체력)으로 세계 코드에 넘긴다. 첫 캐릭터 체력은 모델 캐릭터 체력도 된다 */
  체력?: number;
  /** 이 캐릭터만 쓰는 스킬 — 모델 아이템으로 넣고, 다른 캐릭터 작전에서는 뺀다(캐릭터 아닌 공용 아이템은 시뮬 입력 아이템) */
  스킬들?: 스킬설계[];
}
/** 모델 아이템과 같은 형태 — 쿨타임은 재사용 초, 범위 0 이면 한 대상 */
export interface 스킬설계 extends 근거 { 이름: string; 쿨타임: number; 사거리: number; 범위: number; 피해: number; 기절?: number; 개수?: number }
export interface 설치물레벨 { 값: number; 사거리: number; 공격력: number; 간격: number; 타깃수?: number; 범위?: number; 둔화?: { 배율: number; 초: number }; 유지없음?: boolean }
export interface 설치물설계 extends 근거 { 이름: string; 자라는초?: number; 유지?: unknown; 레벨: 설치물레벨[] }
/**
 * 지도에 적힌 틀린 값 하나 — 키 줄들의 글에서 앞 조각을 뒤 조각으로 대체한다("공격 간격 4" → "공격 간격 8.3"). 조각의 마지막 숫자가 값이다.
 * 식은 근거에서 읽은 숫자로 신규 값을 내는 계산이다("8 + 0.3"). 검사는 authoring-funqa-map.ts
 */
export interface 지도수정 { 필드: string; 키: string[]; 앞: string; 뒤: string; 식: string; 근거: string[] }
export interface 설계 {
  /** 맵 키 → 자료 폴더 기준 시뮬 입력 파일(game-calc/…) */
  맵들: Record<string, string>;
  /** 자료 폴더 기준 세계 코드 파일 — 여러 캐릭터면 캐릭터(번호) 함수가 있어야 한다 */
  세계: string;
  캐릭터들: 캐릭터설계[];
  /** 설치물이 없는 게임(액션 게임 보스전)이면 [] — 그때 캐릭터당설치물 · 자리후보반경 · 심기 지도를 묻지 않는다(개선안 4) */
  설치물들: 설치물설계[];
  /** 캐릭터 하나가 고를 수 있는 설치물 종류 수. 설치물이 있을 때만 */
  캐릭터당설치물?: number;
  /** 시뮬 입력의 적 값을 덮는다 — 처치 보상 · 끝 도달 피해(초당) */
  적덮기?: 근거 & { 보상?: number; 끝초당피해?: number };
  /** 심기 지도의 심을 수 있는 칸 가운데 길에서 이 거리 안만 설치 자리 후보로 쓴다. 설치물이 있을 때만 */
  자리후보반경?: number;
  /** 지도에 없어 정한 값 — 리포트 주의에 그대로 실린다 */
  가정: string[];
  /** 게임 코드 · 값 파일로 확인해 보니 지도가 틀린 값 — 에이전트가 DB 지도 줄을 업데이트한다(결정 49) */
  지도수정?: 지도수정[];
  /** 지도의 규칙성 줄 키 → 시뮬 어디에 넣었나, 또는 왜 작전에 필요 없나(규칙종류 · 규칙커버걸림) */
  규칙커버: Record<string, string>;
  /** 맵 키 → 게임이 웨이브마다 적을 내보내는 표. 값 파일의 출현 값과 게임 코드의 출현 순서로 계산한다. 시뮬 세계 코드를 실행해 나온 것과 비교한다(authoring-funqa-check.ts 출현걸림) */
  출현: Record<string, 출현표>;
}
/** 초 — 그 웨이브의 첫 적이 나온 때부터 마지막 적이 나온 때까지 */
export interface 출현표 extends 근거 { 웨이브: { 마릿수: number; 초: number }[] }
export interface 선택 { maps: string[]; players: number[] }

const 객체 = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const 양수 = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0;
const 영이상 = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const 근거형태 = /^(값파일|빌드 데이터):\S/;

/** 자료 폴더 밖 · 링크 탈출 경로를 막는다 — AI 가 쓴 경로라서 */
export function 자료안(자료: string, 상대: string): string | null {
  try {
    const 진짜 = realpathSync(resolve(자료, 상대));
    return 진짜.startsWith(realpathSync(자료) + sep) ? 진짜 : null;
  } catch {
    return null;
  }
}

export function 읽기<T>(파일: string): T | null {
  try {
    return JSON.parse(readFileSync(파일, 'utf8')) as T;
  } catch {
    return null;
  }
}

/**
 * 입력 검사(검사 넷 ①) — 틀린 곳 글 목록. 빈 목록이면 Pass.
 * 숫자 묶음마다 근거가 있고 근거의 지도 키가 지도에 있어야 한다(값 파일 · 빌드 데이터 경로는 그 형태만 본다). 선택한 맵마다 시뮬 입력 · 심기 지도가 있어야 한다
 */
export function 입력걸림(자료: string, 설: unknown, 지도키들: ReadonlySet<string>, 고른: 선택, 출현도 = true): string[] {
  const 틀림: string[] = [];
  const s = 객체(설);
  const 근거보기 = (무엇: string, v: unknown): void => {
    const 들 = Array.isArray(객체(v).근거) ? (객체(v).근거 as unknown[]) : [];
    if (들.length === 0) 틀림.push(`${무엇}: 근거가 없다 — 지도 키나 "값파일:<종류>#<칸>" · "빌드 데이터:<타입>#<필드>" 를 단다. 지도에 없는 값이면 가정 에 적고 근거에 그 값을 정한 지도 ask: 줄을 단다`);
    for (const g of 들) if (typeof g !== 'string' || (!지도키들.has(g) && !근거형태.test(g))) 틀림.push(`${무엇}: 근거 ${JSON.stringify(g)} 가 지도에 없다`);
  };
  const 캐들 = Array.isArray(s.캐릭터들) ? (s.캐릭터들 as unknown[]) : [];
  if (캐들.length === 0) 틀림.push('캐릭터들 이 비었다');
  for (const [i, c0] of 캐들.entries()) {
    const c = 객체(c0);
    const 이름 = typeof c.이름 === 'string' && c.이름 !== '' ? c.이름 : `캐릭터 ${i + 1}`;
    const 공 = 객체(c.공격);
    if (!양수(c.걷기속도) || !양수(공.사거리) || !영이상(공.공격력) || !양수(공.간격)) 틀림.push(`캐릭터 ${이름}: 걷기속도 · 공격(사거리 · 공격력 · 간격)이 양수여야 한다`);
    if (c.값배 !== undefined && !양수(c.값배)) 틀림.push(`캐릭터 ${이름}: 값배 는 양수다`);
    if (c.체력 !== undefined && !양수(c.체력)) 틀림.push(`캐릭터 ${이름}: 체력 은 양수다`);
    근거보기(`캐릭터 ${이름}`, c);
    for (const k0 of Array.isArray(c.스킬들) ? (c.스킬들 as unknown[]) : []) {
      const k = 객체(k0);
      const 스 = `캐릭터 ${이름} 스킬 ${typeof k.이름 === 'string' && k.이름 !== '' ? k.이름 : '이름 없음'}`;
      if (typeof k.이름 !== 'string' || k.이름 === '' || !양수(k.쿨타임) || !양수(k.사거리) || !영이상(k.범위) || !영이상(k.피해)) 틀림.push(`${스}: 이름 · 쿨타임 · 사거리는 양수, 범위 · 피해는 0 이상이다`);
      근거보기(스, k);
    }
  }
  const 설치들 = Array.isArray(s.설치물들) ? (s.설치물들 as unknown[]) : [];
  if (!Array.isArray(s.설치물들)) 틀림.push('설치물들 은 목록이다(설치물이 없는 게임이면 [])');
  else if (설치들.length === 0 && 설치물게임(시뮬입력들(자료))) 틀림.push('설치물들 이 비었다 — game-calc 시뮬 입력에 설치물종류가 있는 게임이다. 플레이어가 놓을 수 있는 설치물을 모두 적는다');
  for (const [i, t0] of 설치들.entries()) {
    const t = 객체(t0);
    const 이름 = typeof t.이름 === 'string' && t.이름 !== '' ? t.이름 : `설치물 ${i + 1}`;
    const 레벨 = Array.isArray(t.레벨) ? (t.레벨 as unknown[]).map(객체) : [];
    if (레벨.length === 0 || 레벨.some((l) => !영이상(l.값) || !양수(l.사거리) || !영이상(l.공격력) || !양수(l.간격))) 틀림.push(`설치물 ${이름}: 레벨마다 값 · 사거리 · 공격력 · 간격이 있어야 한다`);
    근거보기(`설치물 ${이름}`, t);
  }
  const 몇 = s.캐릭터당설치물;
  if (설치들.length > 0 && (typeof 몇 !== 'number' || !Number.isInteger(몇) || 몇 < 1 || 몇 > 설치들.length)) 틀림.push(`캐릭터당설치물 은 1~${설치들.length} 사이 정수다`);
  if (s.적덮기 !== undefined) 근거보기('적덮기', s.적덮기);
  if (설치들.length > 0 && !양수(s.자리후보반경)) 틀림.push('자리후보반경 은 양수다');
  if (!Array.isArray(s.가정) || s.가정.some((x) => typeof x !== 'string')) 틀림.push('가정 은 글 목록이다(없으면 [])');
  const 세계 = typeof s.세계 === 'string' ? 자료안(자료, s.세계) : null;
  if (세계 === null || !existsSync(세계)) 틀림.push(`세계 코드 파일 ${JSON.stringify(s.세계)} 가 자료 폴더에 없다`);
  const 맵들 = 객체(s.맵들);
  for (const 맵 of 고른.maps) {
    const 파일 = typeof 맵들[맵] === 'string' ? 자료안(자료, 맵들[맵] as string) : null;
    const 입력 = 파일 === null ? null : 읽기<{ 곳?: unknown }>(파일);
    if (입력 === null) 틀림.push(`맵 ${맵}: 맵들 에 시뮬 입력 파일(game-calc/…)이 없거나 못 읽는다`);
    else if (입력.곳 !== 맵) 틀림.push(`맵 ${맵}: 시뮬 입력의 곳 이 ${JSON.stringify(입력.곳)} 다 — 그 맵 파일을 단다`);
    if (설치들.length > 0 && 심기지도읽기(자료, 맵) === null) 틀림.push(`맵 ${맵}: 심기 지도(game-nav/*-심기지도.json)가 없다 — 앞 게임 기능 작성이 남긴 파일을 확인한다`);
    if (!출현도) continue;
    const 표 = 객체(객체(s.출현)[맵]);
    const 웨이브들 = Array.isArray(표.웨이브) ? (표.웨이브 as unknown[]).map(객체) : [];
    if (웨이브들.length === 0 || 웨이브들.some((w) => !Number.isInteger(w.마릿수) || (w.마릿수 as number) < 1 || !영이상(w.초))) 틀림.push(`맵 ${맵}: 출현 에 웨이브마다 { 마릿수(1 이상 정수), 초(첫 적부터 마지막 적까지) } 표가 있어야 한다 — 값 파일의 출현 값과 게임 코드의 출현 순서로 계산한다`);
    else 근거보기(`출현 ${맵}`, 표);
  }
  return 틀림;
}

/** fun QA 가 시뮬에 넣었는지 묻는 지도 줄 종류 — 승패를 바꾸는 규칙성 줄. 데이터 · 계산 줄은 지도 비교가, 화면 · 이기는 법 줄은 작전이 본다 */
export const 규칙종류: ReadonlySet<string> = new Set(['RULE', 'GOAL', 'BEHAVIOR', 'TIME', 'GROWTH', 'INPUT', 'MULTI', 'MATCH', 'BOUND', 'FLOW']);

/** 규칙 줄 확인 — 선택한 맵에 걸리는 규칙성 줄마다 규칙커버 에 한 줄이 있어야 한다. 달리기 · 폭탄 쿨타임이 지도에 있는데 시뮬에서 빠져도 통과했다(#16839) */
export function 규칙커버걸림(설: unknown, 줄들: readonly 지도줄[], 고른: 선택): string[] {
  const 커버 = 객체(설).규칙커버;
  const 빠짐 = [...new Set(고른.maps.flatMap((맵) => 규칙빠짐({ 곳: 맵, 규칙커버: 커버 }, 줄들, 규칙종류)))];
  return 빠짐.length === 0 ? [] : [`규칙커버 에 지도 줄 ${빠짐.length}개가 없다 — 줄마다 "시뮬 어디에 넣었나" 또는 "왜 작전에 필요 없나" 를 한 줄 적는다: ${빠짐.join(' · ')}`];
}

/** 설계 세션 전에 본다 — 선택한 맵 가운데 시뮬 입력(game-calc/*.json 의 곳)이 없거나, 설치물이 있는 게임인데 심기 지도가 없는 맵. 있으면 세션을 띄워도 설계를 못 쓴다 */
export function 파일없는맵(자료: string, 맵들: readonly string[]): string[] {
  const 입력들 = 시뮬입력들(자료);
  const 곳들 = new Set(입력들.map((x) => x.곳));
  const 심는게임 = 설치물게임(입력들);
  return 맵들.filter((m) => !곳들.has(m) || (심는게임 && 심기지도읽기(자료, m) === null));
}

/** game-calc 의 시뮬 입력 전부. 폴더가 없으면 [] */
function 시뮬입력들(자료: string): { 곳?: unknown; 설치물종류?: unknown }[] {
  let 이름들: string[] = [];
  try {
    이름들 = readdirSync(join(자료, 'game-calc')).filter((f) => f.endsWith('.json'));
  } catch {
    // 폴더가 없으면 모든 맵이 없다
  }
  return 이름들.flatMap((f) => 읽기<{ 곳?: unknown; 설치물종류?: unknown }>(join(자료, 'game-calc', f)) ?? []);
}
/** 설치물이 있는 게임인가 — 맵 파일 하나가 아니라 게임으로 본다. 한 맵 파일에 설치물종류가 빠졌어도 다른 맵에 있으면 디펜스 게임이다 */
const 설치물게임 = (입력들: readonly { 설치물종류?: unknown }[]): boolean => 입력들.some((x) => Array.isArray(x.설치물종류) && x.설치물종류.length > 0);

const 선분거리 = (p: readonly number[], a: readonly number[], b: readonly number[]): number => {
  const dx = b[0]! - a[0]!;
  const dz = b[1]! - a[1]!;
  const L = dx * dx + dz * dz;
  const t = L === 0 ? 0 : Math.max(0, Math.min(1, ((p[0]! - a[0]!) * dx + (p[1]! - a[1]!) * dz) / L));
  return Math.hypot(p[0]! - a[0]! - t * dx, p[1]! - a[1]! - t * dz);
};

/** 심기 지도의 심을 수 있는 칸 가운데 길에서 반경 안 · 지킬것 바로 옆이 아닌 칸의 가운데 */
export function 설치자리(자료: string, 맵: string, 길: Record<string, readonly (readonly number[])[]>, 지킬것: readonly number[], 반경: number): [number, number][] {
  const 지도 = 심기지도읽기(자료, 맵);
  if (지도 === null) return [];
  const 길들 = Object.values(길);
  return 지도.칸들
    .filter(([, , 됨]) => 됨)
    .map(([i, j]): [number, number] => [(i + 0.5) * 지도.칸크기, (j + 0.5) * 지도.칸크기])
    .filter((q) => Math.hypot(q[0] - 지킬것[0]!, q[1] - 지킬것[1]!) > 1.5 && 길들.some((g) => g.some((a, k) => k > 0 && 선분거리(q, g[k - 1]!, a) <= 반경)));
}

/** 설치물 발사 간격을 배 로 나눈다 — 한 방에 죽는 적 앞에서는 피해 배수가 소용없어 간격을 줄인다(요구 전력). 설치물이 없는 게임은 모델만들기가 아이템 재사용 시간 · 첫 캐릭터 공격 간격을 나눈다 */
const 설치물입력 = (t: 설치물설계, 배: number) => ({ 이름: t.이름, 자라는초: t.자라는초 ?? 0, ...(t.유지 === undefined ? {} : { 유지: t.유지 }), 레벨: t.레벨.map((l) => ({ ...l, 간격: l.간격 / 배 })) });

/** 캐릭터가 못 쓰는 스킬 이름 — 다른 캐릭터에게만 있는 스킬. 작전 탐색이 이 이름의 아이템 규칙을 그 캐릭터 정책에서 뺀다 */
export function 남의스킬(설: 설계, 캐릭터: string): Set<string> {
  const 내것 = new Set(설.캐릭터들.find((c) => c.이름 === 캐릭터)?.스킬들?.map((k) => k.이름) ?? []);
  return new Set(설.캐릭터들.flatMap((c) => c.스킬들 ?? []).map((k) => k.이름).filter((x) => !내것.has(x)));
}

/** 맵 하나의 시뮬 모델 — 시뮬 입력에 설계의 설치물 · 첫 캐릭터 · 캐릭터 스킬 · 적 덮기 · 설치 자리 · 세계 코드를 얹는다. 정책은 캐릭터마다 탐색이 넣는다 */
export function 모델만들기(자료: string, 설: 설계, 맵: string, 세계글: string, 배 = 1): 모델 {
  const 파일 = 읽기<Record<string, unknown>>(자료안(자료, 설.맵들[맵] ?? '') ?? '');
  if (파일 === null) throw new Error(`${맵}: 시뮬 입력을 못 읽었다`);
  const 덮 = 설.적덮기;
  const 적종류 = (Array.isArray(파일.적종류) ? 파일.적종류 : []).map((e) => ({ ...객체(e), ...(덮?.보상 === undefined ? {} : { 보상: 덮.보상 }), ...(덮?.끝초당피해 === undefined ? {} : { 끝초당피해: 덮.끝초당피해 }) }));
  const 첫 = 설.캐릭터들[0]!;
  // 설치물이 없는 게임의 요구 전력은 캐릭터 공격 · 스킬 · 아이템을 빠르게 한다(2026-12-18 사용자 "공격 속도로 잼")
  const 손배 = 설.설치물들.length === 0 ? 배 : 1;
  const 길 = 객체(파일.길) as Record<string, number[][]>;
  const 지킬것 = (객체(파일.지킬것).자리 as number[] | undefined) ?? [0, 0];
  const 입력 = {
    ...파일, 적종류, 세계: undefined, 세계글, 재현: undefined, 맞추기: undefined,
    자리후보: 설.설치물들.length === 0 ? [] : 설치자리(자료, 맵, 길, 지킬것, 설.자리후보반경 ?? 0),
    정책들: [[{ 조건: [], 행동: { 무엇: '이동', 대상: '지킬것' } }]], 문턱후보: {},
    설치물종류: 설.설치물들.map((t) => 설치물입력(t, 배)),
    캐릭터: { ...객체(파일.캐릭터), 걷기속도: 첫.걷기속도, 공격: { ...첫.공격, 간격: 첫.공격.간격 / 손배 }, ...(첫.체력 === undefined ? {} : { 체력: 첫.체력 }) },
    // 같은 스킬을 가진 캐릭터가 둘이면 하나로 — 캐릭터마다 쿨타임을 나누는 일은 세계 코드 캐릭터(번호)가 한다
    아이템: [...new Map([...(Array.isArray(파일.아이템) ? 파일.아이템 : []).map((x) => [String(객체(x).이름), x] as const), ...설.캐릭터들.flatMap((c) => c.스킬들 ?? []).map(({ 근거: _근거, ...k }) => [k.이름, k] as const)]).values()].map((x) => ({ ...객체(x), 쿨타임: Number(객체(x).쿨타임) / 손배 })),
  };
  const m = 입력읽기(입력);
  if ('틀림' in m) throw new Error(`${맵}: 시뮬 모델을 못 만들었다 — ${m.틀림}`);
  return m;
}
