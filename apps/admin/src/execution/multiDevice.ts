// 정식 실행을 디바이스 n대로 나눌 준비 — 선택한 디바이스 · 대수 정하기 · 묶음 · 묶음마다 계정 · 멀티 디바이스 케이스의 두 계정 검사 (도메인/실행 §3.2 "멀티 디바이스 실행")
// 묶기 · 줄시간은 작성과 같은 코드(catalog/devicePlan.ts)다. 담기는 디스패처가 잡힌 대수로 한다

import type { Platform } from '@platform/kit';
import { 계정칸, 기본역할, type 역할계정 } from '@platform/kit/accounts';
import type { PoolClient } from 'pg';

import { 동시계정번호, 일회용역할 } from '../../../../scripts/authoring-roles.js';
import { type 계획줄, 묶기, 줄시간 } from '../catalog/devicePlan.js';
import { 시리얼 } from '../perf/devices.js';

import type { CaseRow } from './runExec.js';
import { 저장값을채운다 } from './savedInput.js';
import type { PendingItem, RunItemInput } from './store.js';

export const 최대대수 = 20;

/** android 항목에 붙는 나누기 표시 — 디스패처가 이것으로 디바이스 자리를 정한다. 대수가 1 이면 안 붙는다 */
export interface 나눔표 {
  대수: number;
  /** 보통 묶음 번호와 그 묶음의 어림 시간(ms). 혼자 · 멀티 줄은 없다 */
  묶음?: number;
  시간?: number;
  /** 일반 회원 · 일회용 · "일반 회원 N" 밖의 역할을 쓰는 줄 — 다른 묶음이 끝난 뒤 한 대 · 원래 계정으로 돈다 */
  혼자?: true;
  /** devices: 2 케이스 — 다른 묶음이 끝난 뒤 디바이스 두 대로 돈다 */
  멀티?: true;
  /** 실행을 만들 때 정한 미실행 까닭 — 러너에 안 보내고 닫는다 */
  닫을까닭?: string;
}

/**
 * 요청의 devices(실행 창에서 선택한 Device VISION serial)를 대수와 선택 목록으로. 안 오면 선택 없이 1대 · 멀티 디바이스 케이스가 들면 2대다.
 * 빈 목록 · 20대 넘음 · serial 형식이 아님 · 중복이면 'RANGE', 멀티 디바이스 케이스가 들었는데 1대면 'MIN_2'. VISION 에 있는지는 안 본다 — 실행할 때 못 할당하면 그 까닭으로 닫는다
 */
export function 디바이스정하기(요청: unknown, 멀티: boolean): { 대수: number; 고른: string[] } | 'RANGE' | 'MIN_2' {
  if (요청 === undefined) return { 대수: 멀티 ? 2 : 1, 고른: [] };
  const 좋다 = Array.isArray(요청) && 요청.length > 0 && 요청.length <= 최대대수 && 요청.every((s) => typeof s === 'string' && 시리얼.test(s)) && new Set(요청).size === 요청.length;
  if (!좋다) return 'RANGE';
  const 고른 = 요청 as string[];
  return 멀티 && 고른.length < 2 ? 'MIN_2' : { 대수: 고른.length, 고른 };
}

/**
 * 자동 실행이 디바이스 1대로 멀티 디바이스 케이스를 만나면 뺄 항목. 그 케이스와 그 케이스가 든 프로시저의 케이스 전부다(프로시저는 같이 돈다).
 * 정기 실행 세트를 1대로 저장한 뒤 "전체" 줄에 멀티 디바이스 케이스가 추가된 날에도 나머지 케이스는 실행되게 한다 (도메인/정기실행 §3.16 "디바이스는 세트 하나에 한 묶음이다")
 */
