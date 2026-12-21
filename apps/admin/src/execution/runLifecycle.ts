// 실행 항목의 결과를 되쓰고 실행 묶음을 닫는다 — 항목 완료 · 중단 · 재기동 복구 (SPEC §3.2 · §7)

import { rm } from 'node:fs/promises';
import { join } from 'node:path';

import { PC_PLATFORMS, runDir, type CaseResult, type ElementCheck, type ExecuteResponse, type FpsSample, type Platform, type StepResult } from '@platform/kit';

import type { Pool, PoolClient } from 'pg';

import { jsonb에맞춘다 } from '../jsonbText.js';
import { QA리포트를맡긴다 } from '../reporting/qaReport.js';

import { 게임결과를넣는다 } from './gameResult.js';
import { 판정아닌이유를가른다 } from './notVerdict.js';

// DATABASE_URL이 없으면 db/index.ts가 import 시점에 던진다. 풀은 실제로 쓸 때 가져온다 (catalog/store.ts와 같은 방식)
async function db(): Promise<Pool> {
  const { pool } = await import('../db/index.js');
  return pool;
}

const INSERT_STEP = `
  INSERT INTO run_item_step (history_id, seq, title, status, duration_ms, assertions, line, screenshot_path, http_trace, error, shape_checks, started_at)
  VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
  ON CONFLICT (history_id, seq) DO NOTHING`;

function stepValues(historyId: number, step: StepResult): unknown[] {
  return [
    historyId,
    step.seq,
    step.title,
    step.status,
    step.durationMs,
    JSON.stringify(step.assertions),
    step.line ?? null,
    step.screenshotPath ?? null,
    step.httpTrace === undefined ? null : JSON.stringify(step.httpTrace),
    step.error === undefined ? null : JSON.stringify(step.error),
    step.shapeChecks === undefined ? null : JSON.stringify(step.shapeChecks),
    // 안정화 지표가 게임 오류 시각으로 단계를 맞춘다 (도메인/안정화 §3.15 「지문」 단계)
    step.startedAt ?? null,
  ];
}

// API × 응답 코드 사본 (도메인/API §3.8 「API 커버리지」). 케이스의 줄은 그 실행의 애플리케이션 것만 건드린다
const API호출지우기 = `
  DELETE FROM api_call_seen a USING run_item i JOIN test_run r ON r.run_id = i.run_id
   WHERE i.history_id = $1 AND a.service_id = r.service_id AND a.tc_id = i.tc_id`;
const API호출넣기 = `
  INSERT INTO api_call_seen (service_id, tc_id, method, path, status, no_shape, run_id)
  SELECT r.service_id, i.tc_id, x.method, x.path, x.status, x.no_shape, i.run_id
    FROM run_item i JOIN test_run r ON r.run_id = i.run_id,
         jsonb_to_recordset($2::jsonb) AS x(method text, path text, status int, no_shape boolean)
   WHERE i.history_id = $1
  ON CONFLICT (service_id, tc_id, method, path, status) DO UPDATE SET no_shape = EXCLUDED.no_shape, run_id = EXCLUDED.run_id, seen_at = now()`;

/** 객체가 아니면 칸 제약(jsonb_typeof = 'object')에 걸려 판정 · 절차까지 되돌려진다 — 곁들이는 값만 버린다. E2E 시나리오 결과 저장도 쓴다 */
export const 기기칸 = (device: unknown): string | null =>
  typeof device === 'object' && device !== null && !Array.isArray(device) ? JSON.stringify(device) : null;

/** 항목에 남기는 게임 요소 대조 상한 — 표 전 줄을 대조하는 케이스는 수천 줄이라 실패 카드마다 다 실으면 무거워진다 */
export const 대조상한 = 200;

/**
 * 지도에는 열쇠마다 마지막 것만 남는다 — 항목에는 받은 줄을 남긴다. 다른 줄을 앞에 두고 상한에서 자른다(찾는 것은 다른 줄이다).
 * 형태가 틀린 줄은 버린다 — 화면이 key · same 을 바로 읽는다. 비면 NULL 이다
 */
