// PC 게임(Windows) 호환성 세트와 실행을 실제 DB · 가짜 Device VISION · 가짜 테스트 실행기로 본다 — 디바이스 목록 · 후보 케이스 · 빌드 설치 · 점검 켜기 · NO_PC_BUILD (도메인/호환성 §3.13 "Windows(PC 게임)")

import http from 'node:http';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { ExecuteRequest } from '@platform/kit';
import Fastify, { type FastifyInstance } from 'fastify';
import type { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { PC가비었나 } from '../execution/phone.js';
import { 러너답 } from '../execution/runnerFixture.js';
import { 환경쓰기 } from '../perf/deviceFixture.js';
import { 설정 } from './runEngine.js';
import compatRunRoutes from './runRoutes.js';
import compatRoutes from './routes.js';

const 연결 = process.env.DATABASE_URL;

const 팜기기 = [
  { serial: 'pc-pc1', platform: 'windows', state: 'IDLE', model: 'Desktop', osVersion: '11', manufacturer: 'LENOVO', resolution: '1920x1080' },
  { serial: 'XCWA1', state: 'IDLE', model: 'SM-A', osVersion: '14', manufacturer: 'samsung', resolution: '1080x2400' },
];

const 쉼 = (ms: number) => new Promise((r) => setTimeout(r, ms));
const 받기 = (req: http.IncomingMessage) => new Promise<string>((r) => { let b = ''; req.on('data', (c: Buffer) => (b += c.toString())); req.on('end', () => r(b)); });

describe.skipIf(연결 === undefined)('호환성 Windows 세트 · 실행', { timeout: 60_000 }, () => {
  let app: FastifyInstance;
  let pool: Pool;
  let 팜: http.Server;
  let 러너: http.Server;
  let 폴더 = '';
  let 프로젝트 = 0;
  let 앱 = 0;
  let 세트 = 0;
  let 설치실패 = false;
  const 부름: string[] = [];
  const 보낸것: ExecuteRequest[] = [];
  const 옛설정 = { ...설정 };
  const 옛환경 = { DEVICE_FARM_URL: process.env.DEVICE_FARM_URL, RUNNER_URL: process.env.RUNNER_URL, PLATFORM_ARTIFACTS_DIR: process.env.PLATFORM_ARTIFACTS_DIR, PLATFORM_TESTS_DIR: process.env.PLATFORM_TESTS_DIR, DEVICE_FARM_RUN_AS: process.env.DEVICE_FARM_RUN_AS };

  const 주소 = (s: http.Server) => `http://127.0.0.1:${(s.address() as { port: number }).port}`;
  const 끝나길 = async (runId: number) => {
    for (let i = 0; i < 200; i++) {
      const r = await pool.query<{ status: string }>('SELECT status FROM test_run WHERE run_id = $1', [runId]);
      if (r.rows[0]?.status !== 'RUNNING') return r.rows[0]?.status;
      await 쉼(50);
    }
    return 'RUNNING';
  };
  const 실행 = () => app.inject({ method: 'POST', url: `/api/compat-sets/${세트}/runs`, payload: { env: 'qa' } });

  beforeAll(async () => {
    ({ pool } = await import('../db/index.js'));
    폴더 = await mkdtemp(join(tmpdir(), 'xcw-'));
    const zip = join(폴더, 'cats.zip');
    await writeFile(zip, 'zip');

    팜 = http.createServer((req, res) => {
      void (async () => {
        const json = (code: number, v: object) => res.writeHead(code, { 'content-type': 'application/json' }).end(JSON.stringify({ value: v }));
        const 길 = req.url ?? '';
        if (길 === '/api/devices') return json(200, { devices: 팜기기, now: 0 });
        await 받기(req);
        부름.push(`${req.method ?? ''} ${길}`);
        if (길.endsWith('/install')) return 설치실패 ? json(500, { message: '디스크 부족' }) : json(200, { game: 'CatsGo.exe' });
        if (/\/hold(\/extend)?$/.test(길)) return json(200, { held: {} });
        return res.writeHead(404).end();
      })();
    });
    러너 = http.createServer((req, res) => {
      void (async () => {
        if (req.url === '/health') return res.writeHead(200).end('{}');
        const body = JSON.parse(await 받기(req)) as ExecuteRequest;
        보낸것.push(body);
        const 곳 = join(폴더, 'runs', String(body.runId), String(body.historyId), 'farm');
        await mkdir(곳, { recursive: true });
        await writeFile(join(곳, 'ui-check.json'), JSON.stringify({ version: 1, status: 'done', screens: [] }));
        res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(러너답(body, { durationMs: 100, steps: [{ seq: 1, title: '상점 연다', status: 'PASS', durationMs: 100, assertions: [] }] })));
      })();
    });
    await new Promise<void>((r) => 팜.listen(0, '127.0.0.1', r));
    await new Promise<void>((r) => 러너.listen(0, '127.0.0.1', r));
    환경쓰기({ DEVICE_FARM_URL: 주소(팜), RUNNER_URL: 주소(러너), PLATFORM_ARTIFACTS_DIR: 폴더, PLATFORM_TESTS_DIR: join(폴더, 'tests'), DEVICE_FARM_RUN_AS: undefined });
    Object.assign(설정, { 다시잡기ms: 30, 잡기상한ms: 60_000, 점검간격ms: 30, 점검상한ms: 60_000 });

    app = Fastify();
    app.decorateRequest('user', null);
    await app.register(compatRoutes, { prefix: '/api' });
    await app.register(compatRunRoutes, { prefix: '/api' });
    await app.ready();

    프로젝트 = Number((await pool.query<{ id: string }>(`INSERT INTO project (name) VALUES ('XCW 프로젝트') RETURNING id`)).rows[0]?.id);
    앱 = Number((await pool.query<{ id: string }>(
      `INSERT INTO service (prefix, name, color, tests_repo, tests_dir, project_id, kind, game_platform) VALUES ('XCW', 'XCW', '#445566', '', 'xcw', $1, 'GAME', 'windows') RETURNING id`,
      [프로젝트],
    )).rows[0]?.id);
    await pool.query(`INSERT INTO service_env (service_id, env, base_url) VALUES ($1, 'qa', 'https://qa.example.com')`, [앱]);
    await pool.query(`INSERT INTO app_build (service_id, env, build_no, file_path, uploaded_by) VALUES ($1, 'qa', '59', $2, 'xcw')`, [앱, zip]);
    await pool.query(`INSERT INTO test_case (tc_id, name, platforms, file_path, param_schema, expected_schema) VALUES
      ('XCW-001', '상점 열기', '["windows"]', 'tests/xcw/a.spec.ts', '{}', '{}'), ('XCW-002', '패드로 상점 열기', '["windows-ps5"]', 'tests/xcw/b.spec.ts', '{}', '{}'),
      ('XCW-003', '폰 상점', '["android"]', 'tests/xcw/c.spec.ts', '{}', '{}')`);
    await pool.query(`INSERT INTO case_screen (tc_id, file, screen_url, name, open_urls) VALUES
      ('XCW-001', 'tests/xcw/pages/shop.page.ts', 'game:Main/Canvas/Shop', '상점', '{}'), ('XCW-002', 'tests/xcw/pages/pad.page.ts', 'game:Main/Canvas/Pad', '패드 상점', '{}'),
      ('XCW-003', 'tests/xcw/pages/phone.page.ts', 'game:Main/Canvas/Phone', '폰 상점', '{}')`);
  }, 60_000);

  afterAll(async () => {
    Object.assign(설정, 옛설정);
    환경쓰기(옛환경);
    await app?.close();
    for (const s of [팜, 러너]) {
      s?.closeAllConnections();
      await new Promise<void>((r) => (s === undefined ? r() : s.close(() => r())));
    }
    const runs = (await pool.query<{ run_id: string }>('SELECT run_id FROM test_run WHERE service_id = $1', [앱])).rows.map((r) => r.run_id);
    await pool.query('DELETE FROM compat_screen WHERE run_id = ANY($1::bigint[])', [runs]);
    await pool.query('DELETE FROM compat_run_case WHERE run_id = ANY($1::bigint[])', [runs]);
    await pool.query('DELETE FROM compat_run_device WHERE run_id = ANY($1::bigint[])', [runs]);
    await pool.query('DELETE FROM test_run WHERE service_id = $1', [앱]);
    await pool.query('DELETE FROM compat_set WHERE service_id = $1', [앱]);
    await pool.query(`DELETE FROM case_screen WHERE tc_id IN ('XCW-001', 'XCW-002', 'XCW-003')`);
    await pool.query(`DELETE FROM test_case WHERE tc_id IN ('XCW-001', 'XCW-002', 'XCW-003')`);
    await pool.query('DELETE FROM app_build WHERE service_id = $1', [앱]);
    await pool.query('DELETE FROM service_env WHERE service_id = $1', [앱]);
    await pool.query('DELETE FROM service WHERE id = $1', [앱]);
    await pool.query('DELETE FROM project WHERE id = $1', [프로젝트]);
    await rm(폴더, { recursive: true, force: true });
  }, 60_000);

  it('디바이스 목록은 ?platform=windows 면 PC 줄만 formFactor pc 로 주고 다른 값은 400 이다', async () => {
    expect((await app.inject({ method: 'GET', url: '/api/compat-devices?platform=windows' })).json()).toEqual({
      devices: [{ serial: 'pc-pc1', platform: 'windows', model: 'Desktop', manufacturer: 'LENOVO', os: '11', resolution: '1920x1080', state: 'IDLE', formFactor: 'pc' }],
    });
    expect((await app.inject({ method: 'GET', url: '/api/compat-devices' })).json<{ devices: { serial: string; platform: string }[] }>().devices).toEqual([
      expect.objectContaining({ serial: 'XCWA1', platform: 'android' }),
    ]);
    expect((await app.inject({ method: 'GET', url: '/api/compat-devices?platform=ios' })).json()).toMatchObject({ error: 'INVALID_REQUEST' });
  });

  it('Windows 세트는 windows 케이스만 고르고(패드 · android 케이스는 UNKNOWN_CASE) PC 만 받으며 모델별 1대를 끈 채 저장한다', async () => {
    expect((await app.inject({ method: 'POST', url: '/api/compat-sets/preview', payload: { serviceId: 앱, addedCases: [] } })).json()).toMatchObject({ auto: [{ tcId: 'XCW-001' }] });
    expect((await app.inject({ method: 'POST', url: '/api/compat-sets/preview', payload: { serviceId: 앱, addedCases: ['XCW-002', 'XCW-003'] } })).json())
      .toEqual({ error: 'UNKNOWN_CASE', tcIds: ['XCW-002', 'XCW-003'] });
    const 몸 = { serviceId: 앱, name: 'XCW PC 세트', onePerModel: true, addedCases: [] };
    expect((await app.inject({ method: 'POST', url: '/api/compat-sets', payload: { ...몸, devices: [{ serial: 'XCWA1' }] } })).json()).toEqual({ error: 'UNKNOWN_DEVICE', serials: ['XCWA1'] });
    const 만듦 = await app.inject({ method: 'POST', url: '/api/compat-sets', payload: { ...몸, devices: [{ serial: 'pc-pc1' }] } });
    expect(만듦.statusCode).toBe(201);
    세트 = 만듦.json<{ id: number }>().id;
    expect((await app.inject({ method: 'GET', url: `/api/compat-sets/${세트}` })).json()).toMatchObject({ onePerModel: false, devices: [{ serial: 'pc-pc1', model: 'Desktop', name: 'Desktop' }] });
  });

  it('실행은 PC 를 번호 할당하고 최신 PC 빌드를 설치해 게임 이름 · 점검 켜기를 싣고, 마치면 반납하고 PC 대기열을 비운다', async () => {
    const 시작 = await 실행();
    expect(시작.statusCode).toBe(201);
    const { runId } = 시작.json<{ runId: number }>();
    expect(await 끝나길(runId)).toBe('FINISHED');
    expect(보낸것.map((b) => ({ tcId: b.cases[0]?.tcId, platform: b.platform, udid: b.udid, app: b.app, uiCheck: b.uiCheck, engine: b.engine }))).toEqual([
      { tcId: 'XCW-001', platform: 'windows', udid: 'pc-pc1', app: 'CatsGo.exe', uiCheck: true, engine: 'GAME' },
    ]);
    expect(부름.filter((x) => x.includes('/api/devices/') && !x.endsWith('/extend'))).toEqual(['POST /api/devices/pc-pc1/hold', 'POST /api/devices/pc-pc1/install', 'DELETE /api/devices/pc-pc1/hold']);
    expect(PC가비었나()).toBe(true);
    const 결과 = await app.inject({ method: 'GET', url: `/api/compat-runs/${String(runId)}` });
    expect(결과.json<{ run: { platform: string } }>().run.platform).toBe('windows');
  });

  it('설치가 실패하면 그 상태의 케이스를 그 문장으로 NA 로 닫는다', async () => {
    설치실패 = true;
    보낸것.length = 0;
    try {
      const { runId } = (await 실행()).json<{ runId: number }>();
      expect(await 끝나길(runId)).toBe('FINISHED');
      expect(보낸것).toEqual([]);
      expect((await pool.query("SELECT status, error->>'message' AS message FROM compat_run_case WHERE run_id = $1", [runId])).rows).toEqual([
        { status: 'NA', message: 'Device VISION 이 Windows 빌드를 설치하지 못했습니다: 디스크 부족' },
      ]);
      expect(PC가비었나()).toBe(true);
    } finally {
      설치실패 = false;
    }
  });

  it('그 대상 서버의 PC 빌드가 없으면 실행을 만들지 않고 400 NO_PC_BUILD 다', async () => {
    await pool.query('UPDATE app_build SET env = $2 WHERE service_id = $1', [앱, 'dev']);
    try {
      expect((await 실행()).json()).toEqual({ error: 'NO_PC_BUILD', detail: 'Windows 빌드가 없습니다' });
    } finally {
      await pool.query('UPDATE app_build SET env = $2 WHERE service_id = $1', [앱, 'qa']);
    }
  });
});
