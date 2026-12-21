// 애플리케이션 QA 리포트 다시 만들기 — 실행이 끝날 때마다 그 묶음의 승인 전 버전을 새 재료로 덮거나 승인 뒤면 버전을 올린다 (도메인/리포팅 §3.17 결정 4 · 12 「묶음 · 버전」)

import type { Pool, PoolClient } from 'pg';

import { 리스크일세울까, 리스크일세우기, type 리스크글저장 } from './qaReportAi.js';
import { 첫장을센다, type 묶음 } from './qaReportSummary.js';

async function db(): Promise<Pool> {
  const { pool } = await import('../db/index.js');
  return pool;
}

/** funqaId 는 끝나거나 폐기된 fun QA 작성 — 그 작성이 받은 빌드의 묶음을 다시 만든다 (§3.17 결정 20) */
export type 대상 = { runId: number } | { perfRunId: number } | { funqaId: number };

/** 빌드 번호에 ':' 가 와도 두 묶음이 한 열쇠가 되지 않게 감싼다 (공통/4-데이터모델 「QA 리포트 표」 bundle_key) */
export const 묶음열쇠 = (b: { serviceId: number; env: string; buildNo: string | null; runId?: number; perfRunId?: number }): string =>
  b.buildNo !== null ? `B:${b.serviceId}:${encodeURIComponent(b.env)}:${encodeURIComponent(b.buildNo)}` : b.runId !== undefined ? `R:${b.runId}` : `P:${b.perfRunId}`;

export interface 방아쇠 {
  key: string;
  serviceId: number;
  env: string;
  buildNo: string | null;
  /** 끝난 실행 번호 — 승인한 버전이 이미 담았으면 버전을 올리지 않는다 */
  runId: number | null;
  perfRunId: number | null;
  scheduled: boolean;
}

/** 끝난 실행이 어느 묶음을 다시 만들게 하나. 한 건 실행은 붙은 실행의 묶음이고, 빌드가 다르면 어느 묶음도 아니다 */
async function 방아쇠읽기(pool: Pool, 대: 대상): Promise<방아쇠 | null> {
  if ('funqaId' in 대) {
    // 빌드 없이 앱 파일 경로로 간 fun QA 는 어느 리포트에도 안 든다 — 어느 빌드를 쟀는지 모른다
    const r = (
      await pool.query<{ service_id: string; build_env: string; build_no: string }>(
        'SELECT service_id, build_env, build_no FROM authoring_request WHERE id = $1 AND fun_qa AND build_no IS NOT NULL AND service_id IS NOT NULL',
        [대.funqaId],
      )
    ).rows[0];
    if (r === undefined) return null;
    const b = { serviceId: Number(r.service_id), env: r.build_env, buildNo: r.build_no };
    return { ...b, key: 묶음열쇠(b), runId: null, perfRunId: null, scheduled: false };
  }
  if ('perfRunId' in 대) {
    const r = (await pool.query<{ service_id: string; env: string; build_no: string | null; origin: string }>('SELECT service_id, env, build_no, origin FROM perf_run WHERE id = $1', [대.perfRunId])).rows[0];
    if (r === undefined) return null;
    const b = { serviceId: Number(r.service_id), env: r.env, buildNo: r.build_no };
    return { ...b, key: 묶음열쇠({ ...b, perfRunId: 대.perfRunId }), runId: null, perfRunId: 대.perfRunId, scheduled: r.origin === 'SCHEDULED' };
  }
  const r = (
    await pool.query<{ run_id: string; service_id: string | null; env: string; build_no: string | null; origin: string; a_run: string | null; a_service: string | null; a_build: string | null; a_env: string | null }>(
      `SELECT r.run_id, r.service_id, r.env, r.build_no, r.origin, a.run_id AS a_run, a.service_id AS a_service, a.build_no AS a_build, a.env AS a_env
         FROM test_run r LEFT JOIN test_run a ON a.run_id = r.rerun_of AND r.origin = 'SINGLE' WHERE r.run_id = $1`,
      [대.runId],
    )
  ).rows[0];
  if (r === undefined) return null;
  if (r.origin === 'SINGLE') {
    if (r.a_run === null || r.a_service === null || r.a_build !== r.build_no) return null;
    const b = { serviceId: Number(r.a_service), env: r.a_env!, buildNo: r.a_build };
    return { ...b, key: 묶음열쇠({ ...b, runId: Number(r.a_run) }), runId: Number(r.run_id), perfRunId: null, scheduled: false };
  }
  if (r.service_id === null) return null;
  const b = { serviceId: Number(r.service_id), env: r.env, buildNo: r.build_no };
  return { ...b, key: 묶음열쇠({ ...b, runId: Number(r.run_id) }), runId: Number(r.run_id), perfRunId: null, scheduled: r.origin === 'SCHEDULED' };
}

