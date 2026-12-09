// 기획서대로 다시 쓰기 통로 — 미리 보기(dryRun)와 작성 행 세우기 (도메인/작성-케이스 "★ 기획서대로 다시 쓰기" · 작성 §7)
// 나누기 · 제외는 rewrite.ts 의 순수 함수 하나가 한다. 여기는 카탈로그 · 열린 요청을 읽고 잠금 안에서 행을 세운다

import type { PrdItem } from '@platform/kit';
import type { FastifyInstance } from 'fastify';
import type { Pool, PoolClient } from 'pg';

import { 기준판 } from '../prd/store.js';
import { 뿌리최신식 } from './chainSql.js';
import { 사슬식, 최신식 } from './history.js';
import { 열린작성 } from './openRoots.js';
import { type 나눈결과, type 다시쓸후보, 다시쓰기나누기, 다시쓰기받는상한, type 쥔요청 } from './rewrite.js';
import { 서비스번호 } from './routes.js';
import { db, 줄세우기 } from './store.js';

type 읽는손 = Pick<Pool | PoolClient, 'query'>;

/** 본문 { tcIds, dryRun? } 검사. 이 애플리케이션 접두사가 아니면 그 tcId 로 거절한다 */
function 본문읽기(본문: unknown, 접두사: string): { tcIds: string[]; dryRun: boolean } | { detail: string } {
  const b = typeof 본문 === 'object' && 본문 !== null ? (본문 as Record<string, unknown>) : {};
  if (!Array.isArray(b.tcIds) || (b.dryRun !== undefined && typeof b.dryRun !== 'boolean')) return { detail: '' };
  const 틀린 = b.tcIds.find((x) => typeof x !== 'string' || !x.startsWith(`${접두사}-`));
  if (틀린 !== undefined) return { detail: typeof 틀린 === 'string' ? 틀린 : '' };
  // 같은 tcId 는 한 번으로 본 뒤 상한을 센다 (작성-통로 §7)
  const tcIds = [...new Set(b.tcIds as string[])];
  if (tcIds.length === 0 || tcIds.length > 다시쓰기받는상한) return { detail: '' };
  return { tcIds, dryRun: b.dryRun === true };
}

/**
 * 선택한 케이스와 그 요구사항, 든 프로시저의 활성 케이스. 카탈로그에 없는 tcId 를 하나라도 주면 그것.
 * 요구사항 문장 · 상태는 에이전트가 따르는 기준 버전(없으면 현재 버전)에서 읽는다 — 다시 쓰기는 삭제 작성처럼 기준 버전으로 실행한다(scripts/authoring-run.ts).
 * 두 버전에서 문장 · 상태가 다른 요구사항에 연결된 케이스는 changed 로 표시한다
 */
