// 실행 결과 조회 (SPEC §7 Execution 읽기 경로). 화면이 한 번 물으면 한 화면을 채울 수 있게 모아서 준다
//
// **실행 결과 목록에는 입력값과 라벨을 싣는다** (SPEC §8.3, 2026-09-19).
// §8.1 의 「JSON 원문을 목록에 노출하지 않는다」는 **케이스 목록 규칙**이고 여기에는 적용되지 않는다 —
// §8.3 이 「라벨과 값을 붙여 쓴 한 줄은 JSON 원문이 아니다」라고 명시했다.
// 화면은 `web/mask.ts` 가 라벨을 붙이고 비밀값을 가린 뒤 한 줄로 만든다.
// 안 실으면 화면이 항목마다 상세를 부르게 되고 그것이 §8.1 이 이름 붙여 금지한 N+1 이다

import type { DeviceInfo, ItemStatus, StepResult } from '@platform/kit';

import type { Pool } from 'pg';

import { 항목실패를가른다, type 항목실패 } from '../reporting/itemFailure.js';
import { 직전대비수 } from '../reporting/runChange.js';
import { 가린값들 } from '../web/mask.js';
import { 단위비밀들 } from './execRead.js';
import { 실패이유들, 이유줄인가, 작성때들, type 작성때 } from './runItemFailure.js';
import { ITEM_COLUMNS, toItem, 단위붙이기, type RawItem } from './runItemRow.js';
import { 가린다, 항목비밀 } from './trial.js';
import { runSummary, 거르는조건, 시나리오칸, type 시나리오실행줄, type 실행거르개, type 실행집계 } from './runSummary.js';

import { 자동수정실행빼기, 자동수정케이스들 } from '../bts/testFixView.js';
import { 호환성요약들, type 호환성요약 } from '../compat/runView.js';

import { 종류조건 } from './runKind.js';
import { 다시실행칸들, 다시실행칸으로, 지금항목, type 다시실행원재료, type 다시실행칸 } from './single.js';
import { DEVICE_COLUMN, FAIL_CASE_COLUMNS, RUN_COLUMNS, toFailCases, toRun, to시나리오줄, type RawFailCases, type RawRun } from './runRow.js';
import type { RunItemDetail, RunItemSummary, RunListRow, RunSummary } from './runTypes.js';

async function db(): Promise<Pool> {
  const { pool } = await import('../db/index.js');
  return pool;
}

// 접두사가 등록된 활성 서비스인지 본다. 배정 판정은 로그인이 붙을 때 이 함수 안이 바뀐다 (SPEC §3.5)
export async function serviceExists(prefix: string): Promise<boolean> {
  const pool = await db();
  const rows = await pool.query('SELECT 1 FROM service WHERE prefix = $1 AND is_active', [prefix]);
  return (rows.rowCount ?? 0) > 0;
}

type 실행목록<줄> = { items: 줄[]; total: number; page: number; pageSize: number; summary: 실행집계 };

export type 호환성실행줄 = Omit<RunSummary, 'counts'> & { compat: Pick<호환성요약, 'setName' | 'devices' | 'screens' | 'confirmed' | 'pending' | 'affected' | 'unchecked' | 'stopReason'> };