interface 실행줄 {
  id: string;
  finished: boolean;
  scheduled: boolean;
  finished_at: Date | null;
}

/** 묶음의 실행 — 한 건 실행은 붙은 실행으로 세므로 빼고, 도는 실행은 담지 않고 수만 센다 */
async function 묶음실행들(c: PoolClient, t: 방아쇠): Promise<{ 실행: 실행줄[]; 성능: 실행줄[]; 펀QA: number[] }> {
  // 빌드 없는 묶음은 실행 하나다 — 열쇠의 번호가 그 실행이다
  const 하나 = (앞: string) => (t.key.startsWith(앞) ? Number(t.key.slice(2)) : 0);
  const [곳, 값] = t.buildNo !== null ? ['service_id = $1 AND env = $2 AND build_no = $3', [t.serviceId, t.env, t.buildNo]] : ['', []];
  const 실행 = (
    await c.query<실행줄>(
      `SELECT run_id::text AS id, status <> 'RUNNING' AS finished, origin = 'SCHEDULED' AS scheduled, finished_at FROM test_run
        WHERE origin <> 'SINGLE' AND kind IN ('UI', 'FN', 'SCENARIO', 'COMPAT') AND ${곳 || 'run_id = $1'}`,
      곳 === '' ? [하나('R:')] : 값,
    )
  ).rows;
  const 성능 = (
    await c.query<실행줄>(
      `SELECT id::text AS id, status IN ('DONE', 'STOPPED', 'ERROR') AS finished, origin = 'SCHEDULED' AS scheduled, finished_at FROM perf_run
        WHERE ${곳 || 'id = $1'}`,
      곳 === '' ? [하나('P:')] : 값,
    )
  ).rows;
  // 끝난 fun QA(폐기 안 됨) 전부를 끝난 차례로 — 정기 실행이 아니라 승인 뒤에도 끝나면 버전이 오른다 (§3.17 「fun QA — 묶음 · 결과 요약 · 구획」)
  const 펀QA =
    t.buildNo === null
      ? []
      : (
          await c.query<{ id: string }>(
            `SELECT id FROM authoring_request WHERE service_id = $1 AND build_env = $2 AND build_no = $3 AND fun_qa AND status = 'DONE' AND discarded_at IS NULL
              ORDER BY finished_at, id`,
            값,
          )
        ).rows.map((r) => Number(r.id));
  return { 실행, 성능, 펀QA };
}

interface 버전줄 {
  id: string;
  version: number;
  approved_at: Date | null;
  created_at: Date;
  run_ids: string[];
  perf_run_ids: string[];
  funqa_ids: string[];
}

/**
 * 버전이 담을 실행 — 앞 버전이 담은 것 + 끝난 사람 · CI 실행 + 이 버전을 세운 뒤 끝난 정기 실행.
 * 승인한 뒤 이 버전을 세우기 전에 끝난 정기 실행은 넣지 않는다 — 매일 도는 정기 실행으로 버전이 오르면 승인이 하루를 못 간다 (§3.17 「묶음 · 버전」)
 */
export function 담을실행(줄들: 실행줄[], 앞: readonly string[], 세운때: Date | null): number[] {
  const 앞것 = new Set(앞);
  return 줄들
    .filter((r) => r.finished && (앞것.has(r.id) || !r.scheduled || 세운때 === null || (r.finished_at !== null && r.finished_at >= 세운때)))
    .map((r) => Number(r.id))
    .sort((a, b) => a - b);
}

/** 한 묶음을 다시 만든다. 묶음 열쇠로 트랜잭션 잠금을 잡고 그 안에서 마지막 버전을 다시 읽는다 — 실행 둘이 같이 끝나도 버전이 둘 서지 않는다 */
export async function QA리포트를다시만든다(대: 대상): Promise<다시만든결과> {
  const pool = await db();
  const t = await 방아쇠읽기(pool, 대);
  if (t === null) return '없음';
  return 묶음잠금(pool, t.key, async (c) => (await 잠근채다시만든다(pool, c, t)) ?? '없음');
}