async function 후보읽기(손: 읽는손, 서비스: number, tcIds: string[]): Promise<{ 후보들: 다시쓸후보[]; 프로시저케이스: Map<string, string[]> } | { 없음: string }> {
  // 트랜잭션 연결 하나로도 부르므로 차례로 묻는다 — 한 연결에 동시에 보내면 pg 가 막는다(pg@9)
  const 케이스 = await 손.query<{ tc_id: string; name: string; is_active: boolean; proc_id: string | null; proc_name: string | null }>(
    'SELECT tc_id, name, is_active, proc_id, proc_name FROM test_case WHERE tc_id = ANY($1::text[])',
    [tcIds],
  );
  const 요구 = await 손.query<{ tc_id: string; req_id: string; axis: string }>('SELECT tc_id, req_id, axis FROM req_case WHERE service_id = $1 AND tc_id = ANY($2::text[]) ORDER BY req_id', [서비스, tcIds]);
  const 판 = await 손.query<{ items: PrdItem[] }>('SELECT items FROM prd_version WHERE service_id = $1 ORDER BY version DESC LIMIT 1', [서비스]);
  // ponytail: 기준판은 풀에서 따로 읽는다(트랜잭션 밖). 세우는 사이에 반영이 끝나면 한 버전 차이가 날 수 있다 — 그때는 집기 뒤 에이전트가 새 기준으로 실행한다
  const 기준 = await 기준판(서비스);
  const 행들 = new Map(케이스.rows.map((r) => [r.tc_id, r]));
  const 없음 = tcIds.find((t) => !행들.has(t));
  if (없음 !== undefined) return { 없음 };
  const 지금항목 = new Map((판.rows[0]?.items ?? []).map((x) => [x.reqId, x]));
  const 항목 = 기준 === null ? 지금항목 : new Map(기준.items.map((x) => [x.reqId, x]));
  const 후보들 = tcIds.map((t) => {
    const r = 행들.get(t)!;
    const reqs = 요구.rows.filter((q) => q.tc_id === t).map((q) => ({ reqId: q.req_id, axis: q.axis, text: 항목.get(q.req_id)?.text ?? null, status: 항목.get(q.req_id)?.status ?? null }));
    const changed = reqs.some((q) => q.text !== (지금항목.get(q.reqId)?.text ?? null) || q.status !== (지금항목.get(q.reqId)?.status ?? null));
    return { tcId: t, name: r.name, active: r.is_active, procId: r.proc_id, procName: r.proc_name, reqs, changed };
  });
  const 프로시저들 = [...new Set(후보들.flatMap((c) => (c.procId === null ? [] : [c.procId])))];
  const 같은 = 프로시저들.length === 0 ? { rows: [] } : await 손.query<{ tc_id: string; proc_id: string }>('SELECT tc_id, proc_id FROM test_case WHERE is_active AND proc_id = ANY($1::text[])', [프로시저들]);
  const 프로시저케이스 = new Map<string, string[]>();
  for (const r of 같은.rows) 프로시저케이스.set(r.proc_id, [...(프로시저케이스.get(r.proc_id) ?? []), r.tc_id]);
  return { 후보들, 프로시저케이스 };
}

const 글목록 = (값: unknown, 칸?: string): string[] =>
  Array.isArray(값) ? 값.flatMap((x) => { const v = 칸 === undefined ? x : (x as Record<string, unknown> | null)?.[칸]; return typeof v === 'string' ? [v] : []; }) : [];

/**
 * 케이스나 프로시저를 쥔 열린 요청 — 케이스 고치기(`params.edits`, 열림은 edit-routes.ts 세우기와 같다) ·
 * 무엇을 고칠지 정한 작성(삭제 · 테스트 수정 · 다시 쓰기) · 다 쓰고 반영 전인 작성의 `result.cases`(파일로 프로시저를 안다). 열림은 openRoots.ts 와 같다
 */
async function 쥔요청읽기(손: 읽는손, 서비스: number): Promise<쥔요청[]> {
  const 고치기 = await 손.query<{ id: string; edits: unknown }>(
      `WITH RECURSIVE ${사슬식("service_id = $1 AND kind = 'EDIT' AND discarded_at IS NULL")}
       SELECT r.id, r.params->'edits' AS edits FROM authoring_request r
        WHERE r.service_id = $1 AND r.kind = 'EDIT' AND r.discarded_at IS NULL
          AND NOT EXISTS (SELECT 1 FROM authoring_request m
                           WHERE m.id = ${최신식('(SELECT id FROM 사슬 WHERE root_id = r.id)')} AND m.kind = 'MERGE' AND m.status = 'DONE')`,
      [서비스],
  );
  const 작성 = await 손.query<{ root_id: string; params: Record<string, unknown> | null; written: unknown }>(
      `WITH RECURSIVE ${뿌리최신식("service_id = $1 AND kind = 'AUTHOR' AND discarded_at IS NULL")}
       SELECT 뿌리.root_id, r.params,
              CASE WHEN m.kind = 'MERGE' AND m.status IN ('PENDING', 'RUNNING') OR m.kind <> 'MERGE' AND m.status = 'DONE' THEN d.result->'cases' END AS written
         FROM 뿌리
         JOIN authoring_request m ON m.id = 뿌리.latest
         JOIN authoring_request r ON r.id = 뿌리.root_id
         JOIN authoring_request d ON d.id = CASE WHEN m.kind = 'MERGE' THEN m.source_id ELSE m.id END
        WHERE m.status IN ('PENDING', 'RUNNING') OR (m.status = 'DONE' AND m.kind <> 'MERGE')`,
      [서비스],
  );
  return [
    ...고치기.rows.map((r) => ({ id: Number(r.id), tcIds: 글목록(r.edits, 'tcId'), procIds: [] })),
    ...작성.rows.map((r) => {
      const p = r.params ?? {};
      const 칸 = (k: string) => (p[k] as { cases?: unknown } | undefined)?.cases;
      const 파일들 = 글목록(r.written, 'file');
      return {
        id: Number(r.root_id),
        tcIds: [...글목록(칸('procDelete')), ...글목록(칸('testFix'), 'tcId'), ...글목록(칸('specRewrite')), ...글목록(r.written, 'tcId')],
        procIds: 파일들.map((f) => f.slice(f.lastIndexOf('/') + 1).replace(/\.spec\.ts$/, '')),
      };
    }),
  ];
}

