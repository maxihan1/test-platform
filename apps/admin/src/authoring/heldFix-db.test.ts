// 남은 Fail 수정 — 반영된 남은 Fail 보류 케이스 목록 · 요청 세우기 · 자동 반영 판정 · PR 없이 끝난 요청 삭제 (작성-케이스 "남은 Fail 수정")
// DATABASE_URL 이 있을 때만 돈다

import Fastify, { type FastifyInstance } from 'fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { 테스트수정결과맞나 } from '../bts/testFix.js';
import authoringHeldFixRoutes, { 남은FailPR없음, 남은Fail병합판정 } from './heldFix.js';

const 접두사 = 'XHF';
const 번호들 = ['XHF-FN-001', 'XHF-FN-002', 'XHF-FN-003', 'XHF-FN-004', 'XHF-FN-005', 'XHF-FN-006', 'XHF-FN-007'];
const 남은 = (tcId: string, 오류 = 'Error: 시간 초과') => ({ tcId, name: `${tcId} 이름`, file: `xhf/${tcId}.spec.ts`, kind: 'ON_HOLD', reason: `보류 — 남은 Fail(${오류})`, fields: [] });

describe.skipIf(process.env.DATABASE_URL === undefined)('남은 Fail 수정', () => {
  let app: FastifyInstance;
  let 서비스 = 0;
  const pool = async () => (await import('../db/index.js')).pool;
  const 행넣기 = async (칸: Record<string, unknown>): Promise<number> => {
    const 이름들 = Object.keys(칸);
    const q = await (await pool()).query<{ id: string }>(
      `INSERT INTO authoring_request (service_id, requested_by, requested_by_name, ${이름들.join(', ')})
       VALUES ($1, 'xhf', '남은 Fail 검사', ${이름들.map((_, i) => `$${String(i + 2)}`).join(', ')}) RETURNING id`,
      [서비스, ...이름들.map((k) => (typeof 칸[k] === 'object' && 칸[k] !== null && !(칸[k] instanceof Date) ? JSON.stringify(칸[k]) : 칸[k]))],
    );
    return Number(q.rows[0]!.id);
  };
  /** 끝난 작성과 그 반영 — 반영 시각 순서가 뒤 작성이 앞 작성을 덮는 기준이다 */
  const 반영된작성 = async (env: string, result: Record<string, unknown>, 분: number, held_input?: Record<string, unknown>): Promise<number> => {
    const id = await 행넣기({ kind: 'AUTHOR', status: 'DONE', env, result, ...(held_input === undefined ? {} : { held_input }) });
    await 행넣기({ kind: 'MERGE', source_id: id, status: 'DONE', finished_at: new Date(Date.UTC(2026, 11, 1, 0, 분)) });
    return id;
  };
  const 보내기 = (method: 'GET' | 'POST') => app.inject({ method, url: `/api/authoring/held-fail?service=${접두사}` });
  const 지우기 = async () => {
    const p = await pool();
    await p.query(`DELETE FROM authoring_request WHERE service_id = $1 AND kind = 'MERGE'`, [서비스]);
    await p.query('DELETE FROM authoring_request WHERE service_id = $1', [서비스]);
  };

  beforeAll(async () => {
    const p = await pool();
    서비스 = Number(
      (
        await p.query<{ id: string }>(
          `INSERT INTO service (prefix, name, color, tests_repo, tests_dir, kind) VALUES ($1, 'XHF 남은 Fail 검사용', '#3A5FCD', 'https://github.com/acme/xhf', 'xhf', 'WEB')
           ON CONFLICT (prefix) DO UPDATE SET is_active = true RETURNING id`,
          [접두사],
        )
      ).rows[0]!.id,
    );
    for (const t of 번호들) {
      await p.query(
        `INSERT INTO test_case (tc_id, name, platforms, precondition, file_path, param_schema, expected_schema, is_active)
         VALUES ($1, $1 || ' 이름', '["desktop"]', '[]', $2, '{"type":"object","properties":{}}', '{"type":"object","properties":{}}', $3)`,
        [t, `xhf/${t}.spec.ts`, t !== 'XHF-FN-006'],
      );
    }
    app = Fastify();
    app.decorateRequest('user', null);
    app.addHook('preHandler', async (req) => {
      req.user = { username: 'xhf', displayName: '남은 Fail 검사', role: 'member', dashboard: 'read', mustChangePassword: false, services: [] };
    });
    await app.register(authoringHeldFixRoutes, { prefix: '/api' });
    await app.ready();
  });

  beforeEach(지우기);

  afterAll(async () => {
    await 지우기();
    const p = await pool();
    await p.query('DELETE FROM test_case WHERE tc_id = ANY($1::text[])', [번호들]);
    await p.query('DELETE FROM service WHERE id = $1', [서비스]);
    await app.close();
  });

  it('반영된 작성의 남은 Fail 보류만 대상이다 — 제거 · 값이 필요한 보류 · 뒤 작성이 다시 쓴 것 · 반영 안 된 것 · 비활성 케이스는 뺀다', async () => {
    await 반영된작성(
      'qa',
      { cases: 번호들.slice(0, 4).map((tcId) => ({ tcId })), held: [남은('XHF-FN-001'), 남은('XHF-FN-002'), { ...남은('XHF-FN-003'), reason: '보류 — 값을 넣어야 한다' }, 남은('XHF-FN-004'), 남은('XHF-FN-006')] },
      1,
      { 'XHF-FN-002': { removed: true, by: 'xhf', at: '2026-12-01T00:00:00Z' } },
    );
    await 반영된작성('qa', { cases: [{ tcId: 'XHF-FN-004' }] }, 2);
    await 행넣기({ kind: 'AUTHOR', status: 'DONE', env: 'qa', result: { held: [남은('XHF-FN-005')] } });
    await 반영된작성('stg', { cases: [{ tcId: 'XHF-FN-007' }], held: [남은('XHF-FN-007', 'Error: 버튼 없음')] }, 3);
    const 몸 = (await 보내기('GET')).json();
    expect(몸.cases).toEqual([
      { tcId: 'XHF-FN-001', name: 'XHF-FN-001 이름', reason: '보류 — 남은 Fail(Error: 시간 초과)', env: 'qa' },
      { tcId: 'XHF-FN-007', name: 'XHF-FN-007 이름', reason: '보류 — 남은 Fail(Error: 버튼 없음)', env: 'stg' },
    ]);
    // 반영 안 된 작성이 열려 있다
    expect(몸.open).toBe(true);
    const 열림 = await 보내기('POST');
    expect(열림.statusCode).toBe(409);
    expect(열림.json()).toEqual({ error: 'AUTHORING_OPEN' });
  });

  it('요청은 가장 최근에 반영된 케이스의 대상 서버 것만 담아 테스트 수정 묶음 칸(held 종류)으로 세운다 · 대상이 없으면 409', async () => {
    expect((await 보내기('POST')).json()).toEqual({ error: 'NO_HELD_FAIL' });
    await 반영된작성('qa', { cases: [{ tcId: 'XHF-FN-001' }], held: [남은('XHF-FN-001')] }, 1);
    await 반영된작성('stg', { cases: [{ tcId: 'XHF-FN-007' }], held: [남은('XHF-FN-007')] }, 2);
    const res = await 보내기('POST');
    expect(res.statusCode, res.body).toBe(201);
    const { id, count } = res.json();
    expect(count).toBe(1);
    const 행 = (await (await pool()).query('SELECT kind, status, params, requested_by FROM authoring_request WHERE id = $1', [id])).rows[0];
    expect(행).toMatchObject({ kind: 'AUTHOR', status: 'PENDING', requested_by: 'xhf' });
    expect(행.params).toEqual({
      prdApply: true,
      testFix: { held: true, cases: [{ tcId: 'XHF-FN-007', env: 'stg', reason: '보류 — 남은 Fail(Error: 시간 초과)' }], note: '' },
      decision: { after: [], count: 1 },
    });
  });

  it('세 조건을 지킨 PR 은 Agent 이름으로 반영을 세우고, 걸리면 사람에게 둔다 · PR 없이 끝나면 요청을 삭제한다', async () => {
    const params = { prdApply: true, testFix: { held: true, cases: [{ tcId: 'XHF-FN-001', env: 'qa', reason: '보류 — 남은 Fail(x)' }], note: '' } };
    const 판정 = (held: string[]) => ({ testFix: { summary: 'held 를 뗐어요', reruns: 1, autoMerge: held.length === 0, held, files: [], prdChanged: [], cases: [] } });
    expect(테스트수정결과맞나(params, 판정([]).testFix)).toBe(true);
    expect(테스트수정결과맞나(params, { summary: '', reruns: 1, autoMerge: true, held: ['MUTATION_MISSED'] })).toBe(false);

    const 걸림 = await 행넣기({ kind: 'AUTHOR', status: 'DONE', params, pr_url: 'https://github.com/o/r/pull/1', result: 판정(['MUTATION_MISSED']) });
    expect(await 남은Fail병합판정(걸림, 서비스, 걸림, 판정(['MUTATION_MISSED']))).toBeNull();
    const 머지들 = async (id: number) =>
      (await (await pool()).query(`SELECT requested_by, requested_by_name FROM authoring_request WHERE kind = 'MERGE' AND source_id = $1`, [id])).rows;
    expect(await 머지들(걸림)).toEqual([]);

    const 맞음 = await 행넣기({ kind: 'AUTHOR', status: 'DONE', params, pr_url: 'https://github.com/o/r/pull/2', result: 판정([]) });
    expect(await 남은Fail병합판정(맞음, 서비스, 맞음, 판정([]))).toBe('AUTO');
    expect(await 머지들(맞음)).toEqual([{ requested_by: 'agent', requested_by_name: 'Agent' }]);

    const PR없음 = await 행넣기({ kind: 'AUTHOR', status: 'DONE', params, result: { testFix: { summary: '', reruns: 0, files: [], prdChanged: [], cases: [] } } });
    await 남은FailPR없음(PR없음);
    expect((await (await pool()).query('SELECT discarded_at IS NOT NULL AS gone FROM authoring_request WHERE id = $1', [PR없음])).rows[0].gone).toBe(true);
  });
});