export type 다시만든결과 = '없음' | '그대로' | '고침' | '새 버전';

/** 묶음 열쇠로 트랜잭션 잠금을 잡고 일을 한다. 다시 만들기와 승인이 같은 잠금을 쓴다 (§3.17 「다시 만들기와 승인은 묶음마다 하나씩 돈다」) */
export async function 묶음잠금<T>(pool: Pool, key: string, 일: (c: PoolClient) => Promise<T>): Promise<T> {
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [key]);
    const 값 = await 일(c);
    await c.query('COMMIT');
    return 값;
  } catch (err) {
    await c.query('ROLLBACK');
    throw err;
  } finally {
    c.release();
  }
}

/** 승인이 부를 때의 방아쇠 — 끝난 실행 없이 그 묶음의 마지막 버전을 새 재료로 덮는다 */
export function 리포트방아쇠(q: { bundle_key: string; service_id: string; env: string; build_no: string | null }): 방아쇠 {
  return { key: q.bundle_key, serviceId: Number(q.service_id), env: q.env, buildNo: q.build_no, runId: null, perfRunId: null, scheduled: false };
}

/**
 * 잠금을 잡은 트랜잭션 안에서 다시 만든다. 애플리케이션이 지워졌으면 null.
 * 다시 만든 뒤 도는 실행이 없으면 남은 리스크 AI 일을 세운다(§3.17 「남은 리스크 — AI」). 승인이 부를 때는 세우지 않는다 —
 * 세우면 그 일이 승인을 막는다(AI_PENDING). 승인 직전 판정이 바꾼 숫자는 첫 장에 들고 AI 글은 앞 재료로 쓴 그대로다
 */
