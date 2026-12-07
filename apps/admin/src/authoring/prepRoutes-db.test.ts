// 작성 실행 전 준비 통로의 DB 검사 — 주소로 대상 서버 줄을 찾고, 정식 실행과 같은 네 필드로 준비 주소를 부르고, 실서비스 줄 · 다른 주소는 부르지 않는다 (작성-환경.md "작성 중 실행 전 준비" · ARL-F5-01)

import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';

import Fastify, { type FastifyInstance } from 'fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import authoringPrepRoutes from './prepRoutes.js';

const 연결 = process.env.DATABASE_URL;
const 접두사 = 'XPH';
const 에이전트 = 'xph-agent';

describe.skipIf(연결 === undefined)('작성 실행 전 준비 통로', () => {
  let app: FastifyInstance;
  let 준비서버: Server;
  let 준비주소 = '';
  const 받은본문: unknown[] = [];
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
         VALUES ($1, 'AUTHOR', '{}', 'xph', '검사', $2, $3, CASE WHEN $2::text = 'RUNNING' THEN NULL ELSE now() END) RETURNING id`,
        [서비스, status, 에이전트],
      )).rows[0]!.id,
    );
  const 부르기 = (본문: Record<string, unknown>, id = 요청) => app.inject({ method: 'POST', url: `/api/authoring/requests/${String(id)}/prep`, payload: 본문 });
  const 치우기 = async () => {
    await q('DELETE FROM authoring_request WHERE service_id = $1', [서비스]);
    await q('DELETE FROM service_env WHERE service_id = $1', [서비스]);
  };

  beforeAll(async () => {
    준비서버 = createServer((req, res) => {
      let 글 = '';
      req.on('data', (c: Buffer) => (글 += c.toString()));
      req.on('end', () => {
        받은본문.push(JSON.parse(글));
        res.writeHead(204).end();
      });
    });
    await new Promise<void>((r) => 준비서버.listen(0, '127.0.0.1', r));
    준비주소 = `http://127.0.0.1:${String((준비서버.address() as AddressInfo).port)}/prep`;
    const s = await q<{ id: string }>(
      `INSERT INTO service (prefix, name, color, tests_repo, tests_dir, kind) VALUES ($1, 'XPH 작성 준비 검사용', '#3A5FCD', '', 'xph', 'APP') RETURNING id`,
      [접두사],
    );
    서비스 = Number(s.rows[0]!.id);
    process.env.AUTHORING_AGENT_USER = 에이전트;
    app = Fastify();
    app.decorateRequest('user', null);
    app.addHook('preHandler', async (req) => {
      req.user = { username: 에이전트, displayName: '작성 에이전트', role: 'member' as const, dashboard: 'read' as const, mustChangePassword: false, services: [] };
    });
    await app.register(authoringPrepRoutes, { prefix: '/api' });
    await app.ready();
  });

  beforeEach(async () => {
    await 치우기();
    받은본문.length = 0;
    const 준비 = JSON.stringify({ url: 준비주소, header: 'X-QA-Token', value: 'xph-secret-value', timeoutSec: 10 });
    await q(
      `INSERT INTO service_env (service_id, env, base_url, login_id, login_password, is_prod, prep) VALUES
         ($1, 'qa', 'http://xph.invalid', 'xph', 'xph-비번', false, $2),
         ($1, 'prod', 'http://xph-prod.invalid', 'xph', 'xph-비번', true, $2)`,
      [서비스, 준비],
    );
    요청 = await 요청넣기('RUNNING');
  });

  afterAll(async () => {
    await app.close();
    await new Promise((r) => 준비서버.close(r));
    await 치우기();
    await q('DELETE FROM service WHERE id = $1', [서비스]);
    if (원래 === undefined) delete process.env.AUTHORING_AGENT_USER;
    else process.env.AUTHORING_AGENT_USER = 원래;
  });

  it('주소가 같은 줄의 준비 주소를 정식 실행과 같은 네 필드로 부르고 잠금을 쥔다. 풀면 204', async () => {
    const 답 = await 부르기({ baseUrl: 'http://xph.invalid/' });
    expect(답.statusCode).toBe(200);
    const 몸 = 답.json<{ state: string; hold: string }>();
    expect(몸.state).toBe('READY');
    expect(받은본문).toEqual([{ runId: null, service: 접두사, env: 'qa', origin: 'AUTHORING' }]);
    expect((await 부르기({ hold: 몸.hold })).json()).toEqual({ state: 'READY', hold: 몸.hold });
    const 풀기 = await app.inject({ method: 'DELETE', url: `/api/authoring/requests/${String(요청)}/prep/${몸.hold}` });
    expect(풀기.statusCode).toBe(204);
    expect((await 부르기({ hold: 몸.hold })).statusCode).toBe(404);
  });

  it('준비 주소가 없는 주소 · 실서비스 줄 주소는 NONE 이고 부르지 않는다', async () => {
    expect((await 부르기({ baseUrl: 'http://other.invalid' })).json()).toEqual({ state: 'NONE' });
    expect((await 부르기({ baseUrl: 'http://xph-prod.invalid' })).json()).toEqual({ state: 'NONE' });
    expect(받은본문).toEqual([]);
  });

  it('주소가 없거나 작성이 실행 중이 아니면 거절한다', async () => {
    expect((await 부르기({})).statusCode).toBe(400);
    const 끝난 = await 요청넣기('DONE');
    expect((await 부르기({ baseUrl: 'http://xph.invalid' }, 끝난)).statusCode).toBe(409);
  });
});
