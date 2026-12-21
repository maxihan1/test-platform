// 결정 목록의 항목 모양과 DB 없이 도는 규칙 — 확인 필요 셋 가르기 · 셈 · 화면 목록 지문 · 결정 버전 짓기 (도메인/작성 §3.6 「★ 결정 목록」 · §7 「결정 목록 통로」)

import { createHash } from 'node:crypto';

import type { PrdItem, PrdObserved } from '@platform/kit';

import { 상한, 화면에서 } from '../prd/rules.js';
import type { 초안카드 } from '../bts/draftDecide.js';
import type { 판변경 } from '../prd/changes.js';
import type { 목록요약 } from './listSummary.js';

// TAKE · DROP · RETRY 는 「PRD 초안」 카드 — 고른 줄로 기획서 고치기 · 초안 버리기 · 실패한 초안 다시 만들기 (도메인/BTS 「PRD 초안 → 결정 필요」)
// TEST 는 기획서와 다름 카드의 [테스트 수정] — 판정 기록만 남기고 [남은 Fail 수정]이 케이스를 수정한다 (작성-결정 "기획서와 다름 카드")
export type 고르기 = 'APPLY' | 'REJECT' | 'SCREEN' | 'BUG' | 'SAME' | 'EDIT' | 'PICK' | 'OWN' | 'REDO' | 'FIX' | 'TAKE' | 'DROP' | 'RETRY' | 'TEST';
export type 막힘 = 'ADMIN_ONLY' | 'NO_WRITE' | 'NO_RUN_WRITE' | 'AUTHORING_OPEN';

interface 머리 {
  key: string;
  group: 1 | 2 | 3;
  picks: 고르기[];
  blockedBy: 막힘 | null;
  /** ③ 이 열린 반영 대기를 기다리는데 부른 사람이 admin 이면 단다 — ① 을 모두 「올린다」로 골라야 켠다 */
  needsApply?: true;
}

export interface 바뀐요구줄 {
  reqId: string;
  text: string | null;
  oldText: string | null;
}

/** 게임 실패 자동 수정의 가장 늦은 줄 — 실패 판정 항목에 붙는다 (도메인/게임 §3.10 「실패 자동 수정」 7) */
export interface 판정자동수정 {
  state: 'FIXING' | 'WAIT_MERGE' | 'RERUNNING' | 'FAILED' | 'FLAKY' | 'GAVE_UP';
  prUrl: string | null;
  rerunId: number | null;
  rerunPage: boolean;
  reason: string | null;
}

