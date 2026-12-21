// 기획서대로 다시 쓰기 통로 — 미리 보기 제외 · 프로시저 단위 나누기 · 열린 요청 제외 · 작성 행 세우기 · 집기 차례 (도메인/작성-케이스 "★ 기획서대로 다시 쓰기")

import Fastify, { type FastifyInstance } from 'fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { 집기 } from './agentStore.js';
import authoringEditRoutes from './edit-routes.js';
import { 목록요약들 } from './listSummary.js';
import authoringRewriteRoutes from './rewrite-routes.js';
import authoringRoutes from './routes.js';

const 접두사 = 'XRW';
// [tcId, procId, 활성, 요구사항 번호]
const 고정: [string, string | null, boolean, string | null][] = [
  ['XRW-FN-001', 'XRW-TP-001', true, 'XRW-REQ-1'],
  ['XRW-FN-002', 'XRW-TP-001', true, 'XRW-REQ-1'],
  ['XRW-FN-003', 'XRW-TP-002', true, 'XRW-REQ-1'],
  ['XRW-FN-004', null, true, 'XRW-REQ-1'],
  ['XRW-FN-005', null, false, 'XRW-REQ-1'],
  ['XRW-FN-006', null, true, null],
  ['XRW-FN-007', null, true, 'XRW-REQ-2'],
];
// 나누기를 보려고 옛 형태 케이스 60건을 더 둔다
const 많은 = Array.from({ length: 60 }, (_, i) => `XRW-FN-${String(100 + i)}`);
const 번호들 = [...고정.map(([t]) => t), ...많은];

