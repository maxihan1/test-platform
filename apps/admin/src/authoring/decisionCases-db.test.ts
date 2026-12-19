// 확인 필요 카드의 이유 줄 · 케이스 줄 · 먼저 볼 질문 차례 — 결정 목록 통로 응답 (도메인/작성-결정 "이유 줄 · 케이스 줄" · "먼저 볼 질문")

import Fastify, { type FastifyInstance } from 'fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import type { 서비스권한 } from '../auth/permissions.js';
import prdRoutes from '../prd/routes.js';
import decisionRoutes from './decisionRoutes.js';

const 연결 = process.env.DATABASE_URL;
const 접두사 = 'XKC';
const 케이스들 = ['XKC-FN-001', 'XKC-FN-002', 'XKC-FN-003'];
const 화면 = (quote: string) => [{ from: '화면', quote }];
const 문서 = (quote: string) => [{ from: '기획서.docx', quote }];

type 확인 = { key: string; kind: string; reqId: string; reason: string | null; cases: Record<string, unknown> | null };

describe.skipIf(연결 === undefined)('확인 필요 카드 — 이유 줄 · 케이스 줄', () => {
  let app: FastifyInstance;
  let 서비스 = 0;
  let 권한: 서비스권한 = { cases: 'write', runs: 'write', authoring: 'write' };

  const q = async <T extends object>(sql: string, 값: unknown[] = []) => {
    const { pool } = await import('../db/index.js');
    return pool.query<T & Record<string, unknown>>(sql, 값);
  };
  const 확인들 = async () =>
    ((await app.inject({ method: 'GET', url: `/api/authoring/decisions?service=${접두사}` })).json() as { items: 확인[] }).items.filter((x) => x.kind === 'CHECK');

  const 치우기 = async () => {
    await q('DELETE FROM run_item WHERE run_id IN (SELECT run_id FROM test_run WHERE service_id = $1)', [서비스]);
    await q('DELETE FROM test_run WHERE service_id = $1', [서비스]);
    await q('DELETE FROM req_case WHERE service_id = $1', [서비스]);
    await q('UPDATE authoring_request SET prd_version = NULL WHERE service_id = $1', [서비스]);
    await q('DELETE FROM prd_version WHERE service_id = $1', [서비스]);
    await q('DELETE FROM authoring_request WHERE service_id = $1', [서비스]);
    await q('DELETE FROM test_case WHERE tc_id = ANY($1)', [케이스들]);
  };

  beforeAll(async () => {
    const s = await q<{ id: string }>(
      `INSERT INTO service (prefix, name, color, tests_repo, tests_dir)
            VALUES ($1, $2, '#3A5FCD', '', 'xkc')
       ON CONFLICT (prefix) DO UPDATE SET is_active = true
         RETURNING id`,
      [접두사, `${접두사} 확인 필요 케이스 줄 검사용`],
    );
    서비스 = Number(s.rows[0]!.id);
    app = Fastify();
    app.decorateRequest('user', null);
    app.addHook('preHandler', async (req) => {
      req.user = {
        username: 'xkc', displayName: '검사', role: 'member', dashboard: 'read', mustChangePassword: false,
        services: [{ id: 서비스, prefix: 접두사, permissions: 권한 }],
      } as unknown as NonNullable<typeof req.user>;
    });
    await app.register(decisionRoutes, { prefix: '/api' });
    await app.register(prdRoutes, { prefix: '/api' });
    await app.ready();
  });

  beforeEach(async () => {
    권한 = { cases: 'write', runs: 'write', authoring: 'write' };
    await 치우기();
  });

  afterAll(async () => {
    await app.close();
    await 치우기();
    await q('DELETE FROM service WHERE id = $1', [서비스]);
  });

  it('반영된 케이스의 정식 실행 Fail 과 반영 전 작성의 입력이 필요한 케이스가 걸린 요구사항이 먼저 오고, 이유 줄은 checkReason 그대로다', async () => {
    const 판 = await app.inject({
      method: 'PUT',
      url: `/api/prd?service=${접두사}`,
      payload: {
        baseVersion: 0,
        items: [
          { feature: '회원', text: '회원 정보는 로그인한 계정만 수정한다', basis: 화면('정보 수정'), status: 'NEEDS_CHECK', checkReason: '다른 계정 번호로 제출하는 것은 확인하지 못했어요' },
          { feature: '회원', text: '회원 목록은 20건씩 보인다', basis: 화면('20건'), status: 'NEEDS_CHECK' },
          { feature: '권한', text: '관리자만 권한을 부여한다', basis: 문서('권한 부여'), status: 'NEEDS_CHECK' },
        ],
      },
    });
    expect(판.statusCode).toBe(200);
    for (const tcId of 케이스들.slice(0, 2)) {
      await q(`INSERT INTO test_case (tc_id, name, file_path, param_schema, expected_schema, is_active) VALUES ($1, '검사', 'tests/xkc/a.spec.ts', '{}', '{}', true)`, [tcId]);
    }
    await q(`INSERT INTO req_case (service_id, req_id, tc_id, axis) VALUES ($1, 'XKC-REQ-001', 'XKC-FN-001', '정상'), ($1, 'XKC-REQ-002', 'XKC-FN-002', '정상')`, [서비스]);
    const 실행 = Number(
      (
        await q<{ run_id: string }>(
          `INSERT INTO test_run (title, triggered_by, env, status, service_id, service_name, tests_repo, base_url, kind, finished_at)
           VALUES ('XKC 실행', 'xkc', 'qa', 'FINISHED', $1, 'XKC', '', '', 'FN', now()) RETURNING run_id`,
          [서비스],
        )
      ).rows[0]!.run_id,
    );
    await q(
      `INSERT INTO run_item (run_id, tc_id, platform, tc_name, file_path, params, expected, param_schema, expected_schema, status, attempt, finished_at)
       VALUES ($1, 'XKC-FN-001', 'desktop', '검사', '', '{}', '{}', '{}', '{}', 'FAIL', 1, now()), ($1, 'XKC-FN-002', 'desktop', '검사', '', '{}', '{}', '{}', '{}', 'PASS', 1, now())`,
      [실행],
    );
    const 작성 = Number(
      (
        await q<{ id: string }>(
          `INSERT INTO authoring_request (service_id, kind, params, requested_by, requested_by_name, status, pr_url, result)
           VALUES ($1, 'AUTHOR', '{}', 'xkc', '검사', 'DONE', 'https://github.com/x/y/pull/1', $2) RETURNING id`,
          [
            서비스,
            {
              cases: [{ tcId: 'XKC-FN-003', name: '권한 부여', file: 'tests/xkc/b.spec.ts', change: 'NEW', verifies: ['부여된다'], reqs: ['XKC-REQ-003'] }],
              held: [{ tcId: 'XKC-FN-003', file: 'tests/xkc/b.spec.ts', kind: 'UNDECIDABLE', reason: '관리자 계정이 없다', fields: [] }],
              trials: { cases: {} },
            },
          ],
        )
      ).rows[0]!.id,
    );

    const 실행보는사람 = await 확인들();
    expect(실행보는사람.map((x) => x.reqId)).toEqual(['XKC-REQ-001', 'XKC-REQ-003', 'XKC-REQ-002']);
    expect(실행보는사람.map((x) => [x.reqId, x.reason, x.cases])).toEqual([
      ['XKC-REQ-001', '다른 계정 번호로 제출하는 것은 확인하지 못했어요', { total: 1, pass: 0, fail: 1, specDiffers: 0, held: 0, notTested: 0, roots: [] }],
      ['XKC-REQ-003', null, { total: 1, pass: 0, fail: 0, specDiffers: 0, held: 1, notTested: 0, roots: [작성] }],
      ['XKC-REQ-002', null, { total: 1, pass: 1, fail: 0, specDiffers: 0, held: 0, notTested: 0, roots: [] }],
    ]);

    await q(`UPDATE authoring_request SET held_input = $2 WHERE id = $1`, [작성, { 'XKC-FN-003': { removed: true, later: true, by: 'xkc', at: '2026-12-20T01:00:00Z' } }]);
    expect((await 확인들()).find((x) => x.reqId === 'XKC-REQ-003')?.cases).toMatchObject({ total: 0, held: 0, roots: [] });

    권한 = { cases: 'write', runs: 'none', authoring: 'write' };
    const 실행못보는사람 = await 확인들();
    expect(실행못보는사람.map((x) => [x.reqId, x.cases])).toEqual([
      ['XKC-REQ-001', null],
      ['XKC-REQ-002', null],
      ['XKC-REQ-003', null],
    ]);
    expect(실행못보는사람[0]?.reason).toBe('다른 계정 번호로 제출하는 것은 확인하지 못했어요');
  });
});