export type 결정항목 = 머리 &
  (
    | { kind: 'APPLY'; rootId: number; runId: number; summary: 목록요약; prUrl: string | null; requestedByName: string; finishedAt: string | null }
    | { kind: 'FIX'; rootId: number; summary: 목록요약; why: 'APPLY_FAILED' | 'HELD' | 'CONFLICT' | 'STOPPED' | 'FAILED'; stopReason: string | null; count: number; waiting: number[] }
    | { kind: 'FAIL'; runId: number; tcId: string; reqs: { reqId: string; text: string }[]; verify: string | null; reason: string | null; finishedAt: string | null; autoFix?: 판정자동수정 | null }
    // 게임 시나리오의 설명 안 되는 줄 — BUG 이슈 등록 · EDIT PRD 수정(덮는 요구 하나의 문장을 고친다 · 도메인/게임 §3.10 결정 24 의 5)
    | { kind: 'NOTE'; runId: number; tcId: string; name: string; reqs: { reqId: string; text: string }[]; notes: { statement: string; actual: unknown }[]; finishedAt: string | null }
    // 작성 결과의 기획서와 다름 — 작성 실행(requestId)이 완료 보고 · 진행 신호에 실은 케이스. BUG 이슈 등록 · EDIT PRD 수정 · TEST 테스트 수정 (작성-결정 "작성 결과의 기획서와 다름 판정" · "기획서와 다름 카드")
    // feature 는 화면이 같은 질문을 묶는 데 쓴다. screen 은 Fail 순간 화면 글(진행 중이면 null), shot 은 사진 diff-<tcId>.png 가 있는 작성 요청 번호다
    | {
        kind: 'DIFF'; requestId: number; rootId: number; tcId: string; name: string; reqs: { reqId: string; text: string; feature: string }[]; statement: string;
        screen: string | null; shot: number | null; running: boolean; env: string | null; prUrl: string | null; finishedAt: string | null;
      }
    // OBSERVED 는 판정 요청 카드 — 작성 · 실행이 본 현재 동작이 붙은 확인 필요다(도메인/게임 §3.10 결정 34)
    // reason 은 작성 AI 가 적은 확인 필요 이유, cases 는 케이스 줄이다. 실행을 못 보는 사람에게 cases 는 null (작성-결정 "이유 줄 · 케이스 줄")
    | {
        kind: 'CHECK'; reqId: string; feature: string; text: string; checkSince: string | null; basis: 'SCREEN' | 'DOCS' | 'OBSERVED' | 'OTHER';
        options: { asset: string; quote: string }[]; observed: PrdObserved | null; reason: string | null; cases: 케이스셈 | null;
      }
    | { kind: 'PRD_CHANGED'; changed: 바뀐요구줄[] | null; added: 바뀐요구줄[] | null; removed: 바뀐요구줄[] | null; scenarios: { id: number; name: string }[] }
    | { kind: 'API_CHANGED'; fromVersion: number; toVersion: number; operations: { method: string; path: string; change: 'NEW' | 'CHANGED' | 'REMOVED'; breaking: boolean }[] | null }
    // noRecord: 찾은 화면 기록이 하나도 없어 셀 수 없다(웹) — screens 가 비어도 「다 덮음」이 아니다
    | { kind: 'SCREENS'; screens: { state: string; url: string; name: string }[] | null; env: string | null; skipped: { url: string; name: string }[]; noRecord?: true }
    | { kind: 'APIS'; apis: { method: string; path: string; name: string | null }[] | null }
    | ({ kind: 'PRD_DRAFT' } & 초안카드)
  );

/** 요구사항 하나를 커버하는 케이스를 한 번씩 센 결과. roots 는 반영 전 작성에서 온 케이스가 든 뿌리 번호 (작성-통로-결정 §7 CHECK cases) */
export interface 케이스셈 {
  total: number;
  pass: number;
  fail: number;
  specDiffers: number;
  held: number;
  notTested: number;
  roots: number[];
}

export interface 결정목록 {
  prdVersion: number;
  count: number;
  open: number[];
  items: 결정항목[];
  failMore: number;
}

/**
 * 확인 필요 요구가 어느 종류인가 — 볼 수 있는 현재 동작이 붙었으면 OBSERVED(다른 종류에 들어도 이 줄 하나로만), 근거가 모두 화면이면 SCREEN,
 * 근거 자료가 둘 이상이고 원문이 서로 다르면 DOCS, 그 밖은 OTHER. options(근거 차례)는 종류와 상관없이 늘 싣는다.
 * DOCS 는 [문구 선택]이 고른 출처의 원문을 그대로 요구 문장으로 쓰고, 그 밖은 카드의 출처 줄에 보이기만 한다 (작성-결정 "출처 줄" · 2026-12-18).
 * 실행(RUN)에서 온 현재 동작은 실행을 못 보는 사람에게 싣지 않는다 — 실패 판정을 거르는 것과 같은 이유(도메인/인증 §7 「결정 목록 보기」)
 */
export function 확인갈래(x: PrdItem, 실행읽기: boolean): { basis: 'SCREEN' | 'DOCS' | 'OBSERVED' | 'OTHER'; options: { asset: string; quote: string }[]; observed: PrdObserved | null } {
  const 본것 = x.observed !== undefined && (typeof x.observed.where !== 'number' || 실행읽기) ? x.observed : null;
  const options = x.basis.map((b) => ({ asset: b.from, quote: b.quote }));
  if (본것 !== null) return { basis: 'OBSERVED', options, observed: 본것 };
  return { basis: 확인갈래몸(x), options, observed: null };
}

function 확인갈래몸(x: PrdItem): 'SCREEN' | 'DOCS' | 'OTHER' {
  if (x.basis.every((b) => b.from === 화면에서)) return 'SCREEN';
  const 자료 = new Set(x.basis.map((b) => b.from));
  const 원문 = new Set(x.basis.map((b) => b.quote));
  return 자료.size >= 2 && 원문.size >= 2 ? 'DOCS' : 'OTHER';
}

