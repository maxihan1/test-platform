// 탐색 목표 읽고 쓰기. 목록 · 후보 제안 · 직접 추가 · 확정 · 삭제 · AI 일 완료와, 탐색 시작이 같이 쓰는 애플리케이션 잠금 (도메인/탐색적테스트 §3.18 "목표")

import type { PoolClient } from 'pg';

import { 끝내기, 오래된일닫기, 일만들기 } from '../perf/ai.js';
import { 풀, type 묻기 } from '../perf/store.js';
import { 꺼졌나 } from '../scenario/flowJob.js';
import { 배운데이터있나 } from './material.js';
import type { 검토결과, 목표글 } from './shape.js';

// 작성 에이전트가 꺼져 있으면 대기 일을 이만큼 기다리고 닫는다. 흐름 후보와 같은 값이다 (scenario/flowJob.ts)
const 대기닫기분 = 2;
const 최근탐색수 = 20;

/** 이 애플리케이션의 탐색 AI 일 가운데 오래 걸린 것과, 꺼진 에이전트를 기다리는 것을 닫는다. 남은 일이 없으면 표를 훑지 않는다 */
async function 탐색일닫기(서비스: number): Promise<void> {
  const pool = await 풀();
  const r = await pool.query<{ prefix: string; old: boolean }>(
    `SELECT s.prefix, bool_or(j.status = 'QUEUED' AND j.created_at < now() - make_interval(mins => $2)) AS old
       FROM perf_ai_job j JOIN service s ON s.id = j.service_id
      WHERE j.service_id = $1 AND j.kind IN ('EXPLORE_GOALS', 'EXPLORE_REVIEW') AND j.status IN ('QUEUED', 'RUNNING') GROUP BY s.prefix`,
    [서비스, 대기닫기분],
  );
  const 남은 = r.rows[0];
  if (남은 === undefined) return;
  await 오래된일닫기();
  if (!남은.old || !(await 꺼졌나(남은.prefix))) return;
  await pool.query(
    `UPDATE perf_ai_job SET status = 'FAILED', error = '작성 에이전트가 꺼져 있습니다', finished_at = now()
      WHERE service_id = $1 AND kind IN ('EXPLORE_GOALS', 'EXPLORE_REVIEW') AND status = 'QUEUED' AND created_at < now() - make_interval(mins => $2)`,
    [서비스, 대기닫기분],
  );
}

/**
 * 그 애플리케이션의 탐색 잠금 안에서 한 트랜잭션으로 한다. 후보 제안 · 목록 변경 · 탐색 시작이 같은 잠금을 잡아야
 * 같은 때에 눌러도 하나만 된다. 완료되지 못한 AI 일은 잠그기 전에 닫는다. 안에서 닫으면 연결을 하나 더 쥔다
 */
export async function 탐색잠그고<T>(서비스: number, 일: (손: PoolClient) => Promise<T>): Promise<T> {
  await 탐색일닫기(서비스);
  const 손 = await (await 풀()).connect();
  try {
    await 손.query('BEGIN');
    await 손.query(`SELECT pg_advisory_xact_lock(hashtext('explore'), ($1::bigint % 2147483647)::int)`, [서비스]);
    const 값 = await 일(손);
    await 손.query('COMMIT');
    return 값;
  } catch (e) {
    await 손.query('ROLLBACK');
    throw e;
  } finally {
    손.release();
  }
}

/** 대기 중이거나 실행 중인 탐색의 작성 요청 번호. 없으면 null */
export async function 열린탐색(서비스: number, 손: 묻기): Promise<number | null> {
  const r = await 손.query<{ id: string }>(`SELECT id FROM authoring_request WHERE service_id = $1 AND kind = 'EXPLORE' AND status IN ('PENDING', 'RUNNING') LIMIT 1`, [서비스]);
  return r.rows[0] === undefined ? null : Number(r.rows[0].id);
}

