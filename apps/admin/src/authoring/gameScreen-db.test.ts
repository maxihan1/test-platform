// 게임 첫 화면 통로와 앱 · 게임 요청의 화면 기록 줄 — 게임만 game-screen · 게임은 app-screen 을 안 탄다 · 앱 파일이 없으면 이유 · 창 · 화면 기록은 앱 줄에 (도메인/게임 §7 · §3.10 「지도」 · 작성 §3.6 「앱 · 게임 역방향」 4)

import Fastify, { type FastifyInstance } from 'fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { PC로, PC기다리는실행있나, PC기다림_ms } from '../execution/pcFarm.js';
import { 서버팜토큰 } from '../execution/farmToken.js';
import prdAgentRoutes from '../prd/agentRoutes.js';

import appScreenAgentRoutes from './appScreen.js';

vi.mock('../execution/farmToken.js', () => ({ 서버팜토큰: vi.fn(async () => undefined) }));

const 연결 = process.env.DATABASE_URL;
const 접두사 = 'XGS';
const 에이전트 = 'xgs-agent';

describe.skipIf(연결 === undefined)('게임 첫 화면 · 게임 화면 기록 줄', () => {
  let app: FastifyInstance;
  let 서비스 = 0;
  const 원래 = { 에이전트: process.env.AUTHORING_AGENT_USER, 팜: process.env.DEVICE_FARM_URL };

  const q = async <T extends object>(sql: string, 값: unknown[] = []) => {
    const { pool } = await import('../db/index.js');
    return pool.query<T & Record<string, unknown>>(sql, 값);
  };
  const 요청넣기 = async (env: string | null = null) => {
    const r = await q<{ id: string }>(
      `INSERT INTO authoring_request (service_id, kind, params, requested_by, requested_by_name, status, claimed_by, env)
       VALUES ($1, 'AUTHOR', '{}', 'xgs', '검사', 'RUNNING', $2, $3) RETURNING id`,
      [서비스, 에이전트, env],
    );
    return Number(r.rows[0]!.id);
  };
  const 줄들 = async (값: [env: string, appPath: string | null, isProd: boolean][]) => {
    await q('DELETE FROM service_env WHERE service_id = $1', [서비스]);
    for (const [env, appPath, isProd] of 값) {
      await q(`INSERT INTO service_env (service_id, env, base_url, is_prod, app_path) VALUES ($1, $2, 'https://xgs.example', $3, $4)`, [서비스, env, isProd, appPath]);
    }
  };
  const 종류 = (kind: string) => q("UPDATE service SET kind = $2, game_platform = CASE WHEN $2 = 'GAME' THEN 'android' END WHERE id = $1", [서비스, kind]);
  const 받기 = async (id: number, 길: string) => (await app.inject({ method: 'GET', url: `/api/authoring/requests/${id}/${길}` })).json();
  const 치우기 = async () => {
    await q('DELETE FROM screen_link WHERE service_id = $1', [서비스]);
    await q('DELETE FROM screen_found WHERE service_id = $1', [서비스]);
    await q('DELETE FROM screen_record WHERE service_id = $1', [서비스]);
    await q('DELETE FROM authoring_request WHERE service_id = $1', [서비스]);
    await q('DELETE FROM app_build WHERE service_id = $1', [서비스]);
    await q('DELETE FROM service_env WHERE service_id = $1', [서비스]);
  };

  beforeAll(async () => {
    const s = await q<{ id: string }>(
      `INSERT INTO service (prefix, name, color, tests_repo, tests_dir, kind, game_platform) VALUES ($1, 'XGS 게임 첫 화면 검사용', '#3A5FCD', '', 'xgs', 'GAME', 'android') RETURNING id`,
      [접두사],
    );
    서비스 = Number(s.rows[0]!.id);
    process.env.AUTHORING_AGENT_USER = 에이전트;
    // 팜이 없는 배치 — 러너 · 팜을 부르기 전에 이유로 끝나 네트워크 없이 본다
    delete process.env.DEVICE_FARM_URL;
    app = Fastify();
    app.decorateRequest('user', null);
    app.addHook('preHandler', async (req) => {
      req.user = { username: 에이전트, displayName: '작성 에이전트', role: 'member' as const, dashboard: 'read' as const, mustChangePassword: false, services: [] };
    });
    await app.register(appScreenAgentRoutes, { prefix: '/api' });
    await app.register(prdAgentRoutes, { prefix: '/api' });
    await app.ready();
  });

  beforeEach(async () => {
    await 치우기();
    await 종류('GAME');
  });

  afterAll(async () => {
    await app.close();
    await 치우기();
    await q('DELETE FROM service WHERE id = $1', [서비스]);
    for (const [이름, 값] of [['AUTHORING_AGENT_USER', 원래.에이전트], ['DEVICE_FARM_URL', 원래.팜]] as const) {
      if (값 === undefined) delete process.env[이름];
      else process.env[이름] = 값;
    }
  });

  it('app-link 는 폰을 잡지 않고 앱 줄의 링크만 준다 — 앱이 없으면 null, 올린 빌드는 부를 때 새로 만든 서명 링크다', async () => {
    await 줄들([['dev', null, false]]);
    expect(await 받기(await 요청넣기(), 'app-link')).toEqual({ app: null, buildNo: null });

    await 치우기();
    await 줄들([['dev', null, false], ['qa', 'https://builds/qa.apk', false]]);
    const id = await 요청넣기();
    expect(await 받기(id, 'app-link')).toEqual({ app: 'https://builds/qa.apk', buildNo: null });

    vi.stubEnv('PLATFORM_PUBLIC_URL', 'https://qahub.xgs.test');
    vi.stubEnv('SESSION_SECRET', 'xgs-session-secret');
    try {
      const 올리기 = async (번호: string, 언제: string) =>
        Number((await q<{ id: string }>(`INSERT INTO app_build (service_id, env, build_no, file_path, uploaded_by, uploaded_at) VALUES ($1, 'qa', $2, '/tmp/xgs.apk', 'xgs', now() - $3::interval) RETURNING id`, [서비스, 번호, 언제])).rows[0]!.id);
      const 첫빌드 = await 올리기('xgs-1', '1 hour');
      const { app: 링크, buildNo } = (await 받기(id, 'app-link')) as { app: string; buildNo: string };
      expect(buildNo).toBe('xgs-1');
      expect(링크).toMatch(new RegExp(`^https://qahub\\.xgs\\.test/api/builds/${첫빌드}/apk\\?exp=\\d+&sig=`));
      expect(Number(/exp=(\d+)/.exec(링크)?.[1]) * 1000).toBeGreaterThan(Date.now() + 60 * 60_000);

      // 도중에 새 빌드가 올라와도 시작 때의 빌드를 준다. 그 빌드가 없거나 다른 애플리케이션 것이면 최신 빌드다
      const 새빌드 = await 올리기('xgs-2', '0 seconds');
      expect((await 받기(id, `app-link?build=${첫빌드}`)).app).toContain(`/api/builds/${첫빌드}/apk?`);
      expect((await 받기(id, 'app-link')).app).toContain(`/api/builds/${새빌드}/apk?`);
      expect((await 받기(id, 'app-link?build=999999999')).app).toContain(`/api/builds/${새빌드}/apk?`);
      // 빌드 번호는 그 링크가 까는 빌드의 것이다 — 앱 조작 맵 줄이 「어느 빌드에서 통과」로 단다 (APP-F4-05)
      expect((await 받기(id, `app-link?build=${첫빌드}`)).buildNo).toBe('xgs-1');
      expect((await 받기(id, 'app-link?build=999999999')).buildNo).toBe('xgs-2');
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it('app-link 는 빈 PC 를 기다리는 정식 실행이 있을 때만 pcWaiting 을 싣는다 — 게임을 배우느라 PC 를 쥔 작성이 비켜 준다 (GAME-F6-03)', async () => {
    const id = await 요청넣기();
    expect(await 받기(id, 'app-link')).not.toHaveProperty('pcWaiting');
    let 깨우기 = () => {};
    const 거절 = (async () => new Response(JSON.stringify({ value: { refused: '모두 잡힘' } }), { status: 409 })) as typeof fetch;
    let 멈춤 = false;
    const 실행 = PC로('http://farm.xgs.test', '/tmp/xgs.zip', { 기다림ms: PC기다림_ms, 멈췄나: () => 멈춤, 토큰: async () => undefined, 부르기: 거절, 쉬기: () => new Promise<void>((끝) => (깨우기 = 끝)) }, async () => null, () => null);
    await vi.waitFor(() => expect(PC기다리는실행있나()).toBe(true));
    expect(await 받기(id, 'app-link')).toMatchObject({ pcWaiting: true });
    멈춤 = true;
    깨우기();
    await 실행;
    expect(await 받기(id, 'app-link')).not.toHaveProperty('pcWaiting');
  });

  it('app-link 는 팜이 붙었으면 서버 계정 팜 토큰도 같이 준다 — 앱이 없어져도 준다(잡은 폰을 놓아야 한다) · 팜이 없으면 token 칸이 없다', async () => {
    await 줄들([['qa', 'https://builds/qa.apk', false]]);
    const id = await 요청넣기();
    vi.mocked(서버팜토큰).mockClear();
    expect(await 받기(id, 'app-link')).toEqual({ app: 'https://builds/qa.apk', buildNo: null });
    expect(서버팜토큰).not.toHaveBeenCalled();

    vi.stubEnv('DEVICE_FARM_URL', 'http://farm.xgs.test');
    try {
      vi.mocked(서버팜토큰).mockResolvedValueOnce('pat_xgs_new');
      expect(await 받기(id, 'app-link')).toEqual({ app: 'https://builds/qa.apk', buildNo: null, token: 'pat_xgs_new' });
      expect(await 받기(id, 'app-link')).toEqual({ app: 'https://builds/qa.apk', buildNo: null });

      await 치우기();
      await 줄들([['qa', null, false]]);
      vi.mocked(서버팜토큰).mockResolvedValueOnce('pat_xgs_late');
      expect(await 받기(await 요청넣기(), 'app-link')).toEqual({ app: null, buildNo: null, token: 'pat_xgs_late' });
    } finally {
      vi.unstubAllEnvs();
      vi.mocked(서버팜토큰).mockClear();
    }
  });

  it('fun QA 작성은 빌드를 처음 내줄 때 그 빌드 이름과 대상 서버 줄을 적고, 뒤에 새 빌드가 와도 안 바꾼다 — 다른 작성 · 앱 파일 경로는 안 적는다', async () => {
    await 줄들([['dev', null, false], ['qa', 'https://builds/qa.apk', false]]);
    const 펀QA = Number(
      (await q<{ id: string }>(
        `INSERT INTO authoring_request (service_id, kind, params, requested_by, requested_by_name, status, claimed_by) VALUES ($1, 'AUTHOR', '{"funQa":true}', 'xgs', '검사', 'RUNNING', $2) RETURNING id`,
        [서비스, 에이전트],
      )).rows[0]!.id,
    );
    const 기능 = await 요청넣기();
    const 적은것 = async (id: number) => (await q<{ build_no: string | null; build_env: string | null }>('SELECT build_no, build_env FROM authoring_request WHERE id = $1', [id])).rows[0];

    await 받기(펀QA, 'game-screen');
    expect(await 적은것(펀QA)).toEqual({ build_no: null, build_env: null });

    vi.stubEnv('PLATFORM_PUBLIC_URL', 'https://qahub.xgs.test');
    vi.stubEnv('SESSION_SECRET', 'xgs-session-secret');
    try {
      const 올리기 = (번호: string, 언제: string) => q(`INSERT INTO app_build (service_id, env, build_no, file_path, uploaded_by, uploaded_at) VALUES ($1, 'qa', $2, '/tmp/xgs.apk', 'xgs', now() - $3::interval)`, [서비스, 번호, 언제]);
      await 올리기('xgs-59', '1 hour');
      await 받기(펀QA, 'game-screen');
      await 받기(기능, 'game-screen');
      expect(await 적은것(펀QA)).toEqual({ build_no: 'xgs-59', build_env: 'qa' });
      expect(await 적은것(기능)).toEqual({ build_no: null, build_env: null });

      await 올리기('xgs-60', '0 seconds');
      expect((await 받기(펀QA, 'app-link')).buildNo).toBe('xgs-60');
      expect(await 적은것(펀QA)).toEqual({ build_no: 'xgs-59', build_env: 'qa' });
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it('게임은 game-screen 이 앱 줄의 앱 파일로 읽으러 가고 app-screen 은 비운다', async () => {
    await 줄들([['dev', null, false], ['qa', 'https://builds/qa.apk', false]]);
    const id = await 요청넣기();

    expect(await 받기(id, 'game-screen')).toEqual({ screen: null, reason: 'Device VISION(DEVICE_FARM_URL)이 연결되어 있지 않다', game: null });
    expect(await 받기(id, 'app-screen')).toEqual({ screen: null, reason: null, appium: null });
  });

  it('서버 계정 대신 PAT 하나로 팜 폰을 잡고 러너 farmToken 에 싣고 응답 appium.token 으로도 준다', async () => {
    await 종류('APP');
    await 줄들([['qa', 'https://builds/qa.apk', false]]);
    const id = await 요청넣기();
    vi.mocked(서버팜토큰).mockResolvedValueOnce('pat_xgs');
    // 팜과 러너를 한 가짜 서버로 — 팜은 빈 폰 하나를 내주고 러너는 받은 몸을 남긴다
    const 팜머리들: (string | undefined)[] = [];
    const 러너몸들: unknown[] = [];
    const 잡기몸들: unknown[] = [];
    const 가짜 = Fastify();
    가짜.get('/api/devices', async (req) => {
      팜머리들.push(req.headers.authorization);
      return { value: { devices: [{ serial: 'XGS1', state: 'IDLE' }] } };
    });
    가짜.route({ method: ['POST', 'DELETE'], url: '/api/devices/XGS1/hold', handler: async (req) => {
      팜머리들.push(req.headers.authorization);
      if (req.method === 'POST') 잡기몸들.push(req.body);
      return { held: {} };
    } });
    가짜.post('/app-screen', async (req) => {
      러너몸들.push(req.body);
      return { screen: '화면 · 요소 1개' };
    });
    const 주소 = await 가짜.listen({ port: 0, host: '127.0.0.1' });
    const 원래러너 = process.env.RUNNER_URL;
    process.env.DEVICE_FARM_URL = 주소;
    process.env.RUNNER_URL = 주소;
    try {
      expect(await 받기(id, 'app-screen')).toEqual({
        screen: '화면 · 요소 1개',
        reason: null,
        appium: { url: `${주소}/wd/hub`, app: 'https://builds/qa.apk', token: 'pat_xgs' },
      });
    } finally {
      delete process.env.DEVICE_FARM_URL;
      if (원래러너 === undefined) delete process.env.RUNNER_URL;
      else process.env.RUNNER_URL = 원래러너;
      await 가짜.close();
    }
    expect(러너몸들).toEqual([{ app: 'https://builds/qa.apk', udid: 'XGS1', farmToken: 'pat_xgs' }]);
    expect(팜머리들).toEqual(['Bearer pat_xgs', 'Bearer pat_xgs', 'Bearer pat_xgs']);
    // 작성을 요청한 사람과 테스트 작성을 VISION 에 보인다 (러너 §5.2 "요청한 사람 · 용도")
    expect(잡기몸들).toEqual([{ minutes: 30, exclusive: true, ticket: expect.any(String), requestedBy: '검사', purpose: 'authoring' }]);
    expect(서버팜토큰).toHaveBeenCalledOnce();
  });

  it('앱 파일 칸이 스토어 앱 패키지 이름이면 그 앱이 깔린 폰만 묻고, 없으면 그 이유를 적되 AI 가 붙을 앱은 준다', async () => {
    await 종류('APP');
    await 줄들([['qa', 'com.xgs.app', false]]);
    const id = await 요청넣기();
    const 물음: string[] = [];
    const 가짜 = Fastify();
    가짜.get('/api/devices', async (req) => {
      물음.push(req.url);
      return { value: { devices: [] } };
    });
    const 주소 = await 가짜.listen({ port: 0, host: '127.0.0.1' });
    process.env.DEVICE_FARM_URL = 주소;
    try {
      expect(await 받기(id, 'app-screen')).toMatchObject({
        screen: null,
        reason: 'Device VISION 에 com.xgs.app 가 설치된 디바이스가 없습니다',
        appium: { url: `${주소}/wd/hub`, app: 'com.xgs.app' },
      });
    } finally {
      delete process.env.DEVICE_FARM_URL;
      await 가짜.close();
    }
    expect(물음).toEqual(['/api/devices?app=com.xgs.app']);
  });

  it('게임인데 운영 아닌 줄에 앱 파일이 없으면 이유를 적는다 — 켤 게임이 없다', async () => {
    await 줄들([['dev', null, false], ['prod', 'https://builds/prod.apk', true]]);
    const id = await 요청넣기();

    expect(await 받기(id, 'game-screen')).toEqual({ screen: null, reason: '대상 서버 줄에 게임 앱 파일 경로가 없다', game: null });
  });

  it('게임이 아니면 game-screen 은 비우고 app-screen 은 지금처럼 읽으러 간다', async () => {
    await 종류('APP');
    await 줄들([['qa', 'https://builds/qa.apk', false]]);
    const id = await 요청넣기();

    expect(await 받기(id, 'game-screen')).toEqual({ screen: null, reason: null, game: null });
    expect(await 받기(id, 'app-screen')).toEqual({ screen: null, reason: 'Device VISION(DEVICE_FARM_URL)이 연결되어 있지 않다', appium: null });
  });

  it('대상 서버가 없는 게임 요청의 창 기록은 앱 줄에 두고 그 줄에서 읽는다', async () => {
    await 줄들([['dev', null, false], ['qa', 'https://builds/qa.apk', false]]);
    const id = await 요청넣기();
    const 창 = { state: '로그아웃', url: 'game:Login', name: '로그인', textFp: 'ab12', structFp: 'cd34', record: '# scene:Login\n- Button LoginButton', crawledAt: '2026-10-23T00:00:00Z', links: [{ toUrl: 'game:Login/Canvas/SignupPanel', via: 'SignupButton 「가입」' }] };

    const 올림 = await app.inject({ method: 'PUT', url: `/api/authoring/requests/${id}/screens`, payload: 창 });

    expect(올림.statusCode).toBe(204);
    const 줄 = await q<{ env: string }>('SELECT env FROM screen_record WHERE service_id = $1', [서비스]);
    expect(줄.rows.map((r) => r.env)).toEqual(['qa']);
    const 읽음 = await 받기(id, 'screens');
    expect(읽음.screens.map((s: { url: string }) => s.url)).toEqual(['game:Login']);
    expect(읽음.links).toEqual([{ state: '로그아웃', fromUrl: 'game:Login', toUrl: 'game:Login/Canvas/SignupPanel', via: 'SignupButton 「가입」' }]);
  });

  it('PC 게임 요청의 창 기록은 앱 경로가 없어도 빌드가 있는 줄에 둔다 — 집기 계정 · app-link 와 같은 줄', async () => {
    await 줄들([['dev', null, false], ['qa', null, false]]);
    await q(`UPDATE service SET game_platform = 'windows' WHERE id = $1`, [서비스]);
    await q(`INSERT INTO app_build (service_id, env, build_no, file_path, uploaded_by) VALUES ($1, 'qa', 'xgs-pc-1', '/tmp/xgs.zip', 'xgs')`, [서비스]);
    const id = await 요청넣기();
    const 창 = { state: '로그아웃', url: 'game:MainMenu', name: '로그인', textFp: 'ab12', structFp: 'cd34', record: '# scene:MainMenu', crawledAt: '2026-11-22T00:00:00Z', links: [] };

    const 올림 = await app.inject({ method: 'PUT', url: `/api/authoring/requests/${id}/screens`, payload: 창 });

    expect(올림.statusCode).toBe(204);
    const 줄 = await q<{ env: string }>('SELECT env FROM screen_record WHERE service_id = $1', [서비스]);
    expect(줄.rows.map((r) => r.env)).toEqual(['qa']);
  });

  it('본 창 알리기(done)도 앱 줄의 찾은 창으로 남고, 못 본 창은 complete 가 비면 안 지운다', async () => {
    await 줄들([['dev', null, false], ['qa', 'https://builds/qa.apk', false]]);
    const id = await 요청넣기();

    const r = await app.inject({ method: 'POST', url: `/api/authoring/requests/${id}/screens/done`, payload: { seen: [{ state: '로그인:일반 회원', url: 'game:World/Canvas/InventoryPanel', name: '인벤토리' }], complete: [] } });

    expect(r.json()).toEqual({ deleted: 0, viewport: null });
    const 찾음 = await q<{ env: string; url: string }>('SELECT env, url FROM screen_found WHERE service_id = $1', [서비스]);
    expect(찾음.rows.map((x) => [x.env, x.url])).toEqual([['qa', 'game:World/Canvas/InventoryPanel']]);
  });

  it('게임인데 운영 아닌 앱 줄이 없으면 웹과 같이 빈 목록 · 400 BAD_SCREEN env 다', async () => {
    await 줄들([['prod', 'https://builds/prod.apk', true]]);
    const id = await 요청넣기();

    expect(await 받기(id, 'screens')).toEqual({ screens: [], links: [] });
    const r = await app.inject({ method: 'POST', url: `/api/authoring/requests/${id}/screens/done`, payload: { seen: [], complete: [] } });
    expect([r.statusCode, r.json()]).toEqual([400, { error: 'BAD_SCREEN', detail: 'env' }]);
  });

  it('Android 앱 요청의 화면 기록도 앱 줄에 둔다 — 대조 요청은 그 대상 서버 줄, 대상 서버가 없으면 앱 파일이 있는 첫 줄 (APP-F2-05)', async () => {
    await 종류('APP');
    await 줄들([['dev', 'com.shop.app', false], ['qa', 'https://builds/qa.apk', false]]);
    const 화면 = { state: '로그아웃', url: 'app:.Main/홈', name: '홈', textFp: 'ab12', structFp: 'cd34', record: '# app:.Main/홈\n- Button 로그인', crawledAt: '2026-11-04T00:00:00Z', links: [] };

    for (const env of ['qa', null]) {
      const id = await 요청넣기(env);
      expect((await app.inject({ method: 'PUT', url: `/api/authoring/requests/${id}/screens`, payload: 화면 })).statusCode).toBe(204);
      expect((await 받기(id, 'screens')).screens.map((s: { url: string }) => s.url)).toEqual(['app:.Main/홈']);
    }
    const 줄 = await q<{ env: string }>('SELECT env FROM screen_record WHERE service_id = $1 ORDER BY env', [서비스]);
    expect(줄.rows.map((r) => r.env)).toEqual(['dev', 'qa']);
  });

  it('웹 요청은 대상 서버가 없으면 지금처럼 올리지 못한다', async () => {
    await 종류('SCREEN');
    await 줄들([['qa', 'https://builds/qa.apk', false]]);
    const id = await 요청넣기();

    const r = await app.inject({ method: 'PUT', url: `/api/authoring/requests/${id}/screens`, payload: {} });

    expect([r.statusCode, r.json()]).toEqual([400, { error: 'BAD_SCREEN', detail: 'env' }]);
  });
});
