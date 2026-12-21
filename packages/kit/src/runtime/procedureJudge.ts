// 프로시저 케이스 판정 — 케이스를 닫고 다음 케이스로 넘기고, 깨진 것을 판정 표대로 가른다. 단독 실행(procedure.ts)과 E2E 단계(procedureScenario.ts)가 같이 쓴다 (SPEC 공통/2 §4 「케이스 판정」)

import type { CaseResult, TcId } from '../types.js';
import { 붙는차례, type ProcScope, type RunScope } from './context.js';
import { BLOCKED, SKIPPED, UNREAD } from './protocol.js';
import { StopTest } from './step.js';

// 본문이 케이스 한도에 끊겼다는 표시 — 예외와 같은 자리에서 가른다. E2E 프로시저 단계도 같은 표시로 가른다
export const 한도초과 = Symbol('한도 초과');

export const 보류인가 = (c: { held?: string }): boolean => c.held !== undefined;

/** 판정이 아닌 결과 가운데 아무것도 깨뜨리지 않은 것 — 보류와 가운데부터 돌 때 건너뛴 케이스. 통과가 아닌 앞 케이스로 치지 않는다 */
export const 안돈케이스인가 = (proc: ProcScope, i: number): boolean => 보류인가(proc.cases[i]!) || proc.results[i]?.error?.message === SKIPPED;

/** 난 판정을 난 차례대로 밖으로 낸다 */
export async function 흘린다(proc: ProcScope): Promise<void> {
  while (proc.안낸.length > 0) await proc.낸다(proc.results[proc.안낸.shift()!]!);
}

/** 통과가 아닌 앞 케이스 가운데 가장 가까운 것. 그 케이스가 Blocked 면 막은 케이스를 물려받아 늘 스스로 깨지거나 틀린 케이스를 가리킨다 */
function 막은케이스(proc: ProcScope, k: number): TcId | undefined {
  for (let i = k - 1; i >= 0; i--) {
    const r = proc.results[i];
    if (r === undefined || r.status === 'PASS' || 안돈케이스인가(proc, i)) continue;
    return r.blockedBy ?? r.tcId;
  }
  return undefined;
}

/** 지금 케이스의 판정을 남긴다. 한도에 끊긴 케이스는 구간이 끝난 때가 없다 */
export function 케이스를닫는다(run: RunScope, proc: ProcScope, 판정: Pick<CaseResult, 'status' | 'error' | 'blockedBy'>, 끊겼나 = false): void {
  const k = 붙는차례(proc);
  const 끝 = Date.now();
  proc.results[k] = {
    tcId: proc.cases[k]!.tcId,
    ...판정,
    durationMs: 끝 - proc.시작,
    startedAt: new Date(proc.시작).toISOString(),
    ...(끊겼나 ? {} : { finishedAt: new Date(끝).toISOString() }),
    steps: proc.steps[k]!,
    ...(run.elementChecks?.length ? { elementChecks: run.elementChecks } : {}),
    ...(run.apiCalls?.length ? { apiCalls: run.apiCalls } : {}),
  };
  proc.열림 = false;
  proc.안낸.push(k);
  // 게임 기록은 케이스마다 새로 모은다 — 준비 구간에서 남긴 것까지 그 케이스 것이다
  if (run.elementChecks !== undefined) run.elementChecks = [];
  if (run.apiCalls !== undefined) run.apiCalls = [];
}

/** 다음 케이스로 넘어가 그 케이스의 시계와 한도를 새로 건다. 보류 케이스는 건너뛴다 */
export function 다음케이스로(run: RunScope, proc: ProcScope): void {
  const 다음 = proc.cases.findIndex((c, i) => i > proc.at && !보류인가(c));
  if (다음 === -1) {
    // 마지막 케이스 뒤 절차는 붙을 케이스가 없다 — 뒤에 남은 보류 케이스의 준비 절차도 돌리지 않는다
    run.stopped = true;
    return;
  }
  proc.at = 다음;
  proc.열림 = true;
  proc.시작 = Date.now();
  if (run.phase) run.phase.judged = false;
  proc.한도를건다();
}

/**
 * 처음 test.case 에서 가운데부터 돌기(PLATFORM_START_CASE)를 정한다. 지킨다면 시작 케이스 앞 케이스는 SKIPPED 판정이 나고 구간을 돌지 않는다.
 * 공통 준비 구간에 절차가 없는 옛 파일은 처음부터 돈다 — 건너뛰면 로그인까지 건너뛴다. 그때는 시작 케이스에 붙였던 정리 절차를 첫 케이스로 옮긴다
 * (밖으로 낸 절차 첨부의 케이스 번호는 못 고친다 — 판정 줄의 steps 가 맞다)
 */
export function 건너뛰기를정한다(proc: ProcScope, 지킨다: boolean): void {
  proc.구간시작 = true;
  const s = proc.건너뜀까지;
  if (s === undefined) return;
  const 첫 = proc.cases.findIndex((c) => !보류인가(c));
  proc.at = 첫;
  if (!지킨다) {
    delete proc.건너뜀까지;
    const 옮길 = proc.steps[s]!.splice(0);
    for (const 절차 of 옮길) 절차.tcId = proc.cases[첫]!.tcId;
    proc.steps[첫]!.push(...옮길);
    return;
  }
  proc.cases.forEach((c, i) => {
    if (i >= s || 보류인가(c)) return;
    proc.results[i] = { tcId: c.tcId, status: 'NA', durationMs: 0, steps: proc.steps[i]!, error: { message: SKIPPED } };
    proc.안낸.push(i);
  });
}