/** 후보를 만드는 중인가. 이때 탐색을 시작하면 실행 중인 목표가 목록에서 교체된다 */
export async function 제안중인가(서비스: number, 손: 묻기): Promise<boolean> {
  const r = await 손.query(`SELECT 1 FROM perf_ai_job WHERE service_id = $1 AND kind = 'EXPLORE_GOALS' AND status IN ('QUEUED', 'RUNNING') LIMIT 1`, [서비스]);
  return r.rows.length > 0;
}

export async function 후보제안(서비스: number, who: string): Promise<'OK' | 'EXPLORE_RUNNING' | 'NOT_LEARNED' | 'ALREADY_SUGGESTING'> {
  return 탐색잠그고(서비스, async (손) => {
    if ((await 열린탐색(서비스, 손)) !== null) return 'EXPLORE_RUNNING';
    if (!(await 배운데이터있나(서비스, 손))) return 'NOT_LEARNED';
    if (await 제안중인가(서비스, 손)) return 'ALREADY_SUGGESTING';
    await 일만들기('EXPLORE_GOALS', 서비스, {}, who, false, null, 손);
    return 'OK';
  });
}

/** 검토 일을 세우고 그 번호를 목표에 적는다. 이전 일의 결과는 번호가 달라 적히지 않는다 */
async function 검토맡기기(손: PoolClient, 서비스: number, goalId: number, text: string, who: string): Promise<void> {
  const jobId = await 일만들기('EXPLORE_REVIEW', 서비스, { goalId, text }, who, false, null, 손);
  await 손.query('UPDATE explore_goal SET job_id = $2 WHERE id = $1', [goalId, jobId]);
}

export async function 목표추가(서비스: number, text: string, who: string): Promise<number | 'EXPLORE_RUNNING' | 'NOT_LEARNED'> {
  return 탐색잠그고(서비스, async (손) => {
    if ((await 열린탐색(서비스, 손)) !== null) return 'EXPLORE_RUNNING';
    if (!(await 배운데이터있나(서비스, 손))) return 'NOT_LEARNED';
    const r = await 손.query<{ id: string }>(
      `INSERT INTO explore_goal (service_id, source, angle, text, title, state, created_by) VALUES ($1, 'PERSON', 'MINE', $2, $2, 'REVIEWING', $3) RETURNING id`,
      [서비스, text, who],
    );
    const id = Number(r.rows[0]!.id);
    await 검토맡기기(손, 서비스, id, text, who);
    return id;
  });
}

type 목표행 = { source: 'AI' | 'PERSON'; state: string; how: string; watch: string };

/** 목표 하나를 그 애플리케이션의 잠금 안에서 변경한다. 잠그는 사이 삭제되었을 수 있어 안에서 다시 읽는다 */
async function 목표잠그고<T extends string>(id: number, 일: (손: PoolClient, 목표: 목표행, 서비스: number) => Promise<T>): Promise<T | 'NOT_FOUND' | 'EXPLORE_RUNNING'> {
  const 먼저 = await (await 풀()).query<{ service_id: string }>('SELECT service_id FROM explore_goal WHERE id = $1', [id]);
  if (먼저.rows[0] === undefined) return 'NOT_FOUND';
  const 서비스 = Number(먼저.rows[0].service_id);
  return 탐색잠그고(서비스, async (손) => {
    const r = await 손.query<목표행>('SELECT source, state, how, watch FROM explore_goal WHERE id = $1', [id]);
    if (r.rows[0] === undefined) return 'NOT_FOUND';
    if ((await 열린탐색(서비스, 손)) !== null) return 'EXPLORE_RUNNING';
    return 일(손, r.rows[0], 서비스);
  });
}