export function 멀티를뺀다<T extends RunItemInput>(items: T[], cases: ReadonlyMap<string, Pick<CaseRow, 'devices' | 'proc_id'>>): { 남은: T[]; 뺀수: number } {
  const 멀티인가 = (i: RunItemInput) => i.platforms.includes('android') && cases.get(i.tcId)?.devices === 2;
  const 뺄프로시저 = new Set(items.filter(멀티인가).flatMap((i) => cases.get(i.tcId)?.proc_id ?? []));
  const 뺄 = (i: RunItemInput) => {
    const 번호 = cases.get(i.tcId)?.proc_id ?? null;
    return 멀티인가(i) || (번호 !== null && 뺄프로시저.has(번호));
  };
  return { 남은: items.filter((i) => !뺄(i)), 뺀수: new Set(items.filter(뺄).map((i) => i.tcId)).size };
}

type 칸꼬리표 = { secret?: unknown; account?: unknown };
const 객체인가 = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const 스키마칸들 = (schema: unknown): Record<string, 칸꼬리표> =>
  객체인가(schema) && 객체인가(schema.properties) ? Object.fromEntries(Object.entries(schema.properties).map(([k, v]) => [k, 객체인가(v) ? v : {}])) : {};
const 계정자리들 = (schema: unknown) =>
  Object.entries(스키마칸들(schema)).flatMap(([이름, 꼬리표]) => {
    const 자리 = 계정칸(이름, 꼬리표);
    return 자리 === null ? [] : [{ 이름, ...자리 }];
  });

/** 줄(프로시저면 프로시저, 아니면 케이스) 하나 — 묶기 · 계정의 단위다 */
export interface 줄정보 {
  열쇠: string;
  계획: Omit<계획줄, 'id'> | null;
  /** 일반 회원 계정 칸을 쓴다 — 그 묶음에 계정 하나가 붙는다 */
  회원칸: boolean;
  혼자: boolean;
  멀티: boolean;
}

type 나눌케이스 = Pick<CaseRow, 'tc_id' | 'proc_id' | 'devices' | 'plan_reads' | 'plan_writes' | 'plan_seed' | 'param_schema'>;
export const 줄열쇠 = (c: Pick<CaseRow, 'tc_id' | 'proc_id'>): string => c.proc_id ?? c.tc_id;

/** android 케이스들을 줄로 모은다 — 처음 나온 차례다. 프로시저 안 케이스는 그 프로시저 줄 값을 같이 든다 (카탈로그 §3.1 "멀티 디바이스 · 나누기 계획") */
export function 줄정보들(케이스들: readonly 나눌케이스[]): 줄정보[] {
  const 줄들 = new Map<string, 줄정보>();
  for (const c of 케이스들) {
    const 역할들 = 계정자리들(c.param_schema).map((x) => x.role);
    const 앞 = 줄들.get(줄열쇠(c)) ?? {
      열쇠: 줄열쇠(c),
      계획: c.plan_reads === null ? null : { reads: c.plan_reads, writes: c.plan_writes ?? [], seed: c.plan_seed === true },
      회원칸: false,
      혼자: false,
      멀티: false,
    };
    앞.회원칸 ||= 역할들.includes(기본역할);
    // 서버 전체를 바꿀 수 있는 역할(관리자 같은)이다 — 작성 돌려 보기의 혼자도나 와 같은 규칙 (작성 §3.6 "묶기 · 배정 규칙" 3).
    // 멀티 디바이스 케이스가 아닌데 "일반 회원 N" 을 쓰는 줄도 혼자 돈다 — 그 계정을 받은 묶음과 나란히 돌면 한 계정이 두 디바이스에 접속한다
    앞.혼자 ||= 역할들.some((r) => r !== 기본역할 && !일회용역할.test(r));
    앞.멀티 ||= c.devices === 2;
    줄들.set(앞.열쇠, 앞);
  }
  return [...줄들.values()];
}

/** 열쇠 → 묶음 번호와 계정 차례(0 이 원래 일반 회원). 혼자 · 멀티 줄은 둘 다 없다 */
export interface 나눈것 {
  묶음: Map<string, number>;
  계정: Map<string, number>;
  묶음수: number;
}

/**
 * 묶기 규칙 1 · 2 · 5 로 묶고 일반 회원 계정 칸을 쓰는 묶음마다 계정을 하나 준다. 시드 묶음은 원래 계정이고 나머지는 남은 계정을 차례로 받는다.
 * 계정이 묶음보다 적으면 같은 계정을 받은 묶음끼리 한 묶음으로 합친다 — 같은 계정으로 나란히 돌지 않게 해 "계정 수까지만 나란히 돈다"를 지킨다 (작성 §3.6 "묶기 · 배정 규칙" 6 · 8)
 */