export async function listRuns(
  service: string,
  page: number,
  pageSize: number,
  거르개?: 실행거르개 & { kind?: 'case' | 'ui' | 'fn' },
): Promise<실행목록<RunListRow>>;
export async function listRuns(
  service: string,
  page: number,
  pageSize: number,
  거르개: 실행거르개 & { kind: 'scenario' },
): Promise<실행목록<시나리오실행줄>>;
export async function listRuns(
  service: string,
  page: number,
  pageSize: number,
  거르개: 실행거르개 & { kind: 'compat' },
): Promise<실행목록<호환성실행줄>>;
export async function listRuns(
  service: string,
  page: number,
  pageSize: number,
  거르개: 실행거르개,
): Promise<실행목록<RunListRow> | 실행목록<시나리오실행줄> | 실행목록<호환성실행줄>>;
export async function listRuns(
  service: string,
  page: number,
  pageSize: number,
  거르개: 실행거르개 = {},
): Promise<실행목록<RunListRow> | 실행목록<시나리오실행줄> | 실행목록<호환성실행줄>> {
  const pool = await db();
  const 시나리오 = 거르개.kind === 'scenario';
  const 조건 = 거르는조건(거르개, 4);
  // test_run.service_id 한 칸이 run_item 의 tc_id 접두사까지 따라가는 조인을 없앤다 (SPEC §6)
  //
  // count(*) OVER () 가 HAVING 뒤·LIMIT 앞에서 돈다. 그래서 필터를 걸어도 총건수가
  // **걸린 뒤의 수**다 (2026-09-22 실측 — 감싸는 서브질의로 바꿔도 결과가 같았다).
  // 계획 검토가 「HAVING 이전을 센다」고 의심했는데 재 보니 그렇지 않았다
  const rows = await pool.query<Parameters<typeof to시나리오줄>[0] & RawFailCases & { devices: string[]; mobile_devices: string[] }>(
    `SELECT ${RUN_COLUMNS}${시나리오 ? 시나리오칸 : `, ${FAIL_CASE_COLUMNS}, ${DEVICE_COLUMN}`}, count(*) OVER ()::int AS grand_total
       FROM test_run r
       LEFT JOIN LATERAL ${지금항목('o.run_id = r.run_id', 자동수정실행빼기)} i ON true
      WHERE r.service_id = (SELECT id FROM service WHERE prefix = $3) ${조건.where}
      GROUP BY r.run_id
      ${조건.having}
      ORDER BY r.run_id DESC
      LIMIT $1 OFFSET $2`,
    [pageSize, (page - 1) * pageSize, service, ...조건.값],
  );

  // 시나리오는 비교가 없어 change 를 싣지 않는다
  const 번호들 = rows.rows.map((r) => Number(r.run_id));
  const [summary, 대비, 자동수정] = await Promise.all([
    runSummary(service, 거르개),
    시나리오 ? new Map<number, never>() : 직전대비수(번호들),
    시나리오 || 거르개.kind === 'compat' ? new Map<number, string[]>() : 자동수정케이스들(번호들),
  ]);
  const 머리 = { total: rows.rows[0]?.grand_total ?? 0, page, pageSize, summary };
  if (시나리오) return { items: rows.rows.map(to시나리오줄), ...머리 };
  // 호환성은 run_item 이 없어 집계가 늘 0 이다 — 줄마다 호환성 요약을 싣는다 (도메인/호환성 §7 「실행 기록」)
  if (거르개.kind === 'compat') {
    const 요약 = await 호환성요약들(rows.rows.map((r) => Number(r.run_id)));
    return {
      items: rows.rows.map((r) => {
        const { counts: _counts, ...줄 } = toRun(r);
        const x = 요약.get(줄.runId);
        return {
          ...줄,
          compat: {
            setName: x?.setName ?? 줄.title, devices: x?.devices ?? 0, screens: x?.screens ?? 0, confirmed: x?.confirmed ?? 0, pending: x?.pending ?? 0,
            affected: x?.affected ?? { states: 0, total: 0 }, unchecked: x?.unchecked ?? 0, stopReason: x?.stopReason ?? null,
          },
        };
      }),
      ...머리,
    };
  }
  return {
    items: rows.rows.map((r) => ({
      ...toRun(r),
      failCases: toFailCases(r),
      change: 대비.get(Number(r.run_id)) ?? null,
      // 처음 실패 뒤 Issue Bunker 「테스트 수정」으로 고쳐 통과한 케이스 수 — 통과 · 실패 숫자는 그대로 둔다 (도메인/BTS §8.15 B)
      autoFixed: 자동수정.get(Number(r.run_id))?.length ?? 0,
      devices: r.devices,
      mobileDevices: r.mobile_devices,
    })),
    ...머리,
  };
}

export interface EvidenceSummary {
  id: number;
  format: string;
  // PENDING | READY | FAILED. 화면의 버튼 문구가 이 값으로 갈린다 (SPEC §6 · §8.4)
  status: string;
  // PENDING·FAILED 면 파일이 아직 없다
  filePath: string | null;
  error: string | null;
  generatedAt: string;
}

export interface RunApiDoc {
  apiDocVersion: number | null;
  apiDocNote: 'DIFFERS' | 'FETCH_FAILED' | null;
}

/** 앱 항목이 폰에서 읽은 앱 판 · 빌드 코드. 화면이 실행의 빌드 번호와 비교해 「다른 빌드가 깔려 있었다」를 단다 (도메인/실행 §3.11) */
export interface 폰에깔린앱 {
  appVersion: string | null;
  appBuild: string | null;
}

