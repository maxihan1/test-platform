// 배포 신호가 거는 실행 — 결함 이슈가 있으면 딸린 케이스만(프로시저는 통째로) · 딸린 케이스 없는 애플리케이션은 안 건다 · 결함 이슈가 없으면 스모크만이고 회귀로 안 넘어간다 ·
// 늦게 맡은 결함도 딸린 케이스를 건다 · 앞 배포가 맡아 둔 결함도 다시 건다 (도메인/BTS §3.12 "새 기능 바퀴" 3 · 5). 분배 · BTS 는 가짜다. DATABASE_URL 이 있을 때만 돈다

import Fastify, { type FastifyInstance } from 'fastify';
import type { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { 토큰해시 } from '../auth/agentToken.js';
import { 인증등록 } from '../auth/gate.js';
import { 세션등록 } from '../auth/session.js';
import { 빌드실행을건다, 스모크뒤 } from '../execution/buildRun.js';

import type { BTS자리 } from './client.js';
import btsDeployRoutes from './deploy.js';
import { 배포실행뒤, 배포판정 } from './deployFlow.js';
import { 늦은이슈점검 } from './deployLate.js';

vi.mock('../execution/dispatcher.js', () => ({ dispatch: vi.fn(async () => undefined), markAborted: vi.fn() }));

const 연결 = process.env.DATABASE_URL;
const 접두사들 = ['XBV', 'XBVA'];
const 케이스들 = ['XBV-FN-001', 'XBV-FN-002', 'XBV-FN-003', 'XBV-FN-004', 'XBVA-FN-001'];
const 열쇠 = 'pdk_xbv-deploy-key';
const 조용히 = { info: () => undefined, error: () => undefined };

describe.skipIf(연결 === undefined)('배포 신호가 거는 실행', { timeout: 60_000 }, () => {
  let app: FastifyInstance;
  let pool: Pool;
  let 프로젝트 = 0;
  const 서비스: Record<string, number> = {};
  const 옛환경 = { ...process.env };
  let QA요청: { key: string; typeKey: string }[] = [];
  const 부르기 = async (_자리: BTS자리, method: string, 경로: string) => {
    if (경로 === '/api/v1/search/aql') return { status: 200, json: { data: QA요청, meta: {} } };
    if (method === 'GET') return { status: 200, json: { data: { key: 경로.split('/').pop(), currentStateKey: 'qa-req', version: 3, typeKey: 'bug', summary: '' } } };
    return { status: 201, json: { data: {} } };
  };

  const 신호 = async (build: string): Promise<number> => {
    const r = await app.inject({ method: 'POST', url: `/api/projects/${String(프로젝트)}/deploys`, payload: { build }, headers: { authorization: `Bearer ${열쇠}` } });
    expect(r.statusCode).toBe(202);
    return r.json<{ deployId: number }>().deployId;
  };
  async function 기다림(id: number, 됐나: (d: { state: string; run_ids: string[] }) => boolean): Promise<{ state: string; run_ids: number[] }> {
    for (let i = 0; i < 100; i++) {
      const d = (await pool.query<{ state: string; run_ids: string[] }>('SELECT state, run_ids FROM bts_deploy WHERE id = $1', [id])).rows[0]!;
      if (됐나(d)) return { state: d.state, run_ids: d.run_ids.map(Number) };
      await new Promise((r) => setTimeout(r, 50));
    }
    throw new Error(`배포 ${String(id)} 이 기다린 상태가 안 됐다`);
  }
  const 실행들 = async (runIds: number[]) =>
    (await pool.query<{ run_id: string; prefix: string; build_stage: string; items: string[] }>(
      `SELECT t.run_id, s.prefix, t.build_stage, (SELECT array_agg(i.tc_id ORDER BY i.tc_id) FROM run_item i WHERE i.run_id = t.run_id) AS items
         FROM test_run t JOIN service s ON s.id = t.service_id WHERE t.run_id = ANY($1) ORDER BY t.run_id`,
      [runIds],
    )).rows;
  async function 끝낸다(runIds: number[]): Promise<void> {
    for (const runId of runIds) {
      await pool.query("UPDATE run_item SET status = 'PASS', finished_at = now() WHERE run_id = $1", [runId]);
      await pool.query("UPDATE test_run SET status = 'FINISHED', finished_at = now() WHERE run_id = $1", [runId]);
    }
  }
  const 맡음 = async () =>
    (await pool.query<{ issue_key: string; issue_type: string; deploy_id: string }>(
      'SELECT issue_key, issue_type, deploy_id FROM bts_claim WHERE project_id = $1 AND released_at IS NULL ORDER BY id',
      [프로젝트],
    )).rows;

  async function 치운다(): Promise<void> {
    const ids = `(SELECT id FROM service WHERE prefix = ANY($1))`;
    await pool.query(`DELETE FROM run_item WHERE run_id IN (SELECT run_id FROM test_run WHERE service_id IN ${ids})`, [접두사들]);
    await pool.query(`DELETE FROM run_exec WHERE run_id IN (SELECT run_id FROM test_run WHERE service_id IN ${ids})`, [접두사들]);
    await pool.query(`DELETE FROM test_run WHERE service_id IN ${ids}`, [접두사들]);
    await pool.query(`DELETE FROM app_build WHERE service_id IN ${ids}`, [접두사들]);
    await pool.query('DELETE FROM test_case WHERE tc_id = ANY($1)', [케이스들]);
    await pool.query(`DELETE FROM authoring_request WHERE service_id IN ${ids}`, [접두사들]);
    await pool.query(`DELETE FROM service_env WHERE service_id IN ${ids}`, [접두사들]);
    // bts_link · bts_deploy · bts_claim · bts_outbox · bts_issue_case · 노트 사건은 service · project 와 같이 지워진다
    await pool.query('DELETE FROM service WHERE prefix = ANY($1)', [접두사들]);
    await pool.query("DELETE FROM project WHERE name = 'XBV 프로젝트'");
    await pool.query("DELETE FROM app_user WHERE username = 'xbv-admin'");
  }

  beforeAll(async () => {
    pool = (await import('../db/index.js')).pool;
    Object.assign(process.env, { SESSION_SECRET: 'xbv-검사용-세션-열쇠-32바이트를-넉넉히-넘긴다' });
    app = Fastify();
    세션등록(app, process.env.SESSION_SECRET!);
    인증등록(app);
    await app.register(btsDeployRoutes, { prefix: '/api', 부르기 });
    await app.ready();
    await 치운다();

    await pool.query(
      "INSERT INTO app_user (username, display_name, password_hash, role, is_approved, must_change_password) VALUES ('xbv-admin', '배포 관리자', NULL, 'admin', true, false)",
    );
    프로젝트 = Number((await pool.query<{ id: string }>("INSERT INTO project (name) VALUES ('XBV 프로젝트') RETURNING id")).rows[0]!.id);
    for (const prefix of 접두사들) {
      서비스[prefix] = Number((await pool.query<{ id: string }>(
        `INSERT INTO service (prefix, name, color, tests_repo, tests_dir, project_id, kind) VALUES ($1, $1, '#445566', '', $1, $2, 'SCREEN') RETURNING id`,
        [prefix, 프로젝트],
      )).rows[0]!.id);
      await pool.query(`INSERT INTO service_env (service_id, env, base_url, is_prod) VALUES ($1, 'qa', 'http://qa.xbv.test', false), ($1, 'live', 'http://live.xbv.test', true)`, [서비스[prefix]]);
    }
    // XBV-FN-003 · 002 는 한 프로시저(003 이 앞)다. 딸린 케이스가 002 여도 프로시저가 통째로 돈다
    for (const [tcId, smoke, 프로시저, 차례] of [
      ['XBV-FN-001', true, null, null],
      ['XBV-FN-002', false, 'XBV-TP-001', 2],
      ['XBV-FN-003', false, 'XBV-TP-001', 1],
      ['XBV-FN-004', false, null, null],
      ['XBVA-FN-001', true, null, null],
    ] as const) {
      await pool.query(
        `INSERT INTO test_case (tc_id, name, platforms, precondition, file_path, param_schema, expected_schema, smoke, proc_id, proc_seq, proc_name)
         VALUES ($1, $1, '["desktop"]', '[]', $2, '{"type":"object","properties":{}}', '{"type":"object","properties":{}}', $3, $4, $5, $6)`,
        [tcId, 프로시저 === null ? `xbv/${tcId}.spec.ts` : 'xbv/글쓰기.spec.ts', smoke, 프로시저, 차례, 프로시저 === null ? null : '글쓰기'],
      );
    }
    await pool.query(
      `INSERT INTO bts_link (project_id, base_url, bts_project, bot_username, webhook_secret, status_map, resolution_map, updated_by,
                             deploy_key_hash, deploy_key_tail, deploy_key_by, deploy_key_at)
       VALUES ($1, 'https://bts.xbv.test', 'XBV', 'qahub-xbv', 'whsec', $2, '{}', 'xbv-admin', $3, '-key', 'xbv-admin', now())`,
      [프로젝트, { DEPLOY_WAIT: 'wait', QA_REQUEST: 'qa-req', QA_REVIEW: 'review', DEV_REQUEST: 'dev', CODE_REVIEW: 'cr', CLOSED: 'closed' }, 토큰해시(열쇠)],
    );
  });

  afterAll(async () => {
    await 치운다();
    await app.close();
    if (옛환경.SESSION_SECRET === undefined) delete process.env.SESSION_SECRET;
    else process.env.SESSION_SECRET = 옛환경.SESSION_SECRET;
  });

  it('결함 이슈가 있으면 스모크 없이 딸린 케이스의 프로시저만 실행하고 바로 맡는다 · Pass 면 닫는다', async () => {
    // XBV-1 은 QA Hub 가 실패로 올린 결함(짝 XBV-FN-002 · qa), XBV-2 는 task 다. XBVA 에는 딸린 케이스가 없다
    await pool.query("INSERT INTO bts_issue_case (project_id, issue_key, service_id, tc_id, env) VALUES ($1, 'XBV-1', $2, 'XBV-FN-002', 'qa')", [프로젝트, 서비스.XBV]);
    QA요청 = [{ key: 'XBV-1', typeKey: 'task' }, { key: 'XBV-2', typeKey: 'task' }];
    const id = await 신호('a1b2c3d-202612091505');
    const d = await 기다림(id, (x) => x.run_ids.length > 0);
    expect(d.state).toBe('CLAIMED');
    const 실행 = await 실행들(d.run_ids);
    expect(실행.map((r) => [r.prefix, r.build_stage, r.items])).toEqual([['XBV', 'RECHECK', ['XBV-FN-002', 'XBV-FN-003']]]);
    expect((await 맡음()).map((c) => [c.issue_key, c.issue_type])).toEqual([['XBV-1', 'BUG'], ['XBV-2', 'TASK']]);
    // 스모크를 안 거쳐도 task 는 PRD 초안을 세운다
    expect((await pool.query("SELECT 1 FROM authoring_request WHERE kind = 'PRD_DRAFT' AND service_id = $1", [서비스.XBV])).rowCount).toBe(1);

    await 끝낸다(d.run_ids);
    await 배포실행뒤(d.run_ids[0]!);
    const 옮김 = (await pool.query<{ issue_key: string }>("SELECT issue_key FROM bts_outbox WHERE project_id = $1 AND kind = 'TRANSITION'", [프로젝트])).rows;
    expect(옮김.map((r) => r.issue_key)).toEqual(['XBV-1']);
  });

  let 스모크배포 = 0;
  it('결함 이슈가 없으면 스모크만 실행하고, 스모크가 통과해도 회귀로 넘어가지 않는다', async () => {
    QA요청 = [];
    스모크배포 = await 신호('e5f6a7b-202612091600');
    const d = await 기다림(스모크배포, (x) => x.run_ids.length >= 2);
    const 실행 = await 실행들(d.run_ids);
    expect(실행.map((r) => [r.prefix, r.build_stage, r.items])).toEqual([
      ['XBV', 'SMOKE', ['XBV-FN-001']],
      ['XBVA', 'SMOKE', ['XBVA-FN-001']],
    ]);
    await 끝낸다(d.run_ids);
    for (const runId of d.run_ids) await 스모크뒤(runId, 조용히);
    const 회귀 = await pool.query("SELECT 1 FROM test_run WHERE service_id = ANY($1) AND build_no = 'e5f6a7b-202612091600' AND build_stage = 'FULL'", [Object.values(서비스)]);
    expect(회귀.rowCount).toBe(0);
    await 배포판정(스모크배포, 부르기);
    expect((await 기다림(스모크배포, () => true)).state).toBe('CLAIMED');
  });

  it('늦게 맡은 결함 이슈도 딸린 케이스를 걸어 배포 실행에 더한다', async () => {
    await pool.query("INSERT INTO bts_issue_case (project_id, issue_key, service_id, tc_id, env) VALUES ($1, 'XBV-3', $2, 'XBV-FN-004', 'qa')", [프로젝트, 서비스.XBV]);
    QA요청 = [{ key: 'XBV-3', typeKey: 'bug' }];
    expect(await 늦은이슈점검(부르기)).toBe(1);
    const d = await 기다림(스모크배포, (x) => x.run_ids.length >= 3);
    const 새실행 = (await 실행들(d.run_ids)).at(-1)!;
    expect([새실행.prefix, 새실행.build_stage, 새실행.items]).toEqual(['XBV', 'RECHECK', ['XBV-FN-004']]);
  });

  it('앞 배포가 맡아 둔 결함 이슈도 아직 "QA 요청"이면 다음 배포가 딸린 케이스를 다시 건다', async () => {
    const id = await 신호('c9d0e1f-202612091700');
    const d = await 기다림(id, (x) => x.run_ids.length > 0);
    expect(d.state).toBe('CLAIMED');
    expect((await 실행들(d.run_ids)).map((r) => [r.prefix, r.build_stage, r.items])).toEqual([['XBV', 'RECHECK', ['XBV-FN-004']]]);
    // 맡음은 앞 배포 그대로다 — 재검증은 맡은 배포 뒤의 실행이면 센다
    expect((await 맡음()).find((c) => c.issue_key === 'XBV-3')?.deploy_id).toBe(String(스모크배포));
  });

  it('Issue Bunker 를 이은 프로젝트는 스모크 케이스가 없어도 빌드 실행이 회귀로 넘어가지 않는다', async () => {
    await pool.query("UPDATE test_case SET smoke = false WHERE tc_id = 'XBVA-FN-001'");
    const 빌드 = Number((await pool.query<{ id: string }>("INSERT INTO app_build (service_id, env, build_no, uploaded_by) VALUES ($1, 'qa', 'ci-1', 'xbv-admin') RETURNING id", [서비스.XBVA])).rows[0]!.id);
    const 사람 = { username: 'xbv-admin', displayName: '배포 관리자' };
    expect(await 빌드실행을건다({ id: 빌드, serviceId: 서비스.XBVA!, prefix: 'XBVA', env: 'qa', buildNo: 'ci-1', ...사람 }, 조용히, true)).toEqual([]);
    expect((await pool.query('SELECT 1 FROM test_run WHERE build_id = $1', [빌드])).rowCount).toBe(0);
  });
});
