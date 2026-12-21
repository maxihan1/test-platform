// 실행 조회의 항목 줄에 싣는 실패 이유 — 항목 상세와 같은 함수 · 같은 가리기로 만든다 (도메인/실행 §7 `GET /api/runs/:runId` items[].failure)

import type { StepResult } from '@platform/kit';
import type { Pool } from 'pg';

import { 항목실패를가른다, type 항목실패 } from '../reporting/itemFailure.js';

import type { RawItem } from './runItemRow.js';
import { 가린다, 항목비밀 } from './trial.js';

interface 이유절차 {
  history_id: string;
  status: StepResult['status'];
  assertions: StepResult['assertions'];
  error: StepResult['error'] | null;
  shape_checks: StepResult['shapeChecks'] | null;
}

/** 끝난 Fail 줄인가 — 이유를 싣는 줄은 이것뿐이다. 통과 · 안 끝남 · 멈춘 줄 · Blocked 는 null */
export const 이유줄인가 = (row: Pick<RawItem, 'status' | 'finished_at'>): boolean => row.status === 'FAIL' && row.finished_at !== null;

/**
 * 끝난 Fail 줄의 이유를 history_id 로 찾게 모아 준다. 줄마다 묻지 않고 절차를 한 질의로 읽는다 — 실행 하나가 5000줄까지다.
 * `줄들` 은 바꿔 끼운 뒤의 줄이라 한 건 실행이 덮은 줄은 덮은 뒤 줄의 이유다. 비밀은 항목 상세와 같이 프로시저 줄이면 실행 단위 것이다
 */
export async function 실패이유들(pool: Pool, 줄들: RawItem[], 단위비밀: Map<number, string[]>): Promise<Map<number, 항목실패 | null>> {
  const 대상 = 줄들.filter(이유줄인가);
  const 이유 = new Map<number, 항목실패 | null>();
  if (대상.length === 0) return 이유;
  const 절차 = await pool.query<이유절차>(
    'SELECT history_id, status, assertions, error, shape_checks FROM run_item_step WHERE history_id = ANY($1::bigint[]) ORDER BY history_id, seq',
    [대상.map((r) => r.history_id)],
  );
  const 줄별 = new Map<string, 이유절차[]>();
  for (const s of 절차.rows) 줄별.set(s.history_id, [...(줄별.get(s.history_id) ?? []), s]);

  for (const row of 대상) {
    const 비밀 = row.proc_id === null ? 항목비밀(row) : (단위비밀.get(Number(row.exec_id)) ?? 항목비밀(row));
    // 항목 상세의 toStep 과 같은 가리기 — 절차 칸이 비면 칸이 없는 것으로 읽는다
    const steps = (줄별.get(row.history_id) ?? []).map((s) => ({
      status: s.status,
      assertions: 가린다(s.assertions, 비밀) as StepResult['assertions'],
      ...(s.error === null ? {} : { error: 가린다(s.error, 비밀) as StepResult['error'] }),
      ...(s.shape_checks === null ? {} : { shapeChecks: 가린다(s.shape_checks, 비밀) as StepResult['shapeChecks'] }),
    }));
    이유.set(
      Number(row.history_id),
      항목실패를가른다({ status: row.status, finished: true, error: row.error, steps }, (글) => 가린다(글, 비밀) as string),
    );
  }
  return 이유;
}

/** 작성이 케이스마다 센 작성 중 실행 결과 — `scripts/authoring-trials.ts` 가 `result.trials.cases` 에 남긴 값 가운데 화면이 쓰는 칸 */
export interface 작성때 {
  requestId: number;
  runs: number;
  pass: number;
  fail: number;
  blocked: number;
  /** 입력이 필요해 건너뛴 회차 — runs 는 pass · fail · blocked · skipped 의 합이다 */
  skipped: number;
  last: 'pass' | 'broken' | 'mismatch' | 'blocked' | 'skipped';
}

const 끝판정들 = new Set<string>(['pass', 'broken', 'mismatch', 'blocked', 'skipped']);
const 수 = (v: unknown): number | null => (typeof v === 'number' && Number.isInteger(v) && v >= 0 ? v : null);

/**
 * 끝난 Fail 줄의 케이스마다 그 케이스가 든 가장 최근 완료 작성(삭제하지 않은)의 작성 중 실행 결과를 tcId 로 찾게 모아 준다 (도메인/실행 §7 items[].authoringTrial).
 * 이어하기 · 다시 작성은 앞 기록까지 세므로 가장 늦은 작성 하나가 그 케이스의 작성 전체다. 형태가 어긋난 값은 싣지 않는다.
 * 그 실행의 애플리케이션 작성만 본다 — 접두사를 다시 쓴 애플리케이션의 같은 번호가 섞이지 않고, 작성 표 전체를 훑지 않는다
 */
export async function 작성때들(pool: Pool, 줄들: RawItem[], runId: number): Promise<Map<string, 작성때>> {
  const 답 = new Map<string, 작성때>();
  const tcIds = [...new Set(줄들.filter(이유줄인가).map((r) => r.tc_id))];
  if (tcIds.length === 0) return 답;
  const 읽음 = await pool.query<{ tc_id: string; id: string; t: Record<string, unknown> | null }>(
    `SELECT DISTINCT ON (k) k AS tc_id, a.id, a.result->'trials'->'cases'->k AS t
       FROM authoring_request a,
            jsonb_object_keys(CASE WHEN jsonb_typeof(a.result->'trials'->'cases') = 'object' THEN a.result->'trials'->'cases' ELSE '{}'::jsonb END) k
      WHERE a.service_id = (SELECT service_id FROM test_run WHERE run_id = $2) AND a.status = 'DONE' AND a.discarded_at IS NULL
        AND a.result->'trials'->'cases' ?| $1::text[] AND k = ANY($1::text[])
      ORDER BY k, a.id DESC`,
    [tcIds, runId],
  );
  for (const r of 읽음.rows) {
    const t = r.t ?? {};
    const [runs, pass, fail, blocked, skipped] = [수(t.runs), 수(t.pass), 수(t.fail), 수(t.blocked), 수(t.skipped ?? 0)];
    if (runs === null || pass === null || fail === null || blocked === null || skipped === null || typeof t.last !== 'string' || !끝판정들.has(t.last)) continue;
    답.set(r.tc_id, { requestId: Number(r.id), runs, pass, fail, blocked, skipped, last: t.last as 작성때['last'] });
  }
  return 답;
}