export async function findRun(
  runId: number,
): Promise<(RunSummary & RunApiDoc & { deviceCount: number; deviceSerials: string[]; devices: string[]; items: (RunItemSummary & { rerun: 다시실행칸 | null; failure: 항목실패 | null; authoringTrial: 작성때 | null; device2: DeviceInfo | null })[]; evidence: EvidenceSummary[]; installedApps: 폰에깔린앱[]; mobileDevices: string[]; autoFixedCases: string[] }) | null> {
  const pool = await db();
  // 시나리오 실행은 run_item 이 없어 케이스 모양이 비어 나온다. 번호가 맞아도 없는 실행으로 본다 (도메인/시나리오 §3.7 결정 10)
  // 폰 모델은 목록 줄과 같은 칸이다 — 화면이 「실패 다시 실행」 창에 그 실행의 모바일 실행 위치를 미리 고른다 (도메인/실행 §8.10)
  const runs = await pool.query<RawRun & { api_doc_version: number | null; api_doc_note: RunApiDoc['apiDocNote']; mobile_devices: string[]; devices: string[]; device_count: number; device_serials: string[] }>(
    `SELECT ${RUN_COLUMNS}, r.api_doc_version, r.api_doc_note, r.device_count, r.device_serials, ${DEVICE_COLUMN} FROM test_run r LEFT JOIN LATERAL ${지금항목('o.run_id = r.run_id', 자동수정실행빼기)} i ON true
      WHERE r.run_id = $1 AND ${종류조건('case')} GROUP BY r.run_id`,
    [runId],
  );
  const row = runs.rows[0];
  if (row === undefined) return null;

  // 한 건 실행이 덮은 항목은 그 한 건 항목으로 바꿔 끼워 싣는다 — 원래 결과는 rerun.original 로 연다 (도메인/실행 §7)
  const items = await pool.query<RawItem & 다시실행원재료 & { device2: DeviceInfo | null }>(
    `SELECT ${ITEM_COLUMNS}, i.device2, ${다시실행칸들} FROM ${지금항목('o.run_id = $1', 자동수정실행빼기)} i ${단위붙이기} ORDER BY i.tc_id, i.platform`,
    [runId],
  );
  // 프로시저 줄의 사유 글은 그 실행 단위의 모든 케이스 비밀값으로 가린다 — 가릴 글이 있는 줄(사유가 있거나 Fail 이유를 싣는 줄)만 읽는다 (공통/4 「테스트 프로시저 표」)
  // 이유는 실행이 끝난 뒤에만 싣는다 — 도는 실행은 화면이 2초마다 다시 읽는데 그때마다 Fail 줄의 절차를 다 읽으면 실패가 쌓일수록 무거워진다(실행 하나가 5000줄까지다)
  const 끝났나 = row.status !== 'RUNNING';
  const 비밀들 = await 단위비밀들([...new Set(items.rows.filter((r) => r.proc_id !== null && (r.error !== null || (끝났나 && 이유줄인가(r)))).map((r) => Number(r.exec_id)))]);
  const [이유, 작성때] = await Promise.all([실패이유들(pool, 끝났나 ? items.rows : [], 비밀들), 작성때들(pool, 끝났나 ? items.rows : [], runId)]);
  // 둘 다 못 읽은 폰은 뺀다 — 비교할 것이 없다. 빌드 번호가 없는 실행은 비교할 상대가 없어 읽지 않는다(도는 동안 화면이 이 통로를 거듭 부른다)
  const 깔린 =
    row.build_no === null
      ? { rows: [] }
      : await pool.query<{ app_version: string | null; app_build: string | null }>(
          `SELECT DISTINCT device->>'appVersion' AS app_version, device->>'appBuild' AS app_build FROM run_item
            WHERE run_id = $1 AND COALESCE(device->>'appVersion', device->>'appBuild') IS NOT NULL ORDER BY 1, 2`,
          [runId],
        );

  return {
    ...toRun(row),
    // API 애플리케이션 실행만 찬다 — 실행 시작 때 비교한 문서 버전 · 한 줄 (도메인/API §3.8 「실행 시작 때 견주기」)
    apiDocVersion: row.api_doc_version,
    apiDocNote: row.api_doc_note,
    // 대수 · 실행 창에서 선택한 디바이스(다시 실행 창이 미리 선택한다) · 실행된 디바이스 모델 · 항목의 둘째 디바이스 (도메인/실행 §7 · §3.2 "멀티 디바이스 실행")
    deviceCount: row.device_count,
    deviceSerials: row.device_serials, devices: row.devices,
    items: items.rows.map((r) => ({ ...toItem(r, 비밀들.get(Number(r.exec_id))), rerun: 다시실행칸으로(r), failure: 이유.get(Number(r.history_id)) ?? null, authoringTrial: (이유.get(Number(r.history_id)) ?? null) !== null ? (작성때.get(r.tc_id) ?? null) : null, device2: r.device2 })),
    // 「수정 후 통과」 카드의 케이스 — 항목은 고치기 전 결과라 [실패 N건 다시 실행]이 이것을 뺀다 (도메인/BTS §8.15 B)
    autoFixedCases: (await 자동수정케이스들([runId])).get(runId) ?? [],
    evidence: await 증적목록(runId),
    installedApps: 깔린.rows.map((r) => ({ appVersion: r.app_version, appBuild: r.app_build })),
    mobileDevices: row.mobile_devices,
  };
}