export function 나누기(줄들: readonly 줄정보[], 계정수: number): 나눈것 {
  const 보통 = 줄들.filter((z) => !z.멀티 && !z.혼자);
  const 묶음들 = 묶기(
    보통.flatMap((z) => (z.계획 === null ? [] : [{ id: z.열쇠, ...z.계획 }])),
    보통.filter((z) => z.계획 === null).map((z) => z.열쇠),
  );
  const 회원칸 = new Set(보통.filter((z) => z.회원칸).map((z) => z.열쇠));
  const 계정씀 = (ids: string[]): boolean => ids.some((id) => 회원칸.has(id));
  const 시드있나 = 묶음들.some((m) => m.seed && 계정씀(m.ids));
  const 남은계정 = Array.from({ length: 계정수 }, (_, k) => k).filter((k) => !시드있나 || k > 0);
  if (남은계정.length === 0) 남은계정.push(0);

  const 묶음 = new Map<string, number>();
  const 계정 = new Map<string, number>();
  const 계정의묶음 = new Map<number, number>();
  let 다음계정 = 0;
  let 묶음수 = 0;
  for (const m of 묶음들) {
    if (!계정씀(m.ids)) {
      for (const id of m.ids) 묶음.set(id, 묶음수);
      묶음수 += 1;
      continue;
    }
    const k = m.seed ? 0 : 남은계정[다음계정++ % 남은계정.length]!;
    const 번호 = 계정의묶음.get(k) ?? 묶음수;
    if (번호 === 묶음수) {
      계정의묶음.set(k, 번호);
      묶음수 += 1;
    }
    for (const id of m.ids) {
      묶음.set(id, 번호);
      계정.set(id, k);
    }
  }
  return { 묶음, 계정, 묶음수 };
}

const 찬계정 = (a: 역할계정): boolean => (a.loginId ?? '') !== '' && (a.loginPassword ?? '') !== '';

/**
 * 계정 차례마다 채울 계정 목록 — 0 은 대상 서버 줄 그대로, k 는 일반 회원 자리에 k 번째 "일반 회원 N" 계정을 넣은 것.
 * 아이디 · 비밀번호가 다 있고 앞에서 고른 계정과 아이디가 다를 때만 쓴다. 원래 일반 회원이 없으면 하나뿐이다 (작성 돌려 보기 계정번호들 · 묶음계정글과 같은 규칙)
 */
export function 계정목록들(계정들: readonly 역할계정[]): 역할계정[][] {
  const 원래 = 계정들.find((a) => a.role === 기본역할 && 찬계정(a));
  if (원래 === undefined) return [[...계정들]];
  const 본아이디 = new Set([원래.loginId]);
  const 목록 = [[...계정들]];
  const 덤들 = 계정들.flatMap((a) => (찬계정(a) && 동시계정번호(a.role) !== null ? [{ a, n: 동시계정번호(a.role)! }] : [])).sort((l, r) => l.n - r.n);
  for (const { a } of 덤들) {
    if (본아이디.has(a.loginId)) continue;
    본아이디.add(a.loginId);
    목록.push([{ ...a, role: 기본역할 }, ...계정들.filter((x) => x.role !== 기본역할)]);
  }
  return 목록;
}

/**
 * 멀티 디바이스 케이스의 계정 칸을 채운 값으로 본다 — 한 역할이라도 칸이 비었으면 그 역할이 대상 서버에 없는 것이고, 두 역할의 아이디가 같으면 한 계정이 두 디바이스에 접속한다.
 * 그때 닫을 까닭, 괜찮으면 null (실행 §3.2 "멀티 디바이스 케이스")
 */