/** 「반영 안 됨」 번호들을 문장과 옛 문장으로 편다 — 더한 것은 옛 문장이, 지운 것은 새 문장이 없다 */
export function 바뀐요구펴기(
  차이: { changed: string[]; added: string[]; removed: string[] },
  기준: PrdItem[] | null,
  지금: PrdItem[],
): { changed: 바뀐요구줄[]; added: 바뀐요구줄[]; removed: 바뀐요구줄[] } {
  const 옛 = new Map((기준 ?? []).map((x) => [x.reqId, x.text]));
  const 새 = new Map(지금.map((x) => [x.reqId, x.text]));
  const 줄 = (reqId: string): 바뀐요구줄 => ({ reqId, text: 새.get(reqId) ?? null, oldText: 옛.get(reqId) ?? null });
  return { changed: 차이.changed.map(줄), added: 차이.added.map(줄), removed: 차이.removed.map(줄) };
}

/** 미검증 화면 열쇠의 지문 — 사람이 본 목록과 진행 때 목록이 같은지 본다 */
export function 화면지문(screens: { state: string; url: string }[]): string {
  return createHash('sha256').update(JSON.stringify(screens.map((x) => [x.state, x.url]))).digest('hex').slice(0, 16);
}

/**
 * [결정 필요] 숫자에 드는 항목인가. 지금 고를 수 있는 항목과, 작성 write 인 사람에게는 상세에서 할 일(FIX)도 든다.
 * FIX 는 버튼이 없어도 반영을 막는다. 숫자가 0 이면 목록에 카드가 있어도 놓친다(#16260 보류 8건에 결정 필요 0 · 2026-12-19 사용자).
 * 승인 대기를 기다리는 ③(needsApply)은 안 센다 — 화면은 탭마다 적용이라 그 버튼을 꺼 둔다(§3.6 「예외 하나」 · 2026-11-04)
 */
export function 세는항목인가(x: 결정항목, 작성쓰기: boolean): boolean {
  return (x.picks.length > 0 && x.needsApply !== true) || (x.kind === 'FIX' && 작성쓰기);
}

/** [결정 필요] 숫자. FAIL 은 20건 상한 밖(failMore)도 넣는다. 같은 사람에게 FAIL 의 고르기는 모두 같다 */
export function 결정수세기(items: 결정항목[], failMore: number, 작성쓰기: boolean): number {
  const 셀것 = items.filter((x) => 세는항목인가(x, 작성쓰기));
  return 셀것.length + (셀것.some((x) => x.kind === 'FAIL') ? failMore : 0);
}

/**
 * API 문서의 요약 이름. 문서 경로(`/orders/{id}`)와 서비스 지도 틀(`/orders/:n`)은 칸 글자가 달라 마디마다 비교한다 — 문서의 `{…}` 마디는 틀의 `:…` 마디와 맞는다
 */
export function API요약이름(이름들: readonly { method: string; path: string; summary: string }[], method: string, path: string): string | null {
  const 틀 = path.split('/');
  const 맞나 = (문서경로: string) => {
    const 마디 = 문서경로.split('/');
    return 마디.length === 틀.length && 마디.every((m, i) => m === 틀[i] || (/^\{[^}]+\}$/.test(m) && 틀[i]!.startsWith(':')));
  };
  return 이름들.find((x) => x.method === method && 맞나(x.path))?.summary ?? null;
}

/** 문서의 API 마다 summary — 글자인 것만 */
export function 요약이름들(문서: Record<string, unknown>): { method: string; path: string; summary: string }[] {
  const paths = typeof 문서.paths === 'object' && 문서.paths !== null ? (문서.paths as Record<string, unknown>) : {};
  const 결과: { method: string; path: string; summary: string }[] = [];
  for (const [path, 줄] of Object.entries(paths)) {
    if (typeof 줄 !== 'object' || 줄 === null) continue;
    for (const [m, op] of Object.entries(줄 as Record<string, unknown>)) {
      const summary = typeof op === 'object' && op !== null ? (op as { summary?: unknown }).summary : undefined;
      if (typeof summary === 'string' && summary.trim() !== '') 결과.push({ method: m.toUpperCase(), path, summary: summary.trim() });
    }
  }
  return 결과;
}

