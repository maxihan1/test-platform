// 정식 실행 Fail 자료 — 실행한 파일과 지문 · 처음 통과하지 못한 절차와 오류 · 먼저 Fail 한 확인 문장을 가려서 작성 에이전트 통로에 준다 (도메인/작성-통로-기획서 §7 trace · 도메인/BTS §3.12 "테스트 수정 묶음" 4)

import { 단위비밀들 } from '../execution/execRead.js';
import { findItem } from '../execution/queries.js';
import type { RunItemDetail } from '../execution/runTypes.js';
import { 글가린다 } from '../execution/traceIngest.js';
import { 가린다, 긴것부터, 항목비밀 } from '../execution/trial.js';

/** 글 한 칸의 상한 — 가린 뒤에 자른다. 먼저 자르면 잘린 자리에 걸친 비밀값 조각이 가림 무늬에 안 걸린다 */
const 글상한 = 500;

export interface 정식실행Fail {
  /** 실행한 케이스 파일 — 테스트 폴더 기준(run_item.file_path). 프로시저면 프로시저 파일 */
  file: string | null;
  /** 그 파일 전체의 sha256(run_item.case_sha256) — 에이전트가 기준 파일과 비교해 정식 실행 뒤 파일이 변경됐는지 본다 */
  caseSha256: string | null;
  /** 처음 통과하지 못한 절차 제목 */
  step: string | null;
  /** 케이스 오류 원문. 없으면 그 절차의 오류다. 확인 문장만 Fail 했으면 둘 다 없어 null 이다(에이전트가 확인 문장으로 끝난 케이스로 읽는다) */
  error: string | null;
  /** 먼저 Fail 한 확인 문장 — 두 값은 kit 이 남긴 형태 그대로(글 · 참/거짓 · 숫자)다. Fail 이유 표가 형태를 본다 */
  assertion: { statement: string; expected: unknown; actual: unknown; blocker?: true } | null;
}

export interface 실패항목행 {
  history_id: string;
  exec_id: string | null;
  file_path: string | null;
  case_sha256: string | null;
  params: unknown;
  expected: unknown;
  param_schema: unknown;
  expected_schema: unknown;
}

/** 실패항목행 칸 — run_item 을 i 로 읽는 쿼리에 넣는다 */
export const 실패항목칸 = 'i.history_id, i.exec_id, i.file_path, i.case_sha256, i.params, i.expected, i.param_schema, i.expected_schema';

export interface 실패항목 {
  historyId: number;
  단위: number | null;
  비밀: string[];
  항목: RunItemDetail | null;
  fail: 정식실행Fail;
}

export async function 실패항목자료(runId: number, 행: 실패항목행): Promise<실패항목> {
  const historyId = Number(행.history_id);
  // 폴더도 비밀값도 실행 단위에 한 벌이다 — 프로시저는 앞 케이스의 비밀값이 이 케이스의 글에 되비친다(execution/execRead.ts)
  const 단위 = 행.exec_id === null ? null : Number(행.exec_id);
  const 비밀 = 긴것부터([...new Set([...항목비밀(행), ...(단위 === null ? [] : ((await 단위비밀들([단위])).get(단위) ?? []))])]);
  const 항목 = await findItem(runId, historyId);
  const 글 = (v: string | null | undefined): string | null => (v == null ? null : 글가린다(v, 비밀).slice(0, 글상한));
  const 값 = (v: unknown): unknown => {
    const 가림 = 가린다(v, 비밀);
    return typeof 가림 === 'string' ? 가림.slice(0, 글상한) : 가림;
  };
  const 절차 = 항목?.steps.find((s) => s.status === 'FAIL');
  // 첫 Fail 확인은 작성 에이전트가 자기 실행에서 고르는 것과 같다(scripts/authoring-fail-step.ts 첫Fail)
  const 확인 = 항목?.steps.flatMap((s) => s.assertions ?? []).find((a) => a.status === 'FAIL' && typeof a.statement === 'string');
  const fail: 정식실행Fail = {
    file: 행.file_path,
    caseSha256: 행.case_sha256,
    step: 글(절차?.title),
    error: 글(항목?.error?.message ?? 절차?.error?.message),
    assertion:
      확인 === undefined
        ? null
        : { statement: 글(확인.statement) ?? '', expected: 값(확인.expected), actual: 값(확인.actual), ...(확인.blocker === true ? { blocker: true as const } : {}) },
  };
  return { historyId, 단위, 비밀, 항목, fail };
}

/** 그 실행의 그 케이스 실패 항목 — FAIL 이 먼저, 없으면 끝난 미실행(NA)이다(시간 초과로 미실행이 된 케이스도 수정을 맡는다). 남의 애플리케이션 실행이면 없다 */
export async function 실패항목읽기(서비스: number, runId: number, tcId: string): Promise<실패항목 | null> {
  const { pool } = await import('../db/index.js');
  const 행 = (
    await pool.query<실패항목행>(
      `SELECT ${실패항목칸}
         FROM run_item i JOIN test_run r ON r.run_id = i.run_id
        WHERE i.run_id = $1 AND i.tc_id = $2 AND r.service_id = $3 AND (i.status = 'FAIL' OR (i.status = 'NA' AND i.finished_at IS NOT NULL))
        ORDER BY (i.status = 'FAIL') DESC, i.history_id LIMIT 1`,
      [runId, tcId, 서비스],
    )
  ).rows[0];
  return 행 === undefined ? null : 실패항목자료(runId, 행);
}

const 값글 = (v: unknown): string => (typeof v === 'string' ? `"${v}"` : (JSON.stringify(v) ?? String(v)));

/** Android 앱 항목은 브라우저 trace 를 안 남긴다 — 실패 항목의 절차 · 오류 · 확인 문장으로 요약 줄을 만든다 */
export async function 앱실패자료(서비스: number, runId: number, tcId: string): Promise<{ summary: string[]; fail: 정식실행Fail } | { error: 'NO_TRACE'; detail: string }> {
  const 읽음 = await 실패항목읽기(서비스, runId, tcId);
  if (읽음 === null) return { error: 'NO_TRACE', detail: '그 실행에 이 케이스의 실패 항목이 없다' };
  const { step, error, assertion } = 읽음.fail;
  const summary = [
    ...(step === null ? [] : [`실패한 절차: ${step}`]),
    ...(error === null ? [] : [`오류: ${error}`]),
    ...(assertion === null ? [] : [`먼저 Fail 한 확인 문장: ${assertion.statement} (기대 결과 ${값글(assertion.expected)} · 실제 값 ${값글(assertion.actual)})`]),
  ].map((줄) => 줄.slice(0, 글상한));
  return { summary, fail: 읽음.fail };
}