export async function 잠근채다시만든다(pool: Pool, c: PoolClient, t: 방아쇠, AI세우기 = true): Promise<다시만든결과 | null> {
  const 서비스 = (await c.query<{ prefix: string; kind: 묶음['serviceKind'] }>('SELECT prefix, kind FROM service WHERE id = $1', [t.serviceId])).rows[0];
  if (서비스 === undefined) return null;
  const 버전들 = (
    await c.query<버전줄>('SELECT id, version, approved_at, created_at, run_ids, perf_run_ids, funqa_ids FROM qa_report WHERE bundle_key = $1 ORDER BY version DESC LIMIT 2', [t.key])
  ).rows;
  const 마지막 = 버전들[0];
  if (마지막?.approved_at != null) {
    const 담음 = t.runId !== null ? 마지막.run_ids.includes(String(t.runId)) : 마지막.perf_run_ids.includes(String(t.perfRunId));
    if (t.scheduled || 담음) return '그대로';
  }
  // 승인 전 버전은 그 앞 버전이 담은 것을 이어 담는다. 승인한 버전 위에는 지금 세우는 새 버전이다
  const 새로 = 마지막 === undefined || 마지막.approved_at !== null;
  const 앞 = 새로 ? 마지막 : 버전들[1];
  // 새 버전의 created_at 도 이 트랜잭션의 now() 라 같은 시계로 비교한다
  const 지금 = (await c.query<{ n: Date }>('SELECT now() AS n')).rows[0]!.n;
  const 세운때 = 앞 === undefined ? null : 새로 ? 지금 : 마지막.created_at;
  const { 실행, 성능, 펀QA: funqaIds } = await 묶음실행들(c, t);
  const runIds = 담을실행(실행, 앞?.run_ids ?? [], 세운때);
  const perfRunIds = 담을실행(성능, 앞?.perf_run_ids ?? [], 세운때);
  // 담았던 fun QA 를 모두 폐기했으면 빈 묶음으로라도 다시 만든다 — 그대로 두면 폐기한 결과가 리포트에 남는다
  if (runIds.length + perfRunIds.length + funqaIds.length === 0 && !(마지막 !== undefined && 마지막.funqa_ids.length > 0)) return '그대로';
  const { summary, performers } = await 첫장을센다(pool, {
    serviceId: t.serviceId,
    prefix: 서비스.prefix,
    serviceKind: 서비스.kind,
    env: t.env,
    buildNo: t.buildNo,
    runIds,
    perfRunIds,
    funqaIds,
    running: [...실행, ...성능].filter((r) => !r.finished).length,
  });
  const 값 = [runIds, perfRunIds, performers, JSON.stringify(summary), summary.overview.serviceName, funqaIds];
  // 승인 뒤 한 건 실행이 붙은 결과를 안 바꿨으면 버전을 올리지 않는다 — 같은 실행 · 같은 첫 장이면 승인한 버전이 그대로 맞다 (§3.17 「한 건 실행」)
  if (새로 && 마지막 !== undefined) {
    const 같음 = (
      await c.query<{ 같음: boolean }>(
        'SELECT run_ids = $1::bigint[] AND perf_run_ids = $2::bigint[] AND performers = $3::text[] AND summary = $4::jsonb AND funqa_ids = $5::bigint[] AS 같음 FROM qa_report WHERE id = $6',
        [...값.slice(0, 4), funqaIds, 마지막.id],
      )
    ).rows[0]?.같음;
    if (같음 === true) return '그대로';
  }
  const 일도된다 = AI세우기 && summary.overview.running === 0;
  if (새로) {
    const 새줄 = await c.query<{ id: string }>(
      `INSERT INTO qa_report (bundle_key, service_id, service_name, env, build_no, run_id, perf_run_id, version, run_ids, perf_run_ids, performers, summary, funqa_ids)
       VALUES ($7, $8, $5, $9, $10, $11, $12, $13, $1, $2, $3, $4, $6) RETURNING id`,
      [
        ...값,
        t.key,
        t.serviceId,
        t.env,
        t.buildNo,
        t.key.startsWith('R:') ? Number(t.key.slice(2)) : null,
        t.key.startsWith('P:') ? Number(t.key.slice(2)) : null,
        (마지막?.version ?? 0) + 1,
      ],
    );
    if (일도된다) await 리스크일세우기(c, { id: 새줄.rows[0]!.id, serviceId: t.serviceId, 앞일: null });
    return '새 버전';
  }
  const 앞것 = (
    await c.query<{ 같음: boolean; ai: 리스크글저장 | null; ai_job_id: string | null; 실패: boolean }>(
      `SELECT q.summary = $1::jsonb AS 같음, q.ai, q.ai_job_id, COALESCE(j.status = 'FAILED', false) AS 실패
         FROM qa_report q LEFT JOIN perf_ai_job j ON j.id = q.ai_job_id WHERE q.id = $2`,
      [값[3], 마지막!.id],
    )
  ).rows[0]!;
  await c.query('UPDATE qa_report SET run_ids = $1, perf_run_ids = $2, performers = $3, summary = $4, service_name = $5, funqa_ids = $6, updated_at = now() WHERE id = $7', [
    ...값,
    마지막!.id,
  ]);
  if (일도된다 && 리스크일세울까({ running: 0, 같은첫장: 앞것.같음, ai: 앞것.ai, aiJobId: 앞것.ai_job_id, 앞일실패: 앞것.실패 })) {
    await 리스크일세우기(c, { id: 마지막!.id, serviceId: t.serviceId, 앞일: 앞것.ai_job_id });
  } else if (!AI세우기 && !앞것.같음 && 앞것.ai !== null && 앞것.ai.editedBy === null) {
    // 승인이 다시 만들어 첫 장이 바뀌었는데 AI 글은 앞 재료로 썼다. 승인이 깨지면 다음 다시 만들기가 「첫 장이 같다」로 보고 넘어가니
    // 일 번호를 비워 다음 다시 만들기가 새로 맡기게 한다 — 승인이 되면 그 버전은 더 안 바뀌어 상관없다
    await c.query('UPDATE qa_report SET ai_job_id = NULL WHERE id = $1', [마지막!.id]);
  }
  return '고침';
}

// 한 번에 하나 — 실행이 몰려 끝나도 연결을 여럿 붙들지 않는다. 앞 일이 깨져도 줄은 계속 돈다
let 줄: Promise<unknown> = Promise.resolve();

/** 실행이 끝난 자리에서 부른다. 깨져도 실행은 이미 끝났다 — 로그만 남기고 다음 실행 끝이 다시 만든다 */
export function QA리포트를맡긴다(대: 대상): Promise<void> {
  const 일 = 줄.then(() => QA리포트를다시만든다(대)).then(
    () => undefined,
    (err: unknown) => {
      console.error(`[qa-report] ${JSON.stringify(대)} 의 QA 리포트를 다시 만들지 못했다: ${err instanceof Error ? err.message : String(err)}`);
    },
  );
  줄 = 일;
  return 일;
}