// 증적 표는 리포팅 소유지만 읽기는 여기서 한다. §3.3 이 막은 것은 그쪽의 write 다.
// 시나리오 결과 응답(scenario/runRoutes.ts)도 같은 모양을 실어 화면이 증적 칸 하나로 둘 다 그린다 (도메인/시나리오 §7)
export async function 증적목록(runId: number): Promise<EvidenceSummary[]> {
  const pool = await db();
  const evidence = await pool.query<{
    id: string;
    format: string;
    status: string;
    file_path: string | null;
    error: string | null;
    generated_at: Date;
  }>('SELECT id, format, status, file_path, error, generated_at FROM evidence_document WHERE run_id = $1 ORDER BY id', [
    runId,
  ]);
  return evidence.rows.map((e) => ({
    id: Number(e.id),
    format: e.format,
    status: e.status,
    filePath: e.file_path,
    error: e.error,
    generatedAt: e.generated_at.toISOString(),
  }));
}

interface RawStep {
  seq: number;
  title: string;
  status: ItemStatus;
  duration_ms: number | null;
  assertions: StepResult['assertions'];
  line: number | null;
  screenshot_path: string | null;
  http_trace: StepResult['httpTrace'] | null;
  error: StepResult['error'] | null;
  shape_checks: StepResult['shapeChecks'] | null;
}

// 저장할 때 StepResult를 컬럼으로 흩었으므로 읽을 때 같은 모양으로 되돌린다 (SPEC §5.1)
function toStep(row: RawStep, 비밀: string[]): StepResult {
  return {
    seq: row.seq,
    title: row.title,
    status: row.status,
    durationMs: row.duration_ms ?? 0,
    assertions: 가린다(row.assertions, 비밀) as StepResult['assertions'],
    ...(row.line === null ? {} : { line: row.line }),
    ...(row.screenshot_path === null ? {} : { screenshotPath: row.screenshot_path }),
    ...(row.http_trace === null ? {} : { httpTrace: 가린다(row.http_trace, 비밀) as StepResult['httpTrace'] }),
    ...(row.error === null ? {} : { error: 가린다(row.error, 비밀) as StepResult['error'] }),
    // 문제 줄에 enum 밖 응답 값이 들 수 있어 절차 기록처럼 가린다 (도메인/API §3.8)
    ...(row.shape_checks === null ? {} : { shapeChecks: 가린다(row.shape_checks, 비밀) as StepResult['shapeChecks'] }),
  };
}

export async function findItem(runId: number, historyId: number): Promise<RunItemDetail | null> {
  const pool = await db();
  const rows = await pool.query<RawItem & { run_id: string; run_title: string; precondition: string[]; exec_error: RawItem['error']; verify_statements: string[] | null }>(
    `SELECT ${ITEM_COLUMNS}, i.run_id, r.title AS run_title, i.precondition, i.verify_statements, e.error AS exec_error
       FROM run_item i JOIN test_run r ON r.run_id = i.run_id ${단위붙이기}
      WHERE i.run_id = $1 AND i.history_id = $2`,
    [runId, historyId],
  );
  const row = rows.rows[0];
  if (row === undefined) return null;

  const steps = await pool.query<RawStep>(
    `SELECT seq, title, status, duration_ms, assertions, line, screenshot_path, http_trace, error, shape_checks
       FROM run_item_step WHERE history_id = $1 ORDER BY seq`,
    [historyId],
  );

  const 비밀 = row.proc_id === null ? 항목비밀(row) : ((await 단위비밀들([Number(row.exec_id)])).get(Number(row.exec_id)) ?? 항목비밀(row));
  const 절차들 = steps.rows.map((s) => toStep(s, 비밀));
  return {
    ...toItem(row, 비밀),
    runId: Number(row.run_id),
    runTitle: row.run_title,
    precondition: row.precondition,
    expected: 가린값들(row.expected, row.expected_schema),
    expectedSchema: row.expected_schema,
    verifyStatements: row.verify_statements,
    steps: 절차들,
    // 케이스 판정 밖의 사유 — 케이스는 다 판정이 났는데 테스트 파일이 오류로 끝났거나 프로세스가 통째로 끊겼다. 옛 형태 케이스는 사유가 케이스 줄에 있어 null 이다
    execError: row.proc_id === null || row.exec_error === null ? null : (가린다(row.exec_error, 비밀) as RawItem['error']),
    // 절차는 이미 가렸다. 항목 오류는 원문이라 한 줄을 고를 때 가린다
    failure: 항목실패를가른다(
      { status: row.status, finished: row.finished_at !== null, error: row.error, steps: 절차들 },
      (글) => 가린다(글, 비밀) as string,
    ),
  };
}