/**
 * 깨진 것을 지금 케이스의 판정으로 가른다 (공통/2 §4 「케이스 판정」 표). 멈춘다 가 거짓이면 케이스 구간 안이라 그 케이스만 닫고 흐름은 이어 간다.
 * 판정이 이미 났으면 아무것도 안 한다 — 한도에 끊겨 정리 단계에서 가른 뒤에 본문의 예외가 뒤늦게 올라온다
 */
export function 멈춤을가른다(run: RunScope, proc: ProcScope, 까닭: unknown, 멈춘다 = true): void {
  // 첫 test.case 전에 멈췄다 — 공통 준비 구간에서 깨졌으니 그 실패는 시작 케이스 것이다(공통 준비 구간에 절차가 없는 옛 파일이면 첫 케이스 것이다)
  if (proc.구간시작 === undefined) 건너뛰기를정한다(proc, 공통준비가있나(run, proc));
  if (!proc.열림) return;
  if (멈춘다) run.stopped = true;
  const k = 붙는차례(proc);
  const 절차들 = proc.steps[k]!;
  // 공통 준비 구간 · 케이스 사이 절차에서 값을 못 읽어 멈췄다 — 깨진 것이 아니라 그 케이스를 못 읽음으로 닫는다. 흐름은 위 멈춘다 대로다
  if (run.unread === true) {
    run.unread = false;
    케이스를닫는다(run, proc, 절차들.some((s) => s.status === 'FAIL') ? { status: 'FAIL' } : { status: 'NA', error: { message: UNREAD } });
    return;
  }
  const 막은 = 막은케이스(proc, k);
  const blocker틀림 = 까닭 instanceof StopTest && 절차들.some((s) => s.assertions.some((a) => a.blocker === true));
  // 판정이 아니라 깨진 것이면 그 오류를 처음 것 하나만 남긴다 — 본문이 삼킨 예외는 그 절차에 남은 오류다
  if (!blocker틀림) proc.첫깨짐 ??= 까닭 === 한도초과 ? { message: proc.한도글 ?? `Test timeout of ${String(proc.한도)}ms exceeded.` } : 깨진글(절차들, 까닭);
  // 준비 구간(첫 판정 확인 전)에서 깨졌거나 시작 상태 확인(blocker)이 틀렸고 앞에 통과가 아닌 케이스가 있으면 그 케이스 탓이다
  if (run.phase?.judged !== true && 막은 !== undefined) {
    케이스를닫는다(run, proc, { status: 'NA', error: { message: BLOCKED }, blockedBy: 막은 }, 까닭 === 한도초과);
    return;
  }
  // 멈춤 신호는 blocker 확인이 틀렸을 때도, 본문이 삼킨 예외 뒤에 다음 절차를 돌리려 할 때도 온다.
  // 틀린 blocker 문장이 있을 때만 판정이 난 것이다 — 깨진 것이 아니다. 나머지는 깨진 것이고 사유는 위에서 남긴 오류다
  if (blocker틀림) {
    케이스를닫는다(run, proc, { status: 'FAIL' });
    return;
  }
  // 한도 초과는 옛 형태 케이스의 제한 시간 초과와 같은 글이다 — 화면이 이 형태를 읽는다. Playwright 가 내는 글의 숫자는 합친 값이라 케이스 한도로 적는다.
  // E2E 단계는 그 단계의 글을 쓴다 (도메인/시나리오 §3.7 결정 17 「제한 시간은 케이스마다 건다」)
  const 한도 = 까닭 === 한도초과;
  케이스를닫는다(run, proc, { status: 한도 ? 'NA' : 'FAIL', error: 한도 ? { message: proc.한도글 ?? `Test timeout of ${String(proc.한도)}ms exceeded.` } : 깨진글(절차들, 까닭) }, 한도);
}

/** 깨진 사유 — 본문이 삼킨 예외는 멈춤 신호로만 올라와 그 절차에 남은 오류가 사유다 */
function 깨진글(절차들: ProcScope['steps'][number], 까닭: unknown): { message: string; stack?: string } {
  const 삼킨 = 까닭 instanceof StopTest ? 절차들.filter((s) => s.status === 'FAIL' && s.error !== undefined).at(-1)?.error : undefined;
  const err = 까닭 instanceof Error ? 까닭 : new Error(String(까닭));
  return 삼킨 ?? { message: err.message, ...(err.stack === undefined ? {} : { stack: err.stack }) };
}

/** 공통 준비 구간에 정리 말고 절차가 있나 — 없는 옛 파일(로그인을 첫 케이스 구간에 둔 것)은 가운데부터 돌기를 받지 않는다 */
export const 공통준비가있나 = (run: RunScope, proc: ProcScope): boolean => proc.steps[붙는차례(proc)]!.length > (run.정리?.length ?? 0);

/** 흐름이 멈춰 못 간 케이스를 Blocked 로 채운다 — 보류 · 건너뛴 케이스는 이미 판정이 났다. Blocked 를 정하는 것은 kit 한 곳이다 */
export function 남은케이스를채운다(proc: ProcScope): void {
  proc.cases.forEach((c, i) => {
    if (proc.results[i] !== undefined) return;
    const 막은 = 막은케이스(proc, i);
    proc.results[i] = { tcId: c.tcId, status: 'NA', durationMs: 0, steps: proc.steps[i]!, error: { message: BLOCKED }, ...(막은 !== undefined && { blockedBy: 막은 }) };
    proc.안낸.push(i);
  });
}

/** 통과가 아닌 케이스가 있나 — 보류 · 건너뛴 케이스는 뺀다. 있으면 손으로 돌려도 Fail 로 끝난다 */
export const 통과아닌것이있나 = (proc: ProcScope): boolean => proc.results.some((r, i) => r?.status !== 'PASS' && !안돈케이스인가(proc, i));