export async function 목표다시검토(id: number, text: string, who: string): Promise<'OK' | 'NOT_FOUND' | 'EXPLORE_RUNNING' | 'NOT_PERSON_GOAL'> {
  return 목표잠그고(id, async (손, 목표, 서비스) => {
    if (목표.source !== 'PERSON') return 'NOT_PERSON_GOAL';
    await 손.query(
      `UPDATE explore_goal SET text = $2, title = $2, angle = 'MINE', map_key = NULL, how = '', watch = '', why = '', question = NULL,
              state = 'REVIEWING', confirmed_by = NULL, confirmed_at = NULL WHERE id = $1`,
      [id, text],
    );
    await 검토맡기기(손, 서비스, id, text, who);
    return 'OK';
  });
}

export async function 목표확정(id: number, who: string): Promise<'OK' | 'NOT_FOUND' | 'EXPLORE_RUNNING' | 'NOT_PERSON_GOAL' | 'NOT_REVIEWED'> {
  return 목표잠그고(id, async (손, 목표) => {
    if (목표.source !== 'PERSON') return 'NOT_PERSON_GOAL';
    // 되묻기만 하고 할 일을 못 정한 검토다. 그대로 확정하면 AI 가 할 일을 모른 채 PC 를 쓴다
    if (목표.state !== 'REVIEWED' || 목표.how === '' || 목표.watch === '') return 'NOT_REVIEWED';
    await 손.query(`UPDATE explore_goal SET state = 'READY', confirmed_by = $2, confirmed_at = now() WHERE id = $1`, [id, who]);
    return 'OK';
  });
}

export async function 목표삭제(id: number): Promise<'OK' | 'NOT_FOUND' | 'EXPLORE_RUNNING'> {
  return 목표잠그고(id, async (손) => {
    await 손.query('DELETE FROM explore_goal WHERE id = $1', [id]);
    return 'OK';
  });
}

/**
 * 다듬은 AI 결과로 일을 닫고 목표를 적는다. 가져가지 않았거나 이미 닫힌 일이면 false 이고 목록은 그대로다.
 * 후보 제안은 AI 후보를 모두 교체한다. 검토는 그 목표가 지금 맡긴 일일 때만 적힌다. 그사이 수정하거나 삭제했으면 맞는 줄이 없다
 */
export async function 탐색일끝내기(jobId: number, 서비스: number, kind: 'EXPLORE_GOALS' | 'EXPLORE_REVIEW', output: Record<string, unknown>): Promise<boolean> {
  return 탐색잠그고(서비스, async (손) => {
    if (!(await 끝내기(jobId, { output }, 손))) return false;
    if (kind === 'EXPLORE_REVIEW') {
      const r = output as 검토결과;
      await 손.query(
        `UPDATE explore_goal SET state = 'REVIEWED', angle = $2, map_key = $3, title = $4, how = $5, watch = $6, why = $7, question = $8 WHERE job_id = $1 AND source = 'PERSON'`,
        [jobId, r.map === null ? 'MINE' : 'MAP', r.map, r.title, r.how, r.watch, r.overlap, r.question],
      );
      return true;
    }
    await 손.query(`DELETE FROM explore_goal WHERE service_id = $1 AND source = 'AI'`, [서비스]);
    await 손.query(
      `INSERT INTO explore_goal (service_id, source, angle, map_key, title, how, watch, why, state, rank, job_id, created_by)
       SELECT j.service_id, 'AI', x.g->>'angle', x.g->>'mapKey', x.g->>'title', x.g->>'how', x.g->>'watch', x.g->>'why', 'READY', x.rank, j.id, COALESCE(j.created_by, '')
         FROM perf_ai_job j, jsonb_array_elements($2::jsonb) WITH ORDINALITY AS x(g, rank) WHERE j.id = $1`,
      [jobId, JSON.stringify((output as { goals: 목표글[] }).goals)],
    );
    return true;
  });
}

/** GET /api/explore 의 응답 (도메인/탐색적테스트 §7) */
export interface 탐색목록 {
  learned: boolean;
  suggest: { status: 'NONE' | 'QUEUED' | 'RUNNING' | 'DONE' | 'FAILED'; error: string | null; finishedAt: string | null; stale: boolean };
  goals: {
    id: number; source: 'AI' | 'PERSON'; angle: string; title: string; how: string; watch: string; why: string;
    question: string | null; state: 'REVIEWING' | 'REVIEWED' | 'READY'; failed: boolean; text: string | null;
  }[];
  runs: { id: number; status: string; stopReason: string | null; startedAt: string | null; buildNo: string | null; by: string; goals: number; findings: number; unjudged: number }[];
}