export function 멀티계정까닭(schema: unknown, params: Record<string, unknown>): string | null {
  const 역할들 = new Map<string, { 빈칸: boolean; 아이디?: string }>();
  for (const 자리 of 계정자리들(schema)) {
    const 값 = params[자리.이름];
    const 찬 = typeof 값 === 'string' && 값 !== '';
    const 앞 = 역할들.get(자리.role) ?? { 빈칸: false };
    역할들.set(자리.role, { 빈칸: 앞.빈칸 || !찬, ...(자리.칸 === 'loginId' && 찬 ? { 아이디: 값 } : 앞.아이디 === undefined ? {} : { 아이디: 앞.아이디 }) });
  }
  for (const [역할, x] of 역할들) if (x.빈칸) return `멀티 디바이스 케이스의 ${역할} 계정이 대상 서버에 등록되어 있지 않습니다`;
  const 아이디들 = [...역할들.values()].flatMap((x) => (x.아이디 === undefined ? [] : [x.아이디]));
  return new Set(아이디들).size < 아이디들.length ? '멀티 디바이스 케이스의 두 계정 아이디가 같습니다' : null;
}

type 질의 = Pick<PoolClient, 'query'>;
const android인가 = (item: { platforms: readonly Platform[] }): boolean => item.platforms.includes('android');

/** 실행 하나의 나누기 — 대수가 2 이상일 때만 만든다. 대수가 1 이면 지금처럼 한 대에서 원래 계정으로 차례로 돈다 */
export interface 실행나눔 {
  대수: number;
  줄들: Map<string, 줄정보>;
  나눈것: 나눈것;
  계정목록: 역할계정[][];
}

export function 실행나누기(대수: number, items: readonly RunItemInput[], cases: ReadonlyMap<string, CaseRow>, 계정들: readonly 역할계정[]): 실행나눔 | null {
  if (대수 < 2) return null;
  const 줄들 = 줄정보들(items.filter(android인가).map((i) => cases.get(i.tcId)!));
  const 계정목록 = 계정목록들(계정들);
  return { 대수, 줄들: new Map(줄들.map((z) => [z.열쇠, z])), 나눈것: 나누기(줄들, 계정목록.length), 계정목록 };
}

/**
 * 저장값 · 계정을 채운다 — 나누기가 있으면 android 항목은 그 줄 묶음의 계정으로 채운다. 차례는 요청 값 → 저장값 → 계정 그대로다 (실행 §3.2 "계정 박제").
 * 멀티 디바이스 케이스는 갈아 넣지 않는다 — 선언한 두 역할 그대로다
 */
export async function 묶음계정으로채운다(
  client: 질의,
  items: RunItemInput[],
  cases: Map<string, CaseRow>,
  계정들: readonly 역할계정[],
  나눔: 실행나눔 | null,
): Promise<RunItemInput[]> {
  if (나눔 === null) return 저장값을채운다(client, items, cases, 계정들);
  const 차례 = items.map((item) => (android인가(item) ? (나눔.나눈것.계정.get(줄열쇠(cases.get(item.tcId)!)) ?? 0) : 0));
  const 채운 = new Array<RunItemInput>(items.length);
  for (const k of new Set(차례)) {
    const 자리들 = 차례.flatMap((x, i) => (x === k ? [i] : []));
    const 채운것 = await 저장값을채운다(client, 자리들.map((i) => items[i]!), cases, 나눔.계정목록[k]!);
    자리들.forEach((i, j) => (채운[i] = 채운것[j]!));
  }
  return 채운;
}

/**
 * 줄마다 지난 시간(ms) — 케이스마다 가장 최근에 판정까지 간 android 항목의 duration_ms 합에 회차를 곱한다. 모르는 케이스가 있으면 그 줄은 어림이다(줄시간).
 * finished_at - started_at 은 줄에서 기다린 시간까지 들어 duration_ms 를 쓴다 (작성 §3.6 "묶기 · 배정 규칙" 7)
 */