describe.skipIf(process.env.DATABASE_URL === undefined)('기획서대로 다시 쓰기 통로', () => {
  let app: FastifyInstance;
  let 서비스 = 0;

  const pool = async () => (await import('../db/index.js')).pool;
  const 보내기 = (tcIds: string[], dryRun?: boolean) =>
    app.inject({ method: 'POST', url: `/api/authoring/rewrites?service=${접두사}`, payload: dryRun === undefined ? { tcIds } : { tcIds, dryRun } });
  const 읽기 = async (id: number) => (await (await pool()).query('SELECT * FROM authoring_request WHERE id = $1', [id])).rows[0];
  const 행수 = async () => Number((await (await pool()).query('SELECT count(*) FROM authoring_request WHERE service_id = $1', [서비스])).rows[0].count);
  const 행넣기 = async (칸: Record<string, unknown>): Promise<number> => {
    const 이름들 = Object.keys(칸);
    const q = await (await pool()).query<{ id: string }>(
      `INSERT INTO authoring_request (service_id, requested_by, requested_by_name, ${이름들.join(', ')})
       VALUES ($1, 'xrw', '다시 쓰기 검사', ${이름들.map((_, i) => `$${String(i + 2)}`).join(', ')}) RETURNING id`,
      [서비스, ...이름들.map((k) => (typeof 칸[k] === 'object' && 칸[k] !== null ? JSON.stringify(칸[k]) : 칸[k]))],
    );
    return Number(q.rows[0]!.id);
  };
  const 바꾸기 = async (id: number, sql: string) => (await pool()).query(`UPDATE authoring_request SET ${sql} WHERE id = $1`, [id]);

  beforeAll(async () => {
    const p = await pool();
    const r = await p.query<{ id: string }>(
      `INSERT INTO service (prefix, name, color, tests_repo, tests_dir, kind)
            VALUES ($1, 'XRW 다시 쓰기 검사용', '#3A5FCD', 'https://github.com/acme/xrw', 'xrw', 'APP')
       ON CONFLICT (prefix) DO UPDATE SET is_active = true RETURNING id`,
      [접두사],
    );
    서비스 = Number(r.rows[0]!.id);
    const items = [
      { reqId: 'XRW-REQ-1', feature: '글쓰기', text: '글을 올리면 목록 맨 위에 보인다', status: 'CONFIRMED' },
      { reqId: 'XRW-REQ-2', feature: '글쓰기', text: '투표 항목 수는 정해지지 않았다', status: 'NEEDS_CHECK' },
    ];
    await p.query(`INSERT INTO prd_version (service_id, version, items, last_no, source, saved_by, saved_by_name) VALUES ($1, 1, $2, 2, 'PERSON', 'xrw', 'xrw')`, [서비스, JSON.stringify(items)]);
    const 줄들: [string, string | null, boolean, string | null][] = [...고정, ...많은.map((t): [string, null, boolean, string] => [t, null, true, 'XRW-REQ-1'])];
    for (const [tcId, procId, 활성, 요구] of 줄들) {
      await p.query(
        `INSERT INTO test_case (tc_id, name, platforms, precondition, file_path, param_schema, expected_schema, is_active, proc_id, proc_seq, proc_name)
         VALUES ($1, $1 || ' 이름', '["android"]', '[]', $2, '{"type":"object","properties":{}}', '{"type":"object","properties":{"title":{"type":"string"}}}', $3, $4, CASE WHEN $4::text IS NULL THEN NULL ELSE 1 END, CASE WHEN $4::text IS NULL THEN NULL ELSE '글쓰기' END)`,
        [tcId, `xrw/${procId ?? tcId}.spec.ts`, 활성, procId],
      );
      if (요구 !== null) await p.query(`INSERT INTO req_case (service_id, req_id, tc_id, axis) VALUES ($1, $2, $3, '정상')`, [서비스, 요구, tcId]);
    }
    app = Fastify();
    app.decorateRequest('user', null);
    app.addHook('preHandler', async (req) => {
      req.user = { username: 'xrw', displayName: '다시 쓰기 검사', role: 'member', dashboard: 'read', mustChangePassword: false, services: [] };
    });
    await app.register(authoringRoutes, { prefix: '/api' });
    await app.register(authoringEditRoutes, { prefix: '/api' });
    await app.register(authoringRewriteRoutes, { prefix: '/api' });
    await app.ready();
  });

  beforeEach(async () => {
    await (await pool()).query('DELETE FROM authoring_request WHERE service_id = $1', [서비스]);
  });

  afterAll(async () => {
    const p = await pool();
    await p.query('DELETE FROM authoring_request WHERE service_id = $1', [서비스]);
    await p.query('DELETE FROM req_case WHERE service_id = $1', [서비스]);
    await p.query('DELETE FROM test_case WHERE tc_id = ANY($1::text[])', [번호들]);
    await p.query('DELETE FROM prd_version WHERE service_id = $1', [서비스]);
    await p.query('DELETE FROM service WHERE id = $1', [서비스]);
    await app.close();
  });

  it('미리 보기는 비활성 · 요구사항 없음 · 확인 필요를 빼고 행을 세우지 않는다', async () => {
    const res = await 보내기(고정.map(([t]) => t), true);
    expect(res.statusCode, res.body).toBe(200);
    const 몸 = res.json();
    expect(몸.excluded).toEqual({ inactive: ['XRW-FN-005'], changed: [], noReq: ['XRW-FN-006'], unconfirmed: ['XRW-FN-007'], open: [] });
    expect(몸.requests).toHaveLength(1);
    expect(몸.requests[0].id).toBeNull();
    expect(몸.requests[0].cases[0]).toEqual({ tcId: 'XRW-FN-001', name: 'XRW-FN-001 이름', procId: 'XRW-TP-001', procName: '글쓰기', reqs: [{ reqId: 'XRW-REQ-1', axis: '정상', text: '글을 올리면 목록 맨 위에 보인다' }] });
    expect(await 행수()).toBe(0);
  });

  it('기획서를 고치고 아직 반영하지 않았으면 그 요구사항에 연결된 케이스는 반영을 기다리는 케이스로 뺀다', async () => {
    const p = await pool();
    const 작성 = await 행넣기({ kind: 'AUTHOR', status: 'DONE', claimed_by: 'xrw', prd_version: 1 });
    await 행넣기({ kind: 'MERGE', source_id: 작성, status: 'DONE', finished_at: new Date() });
    const 바뀐 = [
      { reqId: 'XRW-REQ-1', feature: '글쓰기', text: '글을 올리면 목록 맨 위에 1초 안에 보인다', status: 'CONFIRMED' },
      { reqId: 'XRW-REQ-2', feature: '글쓰기', text: '투표 항목 수는 정해지지 않았다', status: 'NEEDS_CHECK' },
    ];
    await p.query(`INSERT INTO prd_version (service_id, version, items, last_no, source, saved_by, saved_by_name) VALUES ($1, 2, $2, 2, 'PERSON', 'xrw', 'xrw')`, [서비스, JSON.stringify(바뀐)]);
    try {
      const 몸 = (await 보내기(['XRW-FN-004', 'XRW-FN-006'], true)).json();
      expect(몸.excluded.changed).toEqual(['XRW-FN-004']);
      expect(몸.requests).toEqual([]);
    } finally {
      await p.query('DELETE FROM prd_version WHERE service_id = $1 AND version = 2', [서비스]);
    }
  });

  it('보내면 작성 행이 서고 첫 요청은 그때 열린 작성을, 뒤 요청은 앞 요청까지 기다린다 — 50건 넘으면 나눈다', async () => {
    const 열린 = await 행넣기({ kind: 'AUTHOR', status: 'RUNNING', claimed_by: 'xrw', started_at: new Date() });
    const res = await 보내기(['XRW-FN-003', ...많은]);
    expect(res.statusCode, res.body).toBe(201);
    const 몸 = res.json() as { requests: { id: number; cases: { tcId: string }[] }[] };
    expect(몸.requests.map((x) => x.cases.length)).toEqual([31, 30]);
    const [첫, 둘] = 몸.requests.map((x) => x.id);
    const 첫행 = await 읽기(첫!);
    expect([첫행.kind, 첫행.status, 첫행.source_id]).toEqual(['AUTHOR', 'PENDING', null]);
    expect(첫행.params).toEqual({ specRewrite: { cases: 몸.requests[0]!.cases.map((c) => c.tcId), after: [열린] } });
    expect((await 읽기(둘!)).params.specRewrite.after).toEqual([열린, 첫]);
  });

  it('열린 다시 쓰기가 쥔 옛 형태 케이스는 같은 tcId 의 기대값 고치기를 막는다', async () => {
    const id = (await 보내기(['XRW-FN-004'])).json().requests[0].id as number;
    const res = await app.inject({ method: 'POST', url: `/api/authoring/edits?service=${접두사}`, payload: { edits: [{ tcId: 'XRW-FN-004', expected: { title: '값' } }] } });
    expect([res.statusCode, res.json()]).toEqual([409, { error: 'EDIT_OPEN', detail: [id] }]);
  });

  it('같은 프로시저의 다른 케이스를 쥔 열린 고치기가 있으면 그 프로시저 케이스만 빼고 요청 번호를 준다', async () => {
    const 고침 = await 행넣기({ kind: 'EDIT', status: 'PENDING', params: { edits: [{ tcId: 'XRW-FN-002', expected: { title: '값' } }] } });
    const 몸 = (await 보내기(['XRW-FN-001', 'XRW-FN-003'], true)).json();
    expect(몸.excluded.open).toEqual([{ tcId: 'XRW-FN-001', requestId: 고침 }]);
    expect(몸.requests[0].cases.map((c: { tcId: string }) => c.tcId)).toEqual(['XRW-FN-003']);
  });

  it('프로시저 파일을 쓴 반영 전 작성이 있으면 뺀다. 병합되면 안 뺀다', async () => {
    const 쓴 = await 행넣기({ kind: 'AUTHOR', status: 'DONE', claimed_by: 'xrw', result: { cases: [{ tcId: 'XRW-FN-099', file: 'tests/xrw/XRW-TP-002.spec.ts', change: 'CHANGED' }] } });
    expect((await 보내기(['XRW-FN-003'], true)).json().excluded.open).toEqual([{ tcId: 'XRW-FN-003', requestId: 쓴 }]);
    await 행넣기({ kind: 'MERGE', source_id: 쓴, status: 'DONE' });
    expect((await 보내기(['XRW-FN-003'], true)).json().excluded.open).toEqual([]);
  });

  it('열린 다시 쓰기가 쥔 프로시저는 기대값 고치기도 막는다', async () => {
    const id = (await 보내기(['XRW-FN-001'])).json().requests[0].id as number;
    const res = await app.inject({ method: 'POST', url: `/api/authoring/edits?service=${접두사}`, payload: { edits: [{ tcId: 'XRW-FN-002', expected: { title: '값' } }] } });
    expect([res.statusCode, res.json()]).toEqual([409, { error: 'EDIT_OPEN', detail: [id] }]);
    expect((await 보내기(['XRW-FN-002'], true)).json().excluded.open).toEqual([{ tcId: 'XRW-FN-002', requestId: id }]);
  });

  it('다른 애플리케이션 접두사 · 카탈로그에 없는 번호 · 빈 목록은 400 BAD_REWRITE', async () => {
    expect((await 보내기(['XEQ-FN-001'])).json()).toEqual({ error: 'BAD_REWRITE', detail: 'XEQ-FN-001' });
    expect((await 보내기(['XRW-FN-999'], true)).json()).toEqual({ error: 'BAD_REWRITE', detail: 'XRW-FN-999' });
    expect((await 보내기([])).statusCode).toBe(400);
  });

  it('작성 요청 본문에 specRewrite 를 실으면 400, 재실행은 cases 만 물려받는다', async () => {
    const res = await app.inject({ method: 'POST', url: `/api/authoring/requests?service=${접두사}`, payload: { kind: 'AUTHOR', figma: [], params: { specRewrite: { cases: ['XRW-FN-001'], after: [] } } } });
    expect([res.statusCode, res.json()]).toEqual([400, { error: 'BAD_EDIT', detail: 'params.specRewrite' }]);
    const 열린 = await 행넣기({ kind: 'AUTHOR', status: 'FAILED', claimed_by: 'xrw' });
    await 바꾸기(열린, 'discarded_at = now()');
    const id = (await 보내기(['XRW-FN-004'])).json().requests[0].id as number;
    await 바꾸기(id, `status = 'FAILED', finished_at = now(), claimed_by = 'xrw'`);
    const 다시 = await app.inject({ method: 'POST', url: `/api/authoring/requests?service=${접두사}`, payload: { kind: 'RERUN', sourceId: id } });
    expect(다시.statusCode, 다시.body).toBe(201);
    expect((await 읽기((다시.json() as { id: number }).id)).params).toEqual({ specRewrite: { cases: ['XRW-FN-004'], after: [] } });
  });

  it('집기는 앞 요청이 열린 동안 뒤 요청을 안 집고, 읽은 버전을 안 적는다', async () => {
    const [첫, 둘] = (await 보내기(많은)).json().requests.map((x: { id: number }) => x.id) as number[];
    expect((await 집기(서비스, 'xrw'))?.id).toBe(첫);
    expect((await 읽기(첫!)).prd_version).toBeNull();
    expect(await 집기(서비스, 'xrw')).toBeNull();
    await 바꾸기(첫!, 'discarded_at = now()');
    expect((await 집기(서비스, 'xrw'))?.id).toBe(둘);
  });

  it('작성 목록은 케이스 수정 · 기획서대로 다시 쓰기로 읽는다', async () => {
    const id = (await 보내기(['XRW-FN-001', 'XRW-FN-002'])).json().requests[0].id as number;
    await 바꾸기(id, `status = 'DONE', finished_at = now(), claimed_by = 'xrw'`);
    const 요약 = (await 목록요약들(서비스, [id])).get(id)!;
    expect([요약.kind, 요약.what.fix, 요약.what.tcIds, 요약.result?.casesFixed, 요약.from.by]).toEqual(['EDIT', 'REWRITE', ['XRW-FN-001', 'XRW-FN-002'], 2, 'CASES']);
  });
});