/** 확인 필요 하나를 어떻게 정했나 — SAME 은 확정만, 나머지는 새 문장으로 확정한다 */
export type 확인결정 =
  | { reqId: string; pick: 'SAME' }
  | { reqId: string; pick: 'EDIT' | 'OWN'; text: string }
  | { reqId: string; pick: 'PICK'; text: string; asset: string }
  /** 설명 안 되는 줄의 PRD 수정 — 확인 필요가 아닌 요구도 고친다. 변경 기록에 그 케이스 번호를 단다 */
  | { reqId: string; pick: 'NOTE'; text: string; tcId: string };

/**
 * 결정 버전의 항목 — 고른 번호만 확정 · 사람이 고친 것으로 바꾸고 checkSince 를 뺀다. 문장 변경 · 문구 선택 · 직접 입력은 요구 문장을 바꾼다.
 * 근거는 그대로 둔다 — 사람이 고친 것(byPerson)이라 다음 옮기기가 덮지 않는다. 고른 번호가 현재 버전에서 확인 필요가 아니면 null
 */
export function 결정판(지금: PrdItem[], 결정들: 확인결정[]): { items: PrdItem[]; changes: 판변경[]; 문장바뀜: boolean } | null {
  const 고른 = new Map(결정들.map((x) => [x.reqId, x]));
  // 같은 요구를 두 번 고르면 하나가 조용히 사라진다. 확인 필요 결정은 확인 필요인 요구만, 설명 안 되는 줄은 판에 있는 요구면 된다
  if (고른.size !== 결정들.length) return null;
  if (결정들.some((x) => { const y = 지금.find((z) => z.reqId === x.reqId); return y === undefined || (x.pick !== 'NOTE' && y.status !== 'NEEDS_CHECK'); })) return null;
  const changes: 판변경[] = [];
  let 문장바뀜 = false;
  const items = 지금.map((x): PrdItem => {
    const 결정 = 고른.get(x.reqId);
    if (결정 === undefined) return x;
    // 확정되면 현재 동작 · 확인 필요 이유도 뗀다 — 판단 재료였을 뿐이다(판정 요청 카드 · 이유 줄)
    const { checkSince: _뺌, observed: _본것, checkReason: _이유, ...나머지 } = x;
    if (결정.pick === 'SAME') {
      changes.push({ kind: 'CONFIRM', reqId: x.reqId, text: null, asset: null, tcId: null });
      return { ...나머지, status: 'CONFIRMED', byPerson: true };
    }
    // 설명 안 되는 줄의 PRD 수정은 문장만 바꾼다 — 확인 필요였던 요구의 물음(어느 근거가 맞나)은 요구사항 확인 탭에 그대로 남긴다
    if (결정.pick === 'NOTE') {
      문장바뀜 = true;
      changes.push({ kind: 'EDIT', reqId: x.reqId, text: 결정.text, asset: null, tcId: 결정.tcId });
      // 문장이 바뀌면 옛 문장에 대고 본 현재 동작 · 적은 이유는 안 맞는다
      const { observed: _옛것, checkReason: _옛이유, ...그대로 } = x;
      return { ...그대로, text: 결정.text, byPerson: true };
    }
    // 문구 선택은 지금 문장과 같은 쪽을 골라도 어느 자료를 골랐는지 남긴다 — 버전 기록의 이유 「<자료 이름> 쪽」
    if (결정.text === x.text && 결정.pick !== 'PICK') {
      changes.push({ kind: 'CONFIRM', reqId: x.reqId, text: null, asset: null, tcId: null });
      return { ...나머지, status: 'CONFIRMED', byPerson: true };
    }
    if (결정.text !== x.text) 문장바뀜 = true;
    changes.push({ kind: 결정.pick === 'PICK' ? 'PICK' : 'EDIT', reqId: x.reqId, text: 결정.text, asset: 결정.pick === 'PICK' ? 결정.asset : null, tcId: null });
    return { ...나머지, text: 결정.text, status: 'CONFIRMED', byPerson: true };
  });
  return { items, changes, 문장바뀜 };
}

/** 사람이 적은 요구 문장 — PUT /api/prd 와 같은 상한. 비었거나 넘으면 null */
export function 요구문장(값: unknown): string | null {
  return typeof 값 === 'string' && 값.trim() !== '' && 값.length <= 상한.요구문장 ? 값 : null;
}