/** 나눈 요청마다 작성 행을 세운다. 첫 요청은 그때 열린 작성 전부를, 뒤 요청은 앞서 세운 요청까지 기다린다(집기가 specRewrite.after 를 본다) */
async function 세우기(서비스: number, tcIds: string[], 누가: string, 이름: string): Promise<나눈결과 | { 없음: string }> {
  const 손 = await (await db()).connect();
  try {
    await 손.query('BEGIN');
    // 케이스 고치기 세우기와 같은 잠금 차례(고치기 → 열린 작성) — 확인과 넣기 사이에 같은 프로시저를 쥐는 요청이 끼지 않게
    await 손.query(`SELECT pg_advisory_xact_lock(hashtext('authoring-edit'), ($1::bigint % 2147483647)::int)`, [서비스]);
    const 열린 = await 열린작성(서비스, 손);
    const 읽음 = await 후보읽기(손, 서비스, tcIds);
    if ('없음' in 읽음) {
      await 손.query('ROLLBACK');
      return 읽음;
    }
    const 결과 = 다시쓰기나누기(읽음.후보들, await 쥔요청읽기(손, 서비스), 읽음.프로시저케이스);
    const 앞것 = [...열린];
    for (const 요청 of 결과.requests) {
      요청.id = await 줄세우기({ 서비스, kind: 'AUTHOR', 기획서: null, 값: { specRewrite: { cases: 요청.cases.map((c) => c.tcId), after: [...앞것] } }, 누가, 이름 }, 손);
      앞것.push(요청.id);
    }
    await 손.query('COMMIT');
    return 결과;
  } catch (e) {
    await 손.query('ROLLBACK');
    throw e;
  } finally {
    손.release();
  }
}

export default async function authoringRewriteRoutes(app: FastifyInstance): Promise<void> {
  app.post<{ Querystring: { service?: string }; Body: unknown }>('/authoring/rewrites', async (req, reply) => {
    const 서비스 = await 서비스번호(req, reply);
    if (서비스 === null) return reply;
    const 본문 = 본문읽기(req.body, req.query.service ?? '');
    if ('detail' in 본문) return reply.code(400).send({ error: 'BAD_REWRITE', detail: 본문.detail });
    if (본문.dryRun) {
      const pool = await db();
      const 읽음 = await 후보읽기(pool, 서비스, 본문.tcIds);
      if ('없음' in 읽음) return reply.code(400).send({ error: 'BAD_REWRITE', detail: 읽음.없음 });
      return reply.send(다시쓰기나누기(읽음.후보들, await 쥔요청읽기(pool, 서비스), 읽음.프로시저케이스));
    }
    // 부른 사람은 본문에 안 싣는다. 로그인한 세션에서 채운다 — 케이스 고치기와 같다
    const 결과 = await 세우기(서비스, 본문.tcIds, req.user?.username ?? '', req.user?.displayName ?? '');
    if ('없음' in 결과) return reply.code(400).send({ error: 'BAD_REWRITE', detail: 결과.없음 });
    return reply.code(201).send(결과);
  });
}
