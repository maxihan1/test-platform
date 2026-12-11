// 웹 애플리케이션 정방향 작성 집기 accounts 검사 — 대조가 없는 웹 작성도 일반 회원 계정이 있는 첫 줄의 계정을 받는다 (SPEC 도메인/작성 §3.6 「★ 역할별 계정」 · §7 claim)

import Fastify, { type FastifyInstance } from 'fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import authoringAgentRoutes from './agentRoutes.js';
import { 계정줄env } from './continue.js';
import authoringRoutes from './routes.js';

const 연결 = process.env.DATABASE_URL;
const 접두사 = 'XAH';
const 비밀 = 'xah-비밀번호-원문-5d2';
const 관리자비밀 = 'xah-관리자-비밀번호-7e4';

describe.skipIf(연결 === undefined)('웹 애플리케이션 정방향 작성 집기 accounts', () => {
  let app: FastifyInstance;
  let 서비스 = 0;
  const 부르는이 = `${접두사.toLowerCase()}-에이전트`;

  async function 하나만세운다(kind: 'AUTHOR' | 'RERUN' | 'MERGE' = 'AUTHOR'): Promise<void> {
    const { pool } = await import('../db/index.js');
    await pool.query(`UPDATE authoring_request SET status = 'FAILED' WHERE service_id = $1 AND status IN ('PENDING', 'RUNNING')`, [서비스]);
    const 넣기 = (종류: string, 상태: string, 원본: string | null) =>
      pool.query<{ id: string }>(
        `INSERT INTO authoring_request (service_id, kind, source_id, requested_by, requested_by_name, status)
         VALUES ($1, $2, $3, $4, '웹 검사', $5) RETURNING id`,
        [서비스, 종류, 원본, 부르는이, 상태],
      );
    if (kind === 'AUTHOR') {
      await 넣기('AUTHOR', 'PENDING', null);
      return;
    }
    const 뿌리 = (await 넣기('AUTHOR', 'DONE', null)).rows[0]!.id;
    await 넣기(kind, 'PENDING', 뿌리);
  }

  const 집기 = async () =>
    (await app.inject({ method: 'POST', url: `/api/authoring/requests/claim?service=${접두사}` })).json<{ target?: unknown; accounts?: { env: string }[] }>();

  beforeAll(async () => {
    const { pool } = await import('../db/index.js');
    const r = await pool.query<{ id: string }>(
      `INSERT INTO service (prefix, name, color, tests_repo, tests_dir, kind) VALUES ($1, 'XAH 웹 계정 검사용', '#3A5FCD', '', 'xah', 'SCREEN') RETURNING id`,
      [접두사],
    );
    서비스 = Number(r.rows[0]!.id);

    process.env.AUTHORING_AGENT_USER = 부르는이;
    app = Fastify();
    app.decorateRequest('user', null);
    app.addHook('preHandler', async (req) => {
      req.user = { username: 부르는이, displayName: '웹 계정 검사', role: 'member' as const, dashboard: 'read' as const, mustChangePassword: false, services: [] };
    });
    await app.register(authoringRoutes, { prefix: '/api' });
    await app.register(authoringAgentRoutes, { prefix: '/api' });
    await app.ready();
  });

  beforeEach(async () => {
    const { pool } = await import('../db/index.js');
    await pool.query('DELETE FROM service_env WHERE service_id = $1', [서비스]);
    await pool.query(
      `INSERT INTO service_env (service_id, env, base_url, login_id, login_password, is_prod, role_accounts) VALUES
       ($1, 'a-empty', 'http://empty.xah.test', NULL, NULL, false, '[]'),
       ($1, 'a-live', 'http://live.xah.test', 'user1', $2, true, $3),
       ($1, 'qa', 'http://qa.xah.test', 'user1', $2, false, $3),
       ($1, 'stg', 'http://stg.xah.test', 'user1', $2, false, $3)`,
      [서비스, 비밀, JSON.stringify([{ role: '관리자', loginId: 'admin1', loginPassword: 관리자비밀 }])],
    );
  });

  afterAll(async () => {
    const { pool } = await import('../db/index.js');
    await pool.query('DELETE FROM authoring_request WHERE service_id = $1', [서비스]);
    await pool.query('DELETE FROM service_env WHERE service_id = $1', [서비스]);
    await pool.query('DELETE FROM service WHERE id = $1', [서비스]);
    await app.close();
  });

  it('계정이 빈 줄 · 실서비스 서버 줄을 건너뛰고 일반 회원 계정이 있는 첫 줄의 계정만 차례로 싣는다 — target 은 없다', async () => {
    await 하나만세운다();
    const r = await 집기();
    expect('target' in r).toBe(false);
    expect(r.accounts).toEqual([
      { env: 'qa', baseUrl: 'http://qa.xah.test', role: '일반 회원', loginId: 'user1', loginPassword: 비밀 },
      { env: 'qa', baseUrl: 'http://qa.xah.test', role: '관리자', loginId: 'admin1', loginPassword: 관리자비밀 },
    ]);
  });

  it('계정이 있는 줄이 실서비스 서버 줄뿐이면 accounts 를 안 싣는다', async () => {
    const { pool } = await import('../db/index.js');
    await pool.query(`UPDATE service_env SET login_id = NULL WHERE service_id = $1 AND env IN ('qa', 'stg')`, [서비스]);
    await 하나만세운다();
    expect('accounts' in (await 집기())).toBe(false);
  });

  it('다시 작성 행도 같은 줄의 계정을 싣는다', async () => {
    await 하나만세운다('RERUN');
    expect((await 집기()).accounts?.map((x) => x.env)).toEqual(['qa', 'qa']);
  });

  it('어드민 키는 계정을 선택한 그 줄의 것만 줄 이름 · 주소와 같이 싣는다 — 실서비스 서버 · 다른 줄 키는 안 싣는다 (2026-12-04)', async () => {
    const { pool } = await import('../db/index.js');
    await pool.query(`UPDATE service_env SET admin_key = jsonb_build_object('header', 'X-Admin-Key', 'value', env || '-xah-어드민-키-원문') WHERE service_id = $1`, [서비스]);
    await 하나만세운다();
    expect(((await 집기()) as { adminKey?: unknown }).adminKey).toEqual({ env: 'qa', baseUrl: 'http://qa.xah.test', header: 'X-Admin-Key', value: 'qa-xah-어드민-키-원문' });
    await pool.query(`UPDATE service_env SET admin_key = NULL WHERE service_id = $1 AND env = 'qa'`, [서비스]);
    await 하나만세운다();
    expect('adminKey' in (await 집기())).toBe(false);
  });

  it('반영 행은 줄마다 키가 있어도 어드민 키를 안 싣는다 — 키 줄 주소로 서버가 하나로 박히지 않게', async () => {
    const { pool } = await import('../db/index.js');
    await pool.query(`UPDATE service_env SET admin_key = jsonb_build_object('header', 'X-Admin-Key', 'value', env || '-xah-어드민-키-원문') WHERE service_id = $1`, [서비스]);
    await 하나만세운다();
    await pool.query(`UPDATE authoring_request SET params = '{"prdApply": true}'::jsonb WHERE service_id = $1 AND status = 'PENDING'`, [서비스]);
    const 받은것 = await 집기();
    expect('adminKey' in 받은것).toBe(false);
    expect(받은것.accounts?.length).toBeGreaterThan(0);
  });

  it('테스트 수정 반영 행은 케이스가 실패한 대상 서버 줄의 어드민 키를 싣는다 — 한 묶음은 대상 서버가 하나다 (2026-12-11 TFB 시험)', async () => {
    const { pool } = await import('../db/index.js');
    await pool.query(`UPDATE service_env SET admin_key = jsonb_build_object('header', 'X-Admin-Key', 'value', env || '-xah-어드민-키-원문') WHERE service_id = $1`, [서비스]);
    // 앞 검사의 반영 행이 열린 반영으로 남아 이 반영 행을 막지 않게
    await pool.query('DELETE FROM authoring_request WHERE service_id = $1', [서비스]);
    await 하나만세운다();
    const 고침 = { prdApply: true, testFix: { issues: [{ issueKey: 'XAH-1', from: 'TEST_FIX', note: '' }], cases: [{ issueKey: 'XAH-1', runId: 1, tcId: 'XAH-FN-001', env: 'stg', reqIds: [] }] } };
    // 요청 env 가 다른 줄이어도 케이스가 실패한 줄이 이긴다
    await pool.query(`UPDATE authoring_request SET params = $2::jsonb, env = 'qa' WHERE service_id = $1 AND status = 'PENDING'`, [서비스, JSON.stringify(고침)]);
    expect(((await 집기()) as { adminKey?: unknown }).adminKey).toEqual({ env: 'stg', baseUrl: 'http://stg.xah.test', header: 'X-Admin-Key', value: 'stg-xah-어드민-키-원문' });
  });

  it('보류 입력이 없는 머지 행은 계정을 안 싣는다 — 돌릴 케이스가 없다', async () => {
    await 하나만세운다('MERGE');
    expect('accounts' in (await 집기())).toBe(false);
  });

  it('이어 작성은 웹 정방향 뿌리면 계정 있는 첫 줄, 대조 뿌리면 그 줄로 계정을 센다', async () => {
    expect(await 계정줄env(서비스, { 대조env: null, 뿌리env: null }, 'SCREEN')).toBe('qa');
    expect(await 계정줄env(서비스, { 대조env: 'stg', 뿌리env: 'stg' }, 'SCREEN')).toBe('stg');
  });
});