export function 대조칸(checks: unknown): string | null {
  if (!Array.isArray(checks)) return null;
  const 줄들 = checks.filter(
    (c): c is ElementCheck => typeof c === 'object' && c !== null && typeof (c as ElementCheck).key === 'string' && typeof (c as ElementCheck).same === 'boolean',
  );
  const 고른것 = [...줄들.filter((c) => !c.same), ...줄들.filter((c) => c.same)].slice(0, 대조상한);
  return 고른것.length === 0 ? null : JSON.stringify(고른것);
}

/** 항목에 남기는 FPS 줄 상한 — 1초에 한 줄이라 30분이다. 제한 시간이 긴 항목도 실패 카드 하나가 무거워지지 않게 앞에서 자른다 */
export const FPS상한 = 1_800;

/** 형태가 틀린 줄은 버린다 — 화면이 seq · fps 를 바로 읽는다. 읽은 초가 하나도 없으면 NULL 이다 */
export function FPS칸(fps: unknown): string | null {
  if (!Array.isArray(fps)) return null;
  const 줄들 = fps
    .filter(
      (f): f is FpsSample =>
        typeof f === 'object' && f !== null && Number.isInteger((f as FpsSample).seq) && ((f as FpsSample).fps === null || Number.isFinite((f as FpsSample).fps)),
    )
    .slice(0, FPS상한);
  return 줄들.some((f) => f.fps !== null) ? JSON.stringify(줄들.map(({ seq, fps: 값 }) => ({ seq, fps: 값 }))) : null;
}

/** 받은 API × 응답 코드. 같은 것을 여러 번 불렀어도 한 줄이다 */
export function 받은API(steps: readonly StepResult[]): { method: string; path: string; status: number; no_shape: boolean }[] {
  const 줄 = new Map<string, { method: string; path: string; status: number; no_shape: boolean }>();
  for (const c of steps.flatMap((s) => s.shapeChecks ?? [])) {
    줄.set(`${c.method} ${c.path} ${c.status}`, { method: c.method, path: c.path, status: c.status, no_shape: c.result === 'NO_SHAPE' });
  }
  return [...줄.values()];
}

/** 케이스 줄 하나에 적을 결과 — 러너 답의 케이스 한 건에 실행 단위에 한 벌인 것(기기 · FPS)을 붙인 것이다 */
export type 줄결과 = Omit<CaseResult, 'tcId'> & Pick<ExecuteResponse, 'historyId' | 'device' | 'device2' | 'fps'>;

// kit 이 ISO 로 적지만 러너 답은 밖에서 온 값이다 — 날짜가 아닌 글이 오면 그 칸만 비운다. 그대로 넣으면 형 변환 오류로 실행 단위의 판정이 통째로 되돌려진다
const 시각 = (v: string | undefined): string | null => (v !== undefined && !Number.isNaN(Date.parse(v)) ? v : null);

/**
 * 케이스 줄 하나를 닫고 절차 · 받은 API · 게임 기록을 넣는다. 이미 닫힌 줄이면 아무것도 안 넣고 false 다 — 먼저 닫힌 쪽이 이긴다.
 * 트랜잭션은 부르는 쪽이 연다 — 옛 형태는 줄 하나, 프로시저는 실행 단위의 줄 전부가 한 묶음이다 (공통/4 「테스트 프로시저 표」)
 */