export async function 탐색목록읽기(서비스: number): Promise<탐색목록> {
  await 탐색일닫기(서비스);
  const pool = await 풀();
  const [learned, 제안, 목표, 탐색] = await Promise.all([
    배운데이터있나(서비스),
    // 지금 후보는 마지막으로 완료된 제안의 것이다. 그 제안 뒤에 목표를 하나라도 실행한 탐색이 있으면 후보가 그 결과를 모른다
    pool.query<{ status: 탐색목록['suggest']['status']; error: string | null; finished_at: Date | null; stale: boolean }>(
      `SELECT j.status, j.error, j.finished_at,
              EXISTS (SELECT 1 FROM authoring_request a
                       WHERE a.service_id = $1 AND a.kind = 'EXPLORE' AND a.status IN ('DONE', 'STOPPED', 'FAILED')
                         AND a.finished_at > (SELECT max(d.finished_at) FROM perf_ai_job d WHERE d.service_id = $1 AND d.kind = 'EXPLORE_GOALS' AND d.status = 'DONE')
                         AND EXISTS (SELECT 1 FROM explore_run_goal x WHERE x.request_id = a.id AND x.status = 'DONE')) AS stale
         FROM perf_ai_job j WHERE j.service_id = $1 AND j.kind = 'EXPLORE_GOALS' ORDER BY j.id DESC LIMIT 1`,
      [서비스],
    ),
    pool.query<Omit<탐색목록['goals'][number], 'id'> & { id: string }>(
      `SELECT g.id, g.source, g.angle, g.title, g.how, g.watch, g.why, g.question, g.state, g.text,
              g.state = 'REVIEWING' AND (j.id IS NULL OR j.status = 'FAILED') AS failed
         FROM explore_goal g LEFT JOIN perf_ai_job j ON j.id = g.job_id
        WHERE g.service_id = $1 ORDER BY g.source = 'PERSON' DESC, g.rank, g.id`,
      [서비스],
    ),
    pool.query<{ id: string; status: string; stop_reason: string | null; started_at: Date | null; build_no: string | null; by: string; goals: number; findings: number; unjudged: number }>(
      `SELECT a.id, a.status, a.stop_reason, a.started_at, a.build_no, a.requested_by_name AS by,
              (SELECT count(*)::int FROM explore_run_goal x WHERE x.request_id = a.id) AS goals, f.findings, f.unjudged
         FROM authoring_request a
         CROSS JOIN LATERAL (
           SELECT count(*)::int AS findings, (count(*) FILTER (WHERE f.verdict IS NULL))::int AS unjudged
             FROM explore_finding f JOIN explore_run_goal x ON x.id = f.run_goal_id
            WHERE x.request_id = a.id AND f.repro = 'REPRODUCED') f
        WHERE a.service_id = $1 AND a.kind = 'EXPLORE' ORDER BY a.id DESC LIMIT $2`,
      [서비스, 최근탐색수],
    ),
  ]);
  const s = 제안.rows[0];
  return {
    learned,
    suggest: s === undefined
      ? { status: 'NONE', error: null, finishedAt: null, stale: false }
      : { status: s.status, error: s.error, finishedAt: s.finished_at?.toISOString() ?? null, stale: s.stale },
    goals: 목표.rows.map((g) => ({ ...g, id: Number(g.id) })),
    runs: 탐색.rows.map((r) => ({
      id: Number(r.id), status: r.status, stopReason: r.stop_reason, startedAt: r.started_at?.toISOString() ?? null, buildNo: r.build_no,
      by: r.by, goals: r.goals, findings: r.findings, unjudged: r.unjudged,
    })),
  };
}
