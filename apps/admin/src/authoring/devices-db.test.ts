// 작성에 쓸 디바이스 params.devices — 새 작성 입력 검사 · 다시 실행 · 이어하기 · 이어 작성 물려받기 · 집기 응답 (도메인/작성 §7 · §3.6 "★ 멀티 디바이스" · MDV-F4-01)

import Fastify, { type FastifyInstance } from 'fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import authoringAgentRoutes from './agentRoutes.js';
import { 이어작성준비 } from './assetStore.js';
import authoringRoutes from './routes.js';

vi.mock('../execution/farmToken.js', () => ({ 서버팜토큰: vi.fn(async () => undefined) }));

const 연결 = process.env.DATABASE_URL;
const 접두사 = 'XMD';
const 에이전트 = 'xmd-agent';
const 두대 = ['R3CR10TCVCD', 'RF9R408GKRR'];

describe.skipIf(연결 === undefined)('작성에 쓸 디바이스', () => {
  let app: FastifyInstance;
  let 서비스 = 0;
  const 원래 = process.env.AUTHORING_AGENT_USER;

  const q = async <T extends object>(sql: string, 값: unknown[] = []) => {
    const { pool } = await import('../db/index.js');
    return pool.query<T & Record<string, unknown>>(sql, 값);
  };
  const 종류로 = (kind: 'APP' | 'GAME' | 'SCREEN' | 'API', game: 'android' | 'windows' | null = null) =>
    q('UPDATE service SET kind = $2, game_platform = $3 WHERE id = $1', [서비스, kind, game]);
  const 보내기 = (본문: Record<string, unknown>) => app.inject({ method: 'POST', url: `/api/authoring/requests?service=${접두사}`, payload: 본문 });
  const 행값 = async (id: number) => (await q<{ params: Record<string, unknown> }>('SELECT params FROM authoring_request WHERE id = $1', [id])).rows[0]!.params;
  const 원본넣기 = async (params: Record<string, unknown>) =>
    Number(
      (await q<{ id: string }>(
        `INSERT INTO authoring_request (service_id, kind, params, requested_by, requested_by_name, status, claimed_by, finished_at)
         VALUES ($1, 'AUTHOR', $2, 'xmd', '검사', 'DONE', $3, now()) RETURNING id`,
        [서비스, JSON.stringify(params), 에이전트],
      )).rows[0]!.id,
    );
  const 치우기 = () => q('DELETE FROM authoring_request WHERE service_id = $1', [서비스]);

  beforeAll(async () => {
    const s = await q<{ id: string }>(
      `INSERT INTO service (prefix, name, color, tests_repo, tests_dir, kind) VALUES ($1, 'XMD 작성 디바이스 검사용', '#3A5FCD', '', 'xmd', 'APP') RETURNING id`,
      [접두사],
    );
    서비스 = Number(s.rows[0]!.id);
    process.env.AUTHORING_AGENT_USER = 에이전트;
    app = Fastify();
    app.decorateRequest('user', null);
    app.addHook('preHandler', async (req) => {
      req.user = { username: 에이전트, displayName: '작성 에이전트', role: 'member' as const, dashboard: 'read' as const, mustChangePassword: false, services: [] };
    });
    await app.register(authoringRoutes, { prefix: '/api' });
    await app.register(authoringAgentRoutes, { prefix: '/api' });
    await app.ready();
  });

  beforeEach(async () => {
    await 치우기();
    await 종류로('APP');
  });

  afterAll(async () => {
    await app.close();
    await 치우기();
    await q('DELETE FROM service WHERE id = $1', [서비스]);
    if (원래 === undefined) delete process.env.AUTHORING_AGENT_USER;
    else process.env.AUTHORING_AGENT_USER = 원래;
  });

  it('Android 앱 · 모바일 게임의 새 작성은 params.devices 를 그대로 남기고, 안 보내면 키가 없다', async () => {
    for (const [kind, game] of [['APP', null], ['GAME', 'android']] as const) {
      await 종류로(kind, game);
      const r = await 보내기({ kind: 'AUTHOR', figma: [], params: { devices: 두대 } });
      expect(r.statusCode).toBe(201);
      expect((await 행값(r.json<{ id: number }>().id)).devices).toEqual(두대);
      await 치우기();
    }
    const 없이 = await 보내기({ kind: 'AUTHOR', figma: [] });
    expect(await 행값(없이.json<{ id: number }>().id)).not.toHaveProperty('devices');
  });

  it('웹 · API · PC 게임은 400 BAD_DEVICES KIND 이고 요청이 안 남는다', async () => {
    for (const [kind, game] of [['SCREEN', null], ['API', null], ['GAME', 'windows']] as const) {
      await 종류로(kind, game);
      const r = await 보내기({ kind: 'AUTHOR', figma: [], params: { devices: 두대 } });
      expect([r.statusCode, r.json()]).toEqual([400, { error: 'BAD_DEVICES', detail: 'KIND' }]);
    }
    expect((await q('SELECT 1 FROM authoring_request WHERE service_id = $1', [서비스])).rowCount).toBe(0);
  });

  it('빈 배열 · 문자열이 아닌 값 · serial 형식이 아닌 값 · 겹친 값 · 20개 넘음 · 배열이 아닌 값은 400 BAD_DEVICES 이고 20개는 받는다', async () => {
    const 스물하나 = Array.from({ length: 21 }, (_, i) => `xmd-${String(i)}`);
    for (const devices of [[], [5], [''], [' '], ['x'.repeat(65)], ['A', 'A'], 스물하나, 'R3CR10TCVCD', null]) {
      const r = await 보내기({ kind: 'AUTHOR', figma: [], params: { devices } });
      expect([r.statusCode, r.json()]).toEqual([400, { error: 'BAD_DEVICES' }]);
    }
    expect((await q('SELECT 1 FROM authoring_request WHERE service_id = $1', [서비스])).rowCount).toBe(0);
    expect((await 보내기({ kind: 'AUTHOR', figma: [], params: { devices: 스물하나.slice(0, 20) } })).statusCode).toBe(201);
  });

  it('fun QA 와 같이 오면 400 BAD_FUNQA — fun QA 는 나눠 실행할 케이스가 없어 디바이스 단계가 없다', async () => {
    await 종류로('GAME', 'android');
    const r = await 보내기({ kind: 'AUTHOR', figma: [], params: { funQa: true, devices: 두대 } });
    expect([r.statusCode, r.json()]).toEqual([400, { error: 'BAD_FUNQA' }]);
  });

  it('다시 실행 · 이어 작성 본문에 devices 가 오면 400 BAD_DEVICES — 원본 것을 물려받는다', async () => {
    const 원본 = await 원본넣기({ devices: 두대 });
    for (const 본문 of [{ kind: 'RERUN', sourceId: 원본, params: { devices: ['X'] } }, { kind: 'AUTHOR', continueFrom: 원본, params: { devices: ['X'] } }]) {
      const r = await 보내기(본문);
      expect([r.statusCode, r.json()]).toEqual([400, { error: 'BAD_DEVICES' }]);
    }
  });

  it('다시 실행 행은 원본의 devices 를 물려받고, 원본에 없으면 키가 없다', async () => {
    const 원본 = await 원본넣기({ devices: 두대 });
    const r = await 보내기({ kind: 'RERUN', sourceId: 원본 });
    expect(r.statusCode).toBe(201);
    expect((await 행값(r.json<{ id: number }>().id)).devices).toEqual(두대);

    await 치우기();
    const 빈원본 = await 원본넣기({});
    const 빈 = await 보내기({ kind: 'RERUN', sourceId: 빈원본 });
    expect(await 행값(빈.json<{ id: number }>().id)).not.toHaveProperty('devices');
  });

  it('이어 작성 초안은 원본의 devices 를 물려받는다', async () => {
    const 원본 = await 원본넣기({ devices: 두대 });
    const { id } = await 이어작성준비({ 서비스, 원본: { id: 원본, specText: null, params: await 행값(원본) }, 누가: 'xmd', 이름: '검사' });
    expect((await 행값(id)).devices).toEqual(두대);
  });

  it('집기 응답의 params 에 devices 가 실린다', async () => {
    await q(
      `INSERT INTO authoring_request (service_id, kind, params, requested_by, requested_by_name, status) VALUES ($1, 'AUTHOR', $2, 'xmd', '검사', 'PENDING')`,
      [서비스, JSON.stringify({ devices: 두대 })],
    );
    const 집음 = (await app.inject({ method: 'POST', url: `/api/authoring/requests/claim?service=${접두사}` })).json<{ params: { devices?: string[] } }>();
    expect(집음.params.devices).toEqual(두대);
  });
});
