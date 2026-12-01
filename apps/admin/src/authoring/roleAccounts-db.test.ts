// AI 가 만든 계정을 역할 계정 "일반 회원 N" 으로 등록하는 통로의 DB 검사. 번호 고르기 · 겹친 아이디 · 상한 · 입력 검사 · 문턱 (도메인/작성 §7 role-accounts · MDV-F5-01)

import Fastify, { type FastifyInstance } from 'fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import roleAccountRoutes from './roleAccounts.js';

const 연결 = process.env.DATABASE_URL;
const 접두사 = 'XMR';
const 에이전트 = 'xmr-agent';

type 역할줄 = { role: string; loginId: string | null; loginPassword: string | null };
type 답 = { added: { role: string; loginId: string }[]; skipped: { loginId: string; reason: string }[] };

describe.skipIf(연결 === undefined)('AI 가 만든 계정 등록', () => {
  let app: FastifyInstance;
  let 서비스 = 0;
  let 요청 = 0;
  const 원래 = process.env.AUTHORING_AGENT_USER;

  const q = async <T extends object>(sql: string, 값: unknown[] = []) => {
    const { pool } = await import('../db/index.js');
    return pool.query<T & Record<string, unknown>>(sql, 값);
  };
  const 요청넣기 = async (status: string) =>
    Number(
      (await q<{ id: string }>(
        `INSERT INTO authoring_request (service_id, kind, params, requested_by, requested_by_name, status, claimed_by, finished_at)
         VALUES ($1, 'AUTHOR', '{}', 'xmr', '검사', $2, $3, CASE WHEN $2::text = 'RUNNING' THEN NULL ELSE now() END) RETURNING id`,
        [서비스, status, 에이전트],
      )).rows[0]!.id,
    );
  const 역할들넣기 = (역할들: 역할줄[]) =>
    q(`UPDATE service_env SET role_accounts = $2 WHERE service_id = $1 AND env = 'qa'`, [서비스, JSON.stringify(역할들)]);
  const 역할들 = async (env = 'qa') =>
    (await q<{ role_accounts: 역할줄[] }>('SELECT role_accounts FROM service_env WHERE service_id = $1 AND env = $2', [서비스, env])).rows[0]!.role_accounts;
  const 보내기 = (본문: unknown, id = 요청) =>
    app.inject({ method: 'POST', url: `/api/authoring/requests/${String(id)}/role-accounts`, payload: 본문 as Record<string, unknown> });
  const 계정 = (loginId: string) => ({ loginId, password: `${loginId}-비번` });
  const 치우기 = async () => {
    await q('DELETE FROM authoring_request WHERE service_id = $1', [서비스]);
    await q('DELETE FROM service_env WHERE service_id = $1', [서비스]);
  };

  beforeAll(async () => {
    const s = await q<{ id: string }>(
      `INSERT INTO service (prefix, name, color, tests_repo, tests_dir, kind) VALUES ($1, 'XMR 계정 등록 검사용', '#3A5FCD', '', 'xmr', 'APP') RETURNING id`,
      [접두사],
    );
    서비스 = Number(s.rows[0]!.id);
    process.env.AUTHORING_AGENT_USER = 에이전트;
    app = Fastify();
    app.decorateRequest('user', null);
    app.addHook('preHandler', async (req) => {
      req.user = { username: 에이전트, displayName: '작성 에이전트', role: 'member' as const, dashboard: 'read' as const, mustChangePassword: false, services: [] };
    });
    await app.register(roleAccountRoutes, { prefix: '/api' });
    await app.ready();
  });

  beforeEach(async () => {
    await 치우기();
    await q(`UPDATE service SET kind = 'APP', game_platform = NULL WHERE id = $1`, [서비스]);
    await q(
      `INSERT INTO service_env (service_id, env, base_url, login_id, login_password, is_prod, role_accounts) VALUES
         ($1, 'qa', 'http://xmr.invalid', 'xmr-base', 'base-비번', false, '[]'),
         ($1, 'prod', 'http://xmr-prod.invalid', 'xmr-prod', 'prod-비번', true, '[]')`,
      [서비스],
    );
    요청 = await 요청넣기('RUNNING');
  });

  afterAll(async () => {
    await app.close();
    await 치우기();
    await q('DELETE FROM service WHERE id = $1', [서비스]);
    if (원래 === undefined) delete process.env.AUTHORING_AGENT_USER;
    else process.env.AUTHORING_AGENT_USER = 원래;
  });

  it('일반 회원 2 부터 차례로 더하고 다른 역할은 그대로 두며 응답에 비밀번호가 없다', async () => {
    await 역할들넣기([{ role: '관리자', loginId: 'xmr-admin', loginPassword: 'admin-비번' }]);
    const r = await 보내기({ env: 'qa', accounts: [계정('xmr-a'), 계정('xmr-b'), 계정('xmr-c')] });
    expect(r.statusCode).toBe(200);
    expect(r.json<답>()).toEqual({
      added: [
        { role: '일반 회원 2', loginId: 'xmr-a' },
        { role: '일반 회원 3', loginId: 'xmr-b' },
        { role: '일반 회원 4', loginId: 'xmr-c' },
      ],
      skipped: [],
    });
    expect(r.body).not.toContain('비번');
    expect(await 역할들()).toEqual([
      { role: '관리자', loginId: 'xmr-admin', loginPassword: 'admin-비번' },
      { role: '일반 회원 2', loginId: 'xmr-a', loginPassword: 'xmr-a-비번' },
      { role: '일반 회원 3', loginId: 'xmr-b', loginPassword: 'xmr-b-비번' },
      { role: '일반 회원 4', loginId: 'xmr-c', loginPassword: 'xmr-c-비번' },
    ]);
  });

  it('빈 번호를 먼저 쓰고 이미 있는 이름은 띄어쓰기가 달라도 덮지 않는다', async () => {
    const 있던 = [
      { role: '일반 회원 3', loginId: 'xmr-m3', loginPassword: 'm3-비번' },
      { role: '일반회원5', loginId: 'xmr-m5', loginPassword: 'm5-비번' },
    ];
    await 역할들넣기(있던);
    const r = await 보내기({ env: 'qa', accounts: [계정('xmr-a'), 계정('xmr-b'), 계정('xmr-c')] });
    expect(r.json<답>().added.map((a) => a.role)).toEqual(['일반 회원 2', '일반 회원 4', '일반 회원 6']);
    expect((await 역할들()).slice(0, 2)).toEqual(있던);
  });

  it('줄 계정 · 다른 역할 계정 · 같은 요청 앞 계정과 아이디가 같으면 SAME_ID 로 건너뛴다', async () => {
    await 역할들넣기([{ role: '관리자', loginId: 'xmr-admin', loginPassword: 'admin-비번' }]);
    const r = await 보내기({ env: 'qa', accounts: [계정('xmr-base'), 계정('xmr-admin'), 계정('xmr-new'), 계정('xmr-new')] });
    expect(r.json<답>()).toEqual({
      added: [{ role: '일반 회원 2', loginId: 'xmr-new' }],
      skipped: [
        { loginId: 'xmr-base', reason: 'SAME_ID' },
        { loginId: 'xmr-admin', reason: 'SAME_ID' },
        { loginId: 'xmr-new', reason: 'SAME_ID' },
      ],
    });
    expect(await 역할들()).toHaveLength(2);
  });

  it('동시에 온 두 요청도 같은 번호를 두 번 쓰지 않는다', async () => {
    const { pool } = await import('../db/index.js');
    const 막기 = await pool.connect();
    try {
      await 막기.query('BEGIN');
      await 막기.query(`SELECT 1 FROM service_env WHERE service_id = $1 AND env = 'qa' FOR UPDATE`, [서비스]);
      const 둘 = Promise.all([보내기({ env: 'qa', accounts: [계정('xmr-a')] }), 보내기({ env: 'qa', accounts: [계정('xmr-b')] })]);
      let 겹침 = false;
      for (let i = 0; i < 250 && !겹침; i++) {
        const 대기 = await pool.query<{ count: string }>(
          `SELECT count(*) FROM pg_stat_activity
            WHERE datname = current_database() AND wait_event_type = 'Lock' AND query LIKE '%role_accounts%' AND query NOT LIKE '%pg_stat_activity%'`,
        );
        겹침 = Number(대기.rows[0]?.count) >= 2;
        if (!겹침) await new Promise((r) => setTimeout(r, 20));
      }
      await 막기.query('COMMIT');
      expect(겹침).toBe(true);
      expect((await 둘).flatMap((r) => r.json<답>().added.map((a) => a.role)).sort()).toEqual(['일반 회원 2', '일반 회원 3']);
      expect(await 역할들()).toHaveLength(2);
    } finally {
      await 막기.query('ROLLBACK');
      막기.release();
    }
  });

  it('역할이 20개에 닿으면 남은 것은 LIMIT 으로 건너뛴다', async () => {
    await 역할들넣기(Array.from({ length: 19 }, (_, i) => ({ role: `역할 ${String(i + 1)}`, loginId: `xmr-r${String(i + 1)}`, loginPassword: 'r-비번' })));
    const r = await 보내기({ env: 'qa', accounts: [계정('xmr-a'), 계정('xmr-b'), 계정('xmr-c')] });
    expect(r.json<답>()).toEqual({
      added: [{ role: '일반 회원 2', loginId: 'xmr-a' }],
      skipped: [
        { loginId: 'xmr-b', reason: 'LIMIT' },
        { loginId: 'xmr-c', reason: 'LIMIT' },
      ],
    });
    expect(await 역할들()).toHaveLength(20);
  });

  it('없는 줄 · 실서비스 줄 · 글자가 아닌 env 는 400 BAD_ENV 이고 아무것도 안 더한다', async () => {
    for (const env of ['nope', 'prod', 3, undefined]) {
      const r = await 보내기({ env, accounts: [계정('xmr-a')] });
      expect([r.statusCode, r.json()]).toEqual([400, { error: 'BAD_ENV' }]);
    }
    expect(await 역할들('prod')).toEqual([]);
  });

  it('accounts 가 배열이 아니거나 비었거나 20개 넘거나 아이디 · 비밀번호가 빈 글 · 글자가 아니면 400 BAD_ACCOUNTS', async () => {
    const 스물하나 = Array.from({ length: 21 }, (_, i) => 계정(`xmr-${String(i)}`));
    for (const accounts of [
      undefined,
      '계정',
      [],
      스물하나,
      [null],
      [{ loginId: '', password: 'p' }],
      [{ loginId: ' ', password: 'p' }],
      [{ loginId: 'xmr-a', password: '' }],
      [{ loginId: 'xmr-a' }],
      [{ loginId: 7, password: 'p' }],
      [계정('xmr-a'), { loginId: 'xmr-b', password: 7 }],
    ]) {
      const r = await 보내기({ env: 'qa', accounts });
      expect([r.statusCode, r.json()]).toEqual([400, { error: 'BAD_ACCOUNTS' }]);
    }
    expect(await 역할들()).toEqual([]);
  });

  it('웹 애플리케이션은 400 NOT_APP_SERVICE 이고 게임은 받는다', async () => {
    await q(`UPDATE service SET kind = 'SCREEN' WHERE id = $1`, [서비스]);
    const 웹 = await 보내기({ env: 'qa', accounts: [계정('xmr-a')] });
    expect([웹.statusCode, 웹.json()]).toEqual([400, { error: 'NOT_APP_SERVICE' }]);
    await q(`UPDATE service SET kind = 'GAME', game_platform = 'android' WHERE id = $1`, [서비스]);
    expect((await 보내기({ env: 'qa', accounts: [계정('xmr-a')] })).statusCode).toBe(200);
  });

  it('도는 중이 아닌 요청은 409 NOT_RUNNING 이다', async () => {
    const 끝난 = await 요청넣기('DONE');
    const r = await 보내기({ env: 'qa', accounts: [계정('xmr-a')] }, 끝난);
    expect([r.statusCode, r.json<{ error: string }>().error]).toEqual([409, 'NOT_RUNNING']);
    expect(await 역할들()).toEqual([]);
  });
});
