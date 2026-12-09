// 기획서대로 다시 쓰기 — 고른 케이스를 제외 · 프로시저 단위로 작성 요청 여러 건에 나눈다 (도메인/작성-케이스 "★ 기획서대로 다시 쓰기")
// 화면 미리 보기와 실제 세우기가 이 함수 하나를 쓴다 — 둘이 다르게 나누지 않게

import { 고치기상한 } from './edit.js';

/** 한 번에 받는 케이스 수 — 목록이 페이지를 모아 오는 상한(useRunPick 쪽상한 40 × 페이지 50)과 같다 */
export const 다시쓰기받는상한 = 2000;

export interface 다시쓸요구 {
  reqId: string;
  axis: string;
  /** 기준 버전(에이전트가 따르는 버전)에 없는 번호면 null — 따를 문장이 없다 */
  text: string | null;
  status: string | null;
}

export interface 다시쓸후보 {
  tcId: string;
  name: string;
  active: boolean;
  procId: string | null;
  procName: string | null;
  reqs: 다시쓸요구[];
  /** 연결된 요구사항의 문장 · 상태가 기준 버전과 현재 버전에서 다르다 — 반영(결정 필요)을 기다린다 */
  changed?: boolean;
}

/** 케이스나 프로시저를 쥔 열린 요청 — 쥔 tcId 와, 고친 파일로 아는 프로시저 번호 */
export interface 쥔요청 {
  id: number;
  tcIds: readonly string[];
  procIds: readonly string[];
}

export interface 다시쓸케이스 {
  tcId: string;
  name: string;
  procId: string | null;
  procName: string | null;
  reqs: { reqId: string; axis: string; text: string }[];
}

export interface 나눈결과 {
  requests: { id: number | null; cases: 다시쓸케이스[] }[];
  excluded: {
    inactive: string[];
    changed: string[];
    noReq: string[];
    unconfirmed: string[];
    open: { tcId: string; requestId: number }[];
  };
}

/**
 * 제외는 비활성 → 반영 대기 → 따를 요구사항 없음 → 확인 필요 → 열린 요청 차례로 하나에만 센다.
 * 반영 대기는 화면이 보인 문장과 AI 가 따르는 기준 버전 문장이 다를 수 있어서 뺀다 — 바뀐 요구사항은 [결정 필요]의 반영이 다시 쓴다.
 * 프로시저는 통째로 다시 쓰므로 한 요청에만 담고, 그 프로시저의 어느 케이스든 열린 요청이 쥐었으면 고른 케이스 전부를 뺀다.
 * `프로시저케이스` 는 프로시저마다 지금 활성 케이스 — 고르지 않은 케이스를 쥔 요청도 같은 파일을 고친다.
 * 요청 수는 상한으로 나눈 만큼이고 건수는 고르게 나눈다(92건 → 46 · 46 근처)
 */
export function 다시쓰기나누기(
  후보들: readonly 다시쓸후보[],
  쥔: readonly 쥔요청[],
  프로시저케이스: ReadonlyMap<string, readonly string[]>,
  상한 = 고치기상한,
): 나눈결과 {
  const excluded: 나눈결과['excluded'] = { inactive: [], changed: [], noReq: [], unconfirmed: [], open: [] };
  const 쥔번호 = (c: 다시쓸후보): number | null => {
    const 볼 = new Set([c.tcId, ...(c.procId === null ? [] : (프로시저케이스.get(c.procId) ?? []))]);
    const 찾음 = 쥔.find((r) => r.tcIds.some((t) => 볼.has(t)) || (c.procId !== null && r.procIds.includes(c.procId)));
    return 찾음?.id ?? null;
  };
  const 묶음 = new Map<string, 다시쓸케이스[]>();
  for (const c of 후보들) {
    const 따를 = c.reqs.filter((r): r is 다시쓸요구 & { text: string } => r.text !== null);
    if (!c.active) excluded.inactive.push(c.tcId);
    else if (c.changed === true) excluded.changed.push(c.tcId);
    else if (따를.length === 0) excluded.noReq.push(c.tcId);
    // 미확정 케이스는 화면 값 기준이라 다시 쓰지 않는다 (tpx-cases 4-selector-common.md R10)
    else if (c.reqs.some((r) => r.status === 'NEEDS_CHECK')) excluded.unconfirmed.push(c.tcId);
    else {
      const 번호 = 쥔번호(c);
      if (번호 !== null) excluded.open.push({ tcId: c.tcId, requestId: 번호 });
      else {
        const 열쇠 = c.procId === null ? `case:${c.tcId}` : `proc:${c.procId}`;
        묶음.set(열쇠, [...(묶음.get(열쇠) ?? []), { tcId: c.tcId, name: c.name, procId: c.procId, procName: c.procName, reqs: 따를.map(({ reqId, axis, text }) => ({ reqId, axis, text })) }]);
      }
    }
  }
  const 총 = [...묶음.values()].reduce((n, x) => n + x.length, 0);
  const 목표 = 총 === 0 ? 0 : Math.ceil(총 / Math.ceil(총 / 상한));
  const requests: 나눈결과['requests'] = [];
  let 지금: 다시쓸케이스[] = [];
  for (const 한묶음 of 묶음.values()) {
    // ponytail: 고른 케이스가 상한보다 많은 프로시저 하나는 나누지 못해 그 요청만 상한을 넘는다. 그런 프로시저가 생기면 프로시저 케이스 수 상한을 검사기에 둔다
    if (지금.length > 0 && (지금.length + 한묶음.length > 상한 || 지금.length >= 목표)) {
      requests.push({ id: null, cases: 지금 });
      지금 = [];
    }
    지금 = [...지금, ...한묶음];
  }
  if (지금.length > 0) requests.push({ id: null, cases: 지금 });
  return { requests, excluded };
}

/** 행 params 의 specRewrite.cases — 기획서대로 다시 쓰기로 선 작성(과 그 재실행)이 아니면 null */
export function 행의다시쓰기(params: unknown): string[] | null {
  const 칸 = typeof params === 'object' && params !== null ? (params as { specRewrite?: unknown }).specRewrite : undefined;
  const cases = typeof 칸 === 'object' && 칸 !== null ? (칸 as { cases?: unknown }).cases : undefined;
  return Array.isArray(cases) ? cases.filter((x): x is string => typeof x === 'string') : null;
}