async function 줄시간들(client: 질의, 케이스들: readonly Pick<CaseRow, 'tc_id' | 'proc_id'>[], repeat: number): Promise<Map<string, number>> {
  const r = await client.query<{ tc_id: string; duration_ms: number }>(
    `SELECT DISTINCT ON (tc_id) tc_id, duration_ms FROM run_item
      WHERE tc_id = ANY($1::text[]) AND platform = 'android' AND status IN ('PASS', 'FAIL') AND duration_ms > 0
      ORDER BY tc_id, started_at DESC`,
    [케이스들.map((c) => c.tc_id)],
  );
  const 지난 = new Map(r.rows.map((x) => [x.tc_id, Number(x.duration_ms)]));
  const 줄 = new Map<string, { id: string; 케이스수: number; ms: number | null }>();
  for (const c of 케이스들) {
    const 앞 = 줄.get(줄열쇠(c)) ?? { id: 줄열쇠(c), 케이스수: 0, ms: 0 };
    const ms = 지난.get(c.tc_id);
    줄.set(앞.id, { id: 앞.id, 케이스수: 앞.케이스수 + repeat, ms: 앞.ms === null || ms === undefined ? null : 앞.ms + ms * repeat });
  }
  return 줄시간([...줄.values()]);
}

/**
 * 넣은 android 항목에 나눔표를 붙인다 — 묶음과 그 묶음의 어림 시간, 혼자 · 멀티 표시, 멀티 디바이스 케이스를 닫을 까닭.
 * 멀티 디바이스 프로시저는 케이스 하나라도 까닭이 있으면 실행 단위 전체를 닫는다
 */
export async function 나눔을붙인다(client: 질의, items: PendingItem[], cases: ReadonlyMap<string, CaseRow>, 나눔: 실행나눔 | null, repeat: number): Promise<PendingItem[]> {
  if (나눔 === null) return items;
  const 폰 = items.filter((i) => i.platform === 'android');
  const 시간 = await 줄시간들(client, [...new Map(폰.map((i) => [i.tcId, cases.get(i.tcId)!])).values()], repeat);
  const 묶음시간 = new Map<number, number>();
  for (const [열쇠, 번호] of 나눔.나눈것.묶음) 묶음시간.set(번호, (묶음시간.get(번호) ?? 0) + (시간.get(열쇠) ?? 0));
  const 닫을 = new Map<number, string>();
  for (const i of 폰) {
    const 까닭 = 나눔.줄들.get(줄열쇠(cases.get(i.tcId)!))?.멀티 === true ? 멀티계정까닭(cases.get(i.tcId)!.param_schema, i.params) : null;
    if (까닭 !== null && !닫을.has(i.execId)) 닫을.set(i.execId, 까닭);
  }
  return items.map((i) => {
    if (i.platform !== 'android') return i;
    const 줄 = 나눔.줄들.get(줄열쇠(cases.get(i.tcId)!))!;
    const 번호 = 나눔.나눈것.묶음.get(줄.열쇠);
    const 표: 나눔표 = {
      대수: 나눔.대수,
      ...(번호 !== undefined && { 묶음: 번호, 시간: 묶음시간.get(번호)! }),
      ...(줄.멀티 ? { 멀티: true as const } : 줄.혼자 && { 혼자: true as const }),
      ...(닫을.has(i.execId) && { 닫을까닭: 닫을.get(i.execId)! }),
    };
    return { ...i, 나눔: 표 };
  });
}

/**
 * android 항목에 디스패처가 읽을 표시를 붙인다 — 실행 창에서 선택한 디바이스와 이 항목이 로그인하는 아이디(계정 칸 가운데 아이디 칸에 채운 값).
 * 아이디는 같은 애플리케이션 · 같은 대상 서버의 같은 계정으로 로그인하는 실행끼리 하나씩 돌게 하는 차례 열쇠다 — 한 계정이 두 디바이스에 접속하면 게임이 막는다 (실행 §3.2 "실행 전 준비")
 */
export function 폰항목표시(items: readonly PendingItem[], cases: ReadonlyMap<string, Pick<CaseRow, 'param_schema'>>, 고른: readonly string[]): PendingItem[] {
  return items.map((i) => {
    if (i.platform !== 'android') return i;
    const 로그인 = 계정자리들(cases.get(i.tcId)!.param_schema).flatMap((자리) => {
      const 값 = i.params[자리.이름];
      return 자리.칸 === 'loginId' && typeof 값 === 'string' && 값 !== '' ? [값] : [];
    });
    return { ...i, ...(고른.length > 0 && { 고른: [...고른] }), ...(로그인.length > 0 && { 로그인 }) };
  });
}