export async function 케이스줄을닫는다(client: PoolClient, historyId: number, result: 줄결과): Promise<boolean> {
  // 아래 CLOSE_UNFINISHED와 같은 규칙이다 — 닫는 UPDATE에는 언제나 AND finished_at IS NULL 을 붙인다.
  // 사람이 멈춘 직후에는 그 항목의 러너 호출이 이미 나가 있어 응답이 뒤늦게 도착한다
  const closed = await client.query(
    `UPDATE run_item SET status = $2, duration_ms = $3, error = $4, device = $5, element_checks = $6, fps = $7,
            blocked_by = $8, case_started_at = $9, case_finished_at = $10, device2 = $11, finished_at = now()
      WHERE history_id = $1 AND finished_at IS NULL`,
    [
      historyId,
      result.status,
      result.durationMs,
      result.error === undefined ? null : JSON.stringify(result.error),
      기기칸(result.device),
      대조칸(result.elementChecks),
      FPS칸(result.fps),
      // 막은 케이스는 Blocked 줄에만 적는다 (공통/4 「테스트 프로시저 표」 run_item.blocked_by)
      판정아닌이유를가른다(result.status, result.error?.message) === 'BLOCKED' ? (result.blockedBy ?? null) : null,
      시각(result.startedAt),
      시각(result.finishedAt),
      // 멀티 디바이스 케이스의 둘째 디바이스 (공통/4 "멀티 디바이스 칸")
      기기칸(result.device2),
    ],
  );
  // 절차 기록도 넣지 않는다 — 묶음은 ABORTED인데 절차만 PASS로 쌓이면 증적이 어긋난다
  if (closed.rowCount === 0) return false;
  for (const step of result.steps) {
    await client.query(INSERT_STEP, stepValues(historyId, step));
  }
  // 통과면 그 케이스 줄을 이번 것으로 갈아 끼운다 — 케이스를 고쳐 더 안 부르는 API 가 남지 않게.
  // 실패면 지운다 — 깨진 케이스가 지난 통과로 덮은 것처럼 남지 않게. 미실행은 알 수 없어 그대로 둔다
  if (result.status !== 'NA') {
    await client.query(API호출지우기, [historyId]);
    const 받은것 = result.status === 'PASS' ? 받은API(result.steps) : [];
    if (받은것.length > 0) await client.query(API호출넣기, [historyId, JSON.stringify(받은것)]);
  }
  await 게임결과를넣는다(client, historyId, result);
  return true;
}

