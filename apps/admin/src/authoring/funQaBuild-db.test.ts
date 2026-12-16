// fun QA 측정의 빌드 고정 — app-link · game-screen 이 buildNo(게임 파일을 만든 빌드 이름)를 받으면 그 빌드를 준다. fun QA 가 아니거나 그 이름이 없으면 지금처럼 최신 빌드다 (작성-앱-통로 §7 · 게임-플레이 "fun QA 작성" "받는 것")

import Fastify, { type FastifyInstance } from 'fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import appScreenAgentRoutes from './appScreen.js';

vi.mock('../execution/farmToken.js', () => ({ 서버팜토큰: vi.fn(async () => undefined) }));

const 연결 = process.env.DATABASE_URL;
const 접두사 = 'XFB';
const 에이전트 = 'xfb-agent';

describe.skipIf(연결 === undefined)('fun QA 측정의 빌드 고정', () => {
  let app: FastifyInstance;
  let 서비스 = 0;
  const 원래 = { 에이전트: process.env.AUTHORING_AGENT_USER, 팜: process.env.DEVICE_FARM_URL };

  const q = async <T extends object>(sql: string, 값: unknown[] = []) => {
    const { pool } = await import('../db/index.js');
    return pool.query<T & Record<string, unknown>>(sql, 값);
  };
  const 요청넣기 = async (params: object) =>
    Number((await q<{ id: string }>(
      `INSERT INTO authoring_request (service_id, kind, params, requested_by, requested_by_name, status, claimed_by) VALUES ($1, 'AUTHOR', $2, 'xfb', '검사', 'RUNNING', $3) RETURNING id`,
      [서비스, JSON.stringify(params), 에이전트],
    )).rows[0]!.id);
  const 올리기 = async (번호: string, 언제: string) =>
    Number((await q<{ id: string }>(`INSERT INTO app_build (service_id, env, build_no, file_path, uploaded_by, uploaded_at) VALUES ($1, 'qa', $2, '/tmp/xfb.apk', 'xfb', now() - $3::interval) RETURNING id`, [서비스, 번호, 언제])).rows[0]!.id);
  const 받기 = async (id: number, 길: string) => (await app.inject({ method: 'GET', url: `/api/authoring/requests/${id}/${길}` })).json<Record<string, unknown>>();
  const 치우기 = async () => {
    await q('DELETE FROM authoring_request WHERE service_id = $1', [서비스]);
    await q('DELETE FROM app_build WHERE service_id = $1', [서비스]);
  };

  beforeAll(async () => {
    서비스 = Number((await q<{ id: string }>(
      `INSERT INTO service (prefix, name, color, tests_repo, tests_dir, kind, game_platform) VALUES ($1, 'XFB fun QA 빌드 검사용', '#3A5FCD', '', 'xfb', 'GAME', 'android') RETURNING id`,
      [접두사],
    )).rows[0]!.id);
    await q(`INSERT INTO service_env (service_id, env, base_url, is_prod, app_path) VALUES ($1, 'qa', 'https://xfb.example', false, 'https://builds/qa.apk')`, [서비스]);
    process.env.AUTHORING_AGENT_USER = 에이전트;
    delete process.env.DEVICE_FARM_URL;
    vi.stubEnv('PLATFORM_PUBLIC_URL', 'https://qahub.xfb.test');
    vi.stubEnv('SESSION_SECRET', 'xfb-session-secret');
    app = Fastify();
    app.decorateRequest('user', null);
    app.addHook('preHandler', async (req) => {
      req.user = { username: 에이전트, displayName: '작성 에이전트', role: 'member' as const, dashboard: 'read' as const, mustChangePassword: false, services: [] };
    });
    await app.register(appScreenAgentRoutes, { prefix: '/api' });
    await app.ready();
  });

  beforeEach(치우기);

  afterAll(async () => {
    vi.unstubAllEnvs();
    await app.close();
    await 치우기();
    await q('DELETE FROM service_env WHERE service_id = $1', [서비스]);
    await q('DELETE FROM service WHERE id = $1', [서비스]);
    for (const [이름, 값] of [['AUTHORING_AGENT_USER', 원래.에이전트], ['DEVICE_FARM_URL', 원래.팜]] as const) {
      if (값 === undefined) delete process.env[이름];
      else process.env[이름] = 값;
    }
  });

  it('fun QA 의 app-link 는 buildNo 이름의 빌드를 주고 그 빌드를 행에 적는다. 이름이 없으면 최신 빌드다', async () => {
    const 옛 = await 올리기('2.1.3', '1 day');
    const 새 = await 올리기('2.1.3-new', '0 seconds');
    const 측정 = await 요청넣기({ funQa: true, maps: ['stage:Winter'], players: [1] });
    expect(await 받기(측정, 'app-link?buildNo=2.1.3')).toMatchObject({ buildNo: '2.1.3', app: expect.stringContaining(`/api/builds/${옛}/apk?`) });
    expect((await q<{ build_no: string }>('SELECT build_no FROM authoring_request WHERE id = $1', [측정])).rows[0]!.build_no).toBe('2.1.3');
    const 모름 = await 요청넣기({ funQa: true, maps: ['stage:Winter'], players: [1] });
    expect(await 받기(모름, 'app-link?buildNo=없는빌드')).toMatchObject({ buildNo: '2.1.3-new', app: expect.stringContaining(`/api/builds/${새}/apk?`) });
    // 이름을 못 찾아 최신 빌드로 간 측정은 그 빌드를 행에 적지 않는다 — 재지 않은 빌드의 리포트에 들지 않게
    expect((await q<{ build_no: string | null }>('SELECT build_no FROM authoring_request WHERE id = $1', [모름])).rows[0]!.build_no).toBeNull();
    // build(번호)가 있으면 buildNo 보다 앞선다
    expect((await 받기(모름, `app-link?build=${새}&buildNo=2.1.3`)).buildNo).toBe('2.1.3-new');
  });

  it('실제 플레이만 하는 측정의 app-link 는 buildNo 를 보지 않고 원래 측정 빌드다', async () => {
    await 올리기('2.1.3', '1 day');
    await 올리기('2.1.3-new', '0 seconds');
    const 원래 = Number((await q<{ id: string }>(
      `INSERT INTO authoring_request (service_id, kind, params, requested_by, requested_by_name, status, build_no, build_env) VALUES ($1, 'AUTHOR', '{"funQa":true,"maps":["stage:Winter"],"players":[1]}', 'xfb', '검사', 'DONE', '2.1.3', 'qa') RETURNING id`,
      [서비스],
    )).rows[0]!.id);
    const 다시 = await 요청넣기({ funQa: true, replayOf: 원래, maps: ['stage:Winter'], players: [1] });
    expect((await 받기(다시, 'app-link?buildNo=2.1.3-new')).buildNo).toBe('2.1.3');
  });

  it('fun QA 가 아닌 작성은 buildNo 를 보지 않는다 — 게임 기능 작성은 늘 최신 빌드로 배운다', async () => {
    await 올리기('2.1.3', '1 day');
    await 올리기('2.1.3-new', '0 seconds');
    const 기능 = await 요청넣기({});
    expect((await 받기(기능, 'app-link?buildNo=2.1.3')).buildNo).toBe('2.1.3-new');
  });

  it('fun QA 의 game-screen 도 buildNo 이름의 빌드를 설치하고 행에 적는다', async () => {
    await 올리기('2.1.3', '1 day');
    await 올리기('2.1.3-new', '0 seconds');
    const 측정 = await 요청넣기({ funQa: true, maps: ['stage:Winter'], players: [1] });
    await 받기(측정, 'game-screen?buildNo=2.1.3');
    expect((await q<{ build_no: string }>('SELECT build_no FROM authoring_request WHERE id = $1', [측정])).rows[0]!.build_no).toBe('2.1.3');
  });

  it('fun QA 가 아닌 게임 작성의 game-screen 은 buildNo 를 보지 않는다', async () => {
    const 옛 = await 올리기('2.1.3', '1 day');
    await 올리기('2.1.3-new', '0 seconds');
    const 기능 = await 요청넣기({});
    const 답 = await 받기(기능, 'game-screen?buildNo=2.1.3');
    expect(JSON.stringify(답)).not.toContain(`/api/builds/${옛}/`);
  });
});