export async function finishItem(historyId: number, 받은결과: 줄결과): Promise<void> {
  // 바이너리 응답의 NUL · 잘린 이모지 반쪽이 kit 기록에 그대로 실린다. 하나라도 남으면 판정까지 되돌려진다
  const result = jsonb에맞춘다(받은결과);
  const client = await (await db()).connect();
  try {
    await client.query('BEGIN');
    // 먼저 닫힌 쪽이 이긴다
    if (!(await 케이스줄을닫는다(client, historyId, result))) {
      await client.query('ROLLBACK');
      return;
    }
    // 옛 형태 케이스는 케이스 하나짜리 실행 단위다 — 그 줄이 닫히면 실행 단위도 끝났다. 사유는 케이스 줄에 있어 실행 단위에 또 적지 않는다
    await client.query(
      'UPDATE run_exec e SET finished_at = now() FROM run_item i WHERE i.history_id = $1 AND e.exec_id = i.exec_id AND e.finished_at IS NULL',
      [historyId],
    );
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// 모든 항목이 끝나야 FINISHED다 (SPEC §3.2). 그 조건을 SQL에 박아 부르는 쪽이 세지 않게 한다
// 닫는 UPDATE에는 언제나 AND finished_at IS NULL 을 붙인다. 중단 처리와 러너 응답이 겹칠 수 있고,
// 조건이 없으면 나중에 온 쪽이 먼저 기록된 판정을 덮어쓴다 (SPEC §7.1)
// 안 끝난 케이스 줄을 닫을 때 그 줄이 든 실행 단위도 같이 닫는다 — 이번에 닫은 줄의 것만이다.
// 실행 단위의 끝난 때를 채우기 전(TP-F2-11 전)에 만든 줄은 다 돌았어도 비어 있어, 그 칸만 보고 닫으면 끝까지 돈 것까지 ABORTED 가 된다 (도메인/실행 §3.2 「테스트 프로시저 실행」)
const CLOSE_UNFINISHED = `
  WITH c AS (
    UPDATE run_item
       SET status = 'NA', finished_at = now(), duration_ms = COALESCE(duration_ms, 0),
           error = jsonb_build_object('message', $2::text)
     WHERE run_id = $1 AND finished_at IS NULL
     RETURNING exec_id),
  e AS (
    UPDATE run_exec SET finished_at = now(), error = jsonb_build_object('message', $2::text)
     WHERE exec_id IN (SELECT exec_id FROM c) AND finished_at IS NULL)
  SELECT count(*)::int AS n FROM c`;

// 케이스 쪽 CLOSE_UNFINISHED 와 같은 조건이다 — 먼저 온 기록을 덮지 않는다
const CLOSE_UNFINISHED_PARTS = `
  UPDATE scenario_run_part
     SET status = 'NA', finished_at = now(), duration_ms = COALESCE(duration_ms, 0),
         error = jsonb_build_object('message', 'ABORTED')
   WHERE run_id = $1 AND finished_at IS NULL`;

export interface AbortResult {
  aborted: number;
}

// 이미 끝났거나 이미 멈춘 실행은 다시 멈출 수 없다. 그 사실을 부르는 쪽이 409로 알린다 (SPEC §7)
// 시나리오 실행은 DB 만 닫으면 러너가 계속 돈다. 그래서 여기서 닫지 않고 'SCENARIO' 로 알리면 부르는 쪽이 러너에 끊어 달라 하며 닫는다 (scenario/runAbort.ts · SPEC 실행 §7)
// 호환성 실행도 run_item 이 없어 여기서 닫으면 아무것도 안 끊긴다 — 'COMPAT' 으로 알리면 부르는 쪽이 호환성 가지로 멈춘다 (도메인/호환성 §3.13 「실행」 6)
export async function abortRun(runId: number): Promise<AbortResult | null | 'SCENARIO' | 'COMPAT'> {
  const client = await (await db()).connect();
  try {
    await client.query('BEGIN');

    const run = await client.query<{ status: string; kind: string }>(
      "SELECT status, kind FROM test_run WHERE run_id = $1 FOR UPDATE",
      [runId],
    );
    if (run.rows[0]?.kind === 'SCENARIO' || run.rows[0]?.kind === 'COMPAT') {
      await client.query('ROLLBACK');
      return run.rows[0].kind;
    }
    if (run.rows[0]?.status !== 'RUNNING') {
      await client.query('ROLLBACK');
      return null;
    }

    const closed = await client.query<{ n: number }>(CLOSE_UNFINISHED, [runId, 'ABORTED']);
    // 끝까지 돌아서 끝난 것과 사람이 끊어서 끝난 것은 증적에서 구분돼야 한다 (SPEC §3.2)
    await client.query("UPDATE test_run SET status = 'ABORTED', finished_at = now() WHERE run_id = $1", [runId]);

    await client.query('COMMIT');
    return { aborted: closed.rows[0]?.n ?? 0 };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// 아직 끝나지 않은 항목이 든 실행 단위의 번호. 러너에 끊어 달라고 할 대상이다 — 러너는 실행 단위 번호로 자식을 안다 (SPEC §5.2 「프로시저 실행」 「중단」).
// 옛 형태 케이스는 케이스 줄 번호와 같은 값이고, 프로시저는 케이스 줄 여럿이 번호 하나다. 실행 단위 칸 전의 줄은 케이스 줄 번호다.
// 대기 중인지 도는 중인지 DB로는 갈리지 않으므로 전부에 보낸다 — 러너가 모르는 것은 false를 돌려준다.
// platform 은 맡은 러너를 고르는 데 쓴다 (SPEC 실행 §7)
export async function unfinishedItems(runId: number): Promise<{ historyId: number; platform: Platform }[]> {
  const pool = await db();
  const rows = await pool.query<{ history_id: string; platform: Platform }>(
    'SELECT DISTINCT COALESCE(exec_id, history_id) AS history_id, platform FROM run_item WHERE run_id = $1 AND finished_at IS NULL',
    [runId],
  );
  return rows.rows.map((r) => ({ historyId: Number(r.history_id), platform: r.platform }));
}

// 재기동으로 분배기가 사라지면 그 항목들은 영원히 끝나지 않아 FINISHED 조건이 결코 만족되지 않는다.
// 부팅 직후 한 번 닫는다 (SPEC §3.2)
export async function recoverRunning(): Promise<number> {
  const pool = await db();
  // 호환성 실행은 상태 · 점검 · 잡은 디바이스까지 닫아야 해서 compat/runEngine.ts 호환성다시켜기 가 따로 닫는다
  const running = await pool.query<{ run_id: string }>("SELECT run_id FROM test_run WHERE status = 'RUNNING' AND kind <> 'COMPAT'");
  for (const row of running.rows) {
    await PC영상중간파일을지운다(Number(row.run_id));
    // 시나리오 실행의 부품도 닫는다 (SPEC 실행 §3.2). 실행보다 먼저 — 여기서 죽어도 실행이 RUNNING 으로 남아
    // 다음 기동이 다시 집는다. duration_ms 는 CLOSE_UNFINISHED 와 맞춘다 — 같은 마감이 두 표에서 다르게 보이지 않게
    await pool.query(CLOSE_UNFINISHED_PARTS, [Number(row.run_id)]);
    await pool.query(CLOSE_UNFINISHED, [Number(row.run_id), 'ABORTED']);
    // 위 SELECT 뒤에 러너가 막 FINISHED 로 닫았을 수 있다. 끝까지 돈 실행을 ABORTED 로 덮지 않는다
    await pool.query(
      "UPDATE test_run SET status = 'ABORTED', finished_at = now() WHERE run_id = $1 AND status = 'RUNNING'",
      [Number(row.run_id)],
    );
    void QA리포트를맡긴다({ runId: Number(row.run_id) });
  }
  return running.rowCount ?? 0;
}

// 윈도우 PC 실행 단위를 녹화하다 admin 이 꺼지면 mp4 로 만들고 지우는 단계가 안 돌아 중간 파일(길면 수 GB)이 남는다.
// 변환 도중이었으면 ffmpeg 가 쓰던 임시 mp4(pcVideo.ts mp4로담는다 의 `<중간>.mp4`)도 남는다.
// 실행을 닫는 김에 그 실행의 PC 실행 단위 폴더에서 지운다. 정상으로 끝난 단위에는 파일이 없어 지울 것이 없다 (도메인/게임-연결 §3.10 "증적 · 결과")
// 무엇이 깨져도 던지지 않는다 — 여기서 던지면 뒤 실행들이 RUNNING 으로 남아 다음 기동까지 안 닫힌다. 남은 파일은 화면에 안 보여 로그로만 알린다
async function PC영상중간파일을지운다(runId: number): Promise<void> {
  try {
    const 단위들 = await (await db()).query<{ unit: string }>(
      'SELECT DISTINCT COALESCE(exec_id, history_id) AS unit FROM run_item WHERE run_id = $1 AND platform = ANY($2)',
      [runId, PC_PLATFORMS],
    );
    for (const { unit } of 단위들.rows) {
      const 폴더 = runDir(String(runId), unit);
      for (const 이름 of ['pc-video.ts', 'pc-video.ts.mp4']) await rm(join(폴더, 이름), { force: true });
    }
  } catch (err) {
    console.error(`[pc-video] 실행 ${String(runId)} 의 녹화 중간 파일을 지우지 못했다: ${err instanceof Error ? err.message : String(err)}`);
  }
}

export async function finishRun(runId: number): Promise<void> {
  const pool = await db();
  await pool.query(
    `UPDATE test_run SET status = 'FINISHED', finished_at = now()
      WHERE run_id = $1
        AND status = 'RUNNING'
        AND NOT EXISTS (SELECT 1 FROM run_item WHERE run_id = $1 AND finished_at IS NULL)`,
    [runId],
  );
}
