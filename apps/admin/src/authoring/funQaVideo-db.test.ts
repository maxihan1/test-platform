// fun QA 실제 플레이 칸 영상 통로 — 리포트 칸의 VISION 녹화 번호로 PC 녹화 조각을 받아 흘려보내고, VISION 이 안 받는 Range 는 앞을 읽고 버려 맞춘다 (도메인/작성-통로 §7 GET .../funqa-video)

import Fastify, { type FastifyInstance } from 'fastify';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import funQaRoutes from './funQaRoutes.js';

const 연결 = process.env.DATABASE_URL;
const 접두사 = 'XFV';
const 팜 = 'http://vision.test:4723';
const 조각 = Uint8Array.from({ length: 1000 }, (_, i) => i % 251);

const 칸 = (stage: string, actual: Record<string, unknown>) => ({ stage, waves: 2, reached: 2, hp: [9, 8], teams: [], plants: [], actions: [], loadouts: [], shared: null, actual });
const 깸 = { result: 'clear', reached: 2, hp: [9, 9], sec: 400, why: null };
const 리포트 = {
  summary: '4P 실제 플레이 영상 검사',
  caveat: '시뮬레이션 결과이고 실제 플레이로 확인하지 않았습니다. 플레이 횟수는 시뮬 횟수입니다.',
  stages: [
    { key: 'stage:Winter@1P', name: '소심한 눈사람 1P', plays: 10, cleared: 9 },
    { key: 'stage:Winter@4P', name: '소심한 눈사람 4P', plays: 10, cleared: 9 },
  ],
  items: [],
  sim: { maps: [{ key: 'stage:Winter', baseHp: 10, base: null, paths: [] }], cells: [칸('stage:Winter@1P', 깸), 칸('stage:Winter@4P', { ...깸, video: { session: 'hold-0f3a', from: 250, to: 400 } })] },
};

describe.skipIf(연결 === undefined)('fun QA 실제 플레이 칸 영상', () => {
  let app: FastifyInstance;
  let 서비스 = 0;
  let 측정 = 0;
  const 옛환경 = { url: process.env.DEVICE_FARM_URL, token: process.env.DEVICE_FARM_TOKEN, runAs: process.env.DEVICE_FARM_RUN_AS };
  const 부름: { url: string; auth: string | null }[] = [];
  let 팜답 = (): Response => new Response(조각, { status: 200, headers: { 'content-type': 'video/mp4', 'content-length': String(조각.length) } });

  const q = async <T extends object>(sql: string, 값: unknown[] = []) => {
    const { pool } = await import('../db/index.js');
    return pool.query<T & Record<string, unknown>>(sql, 값);
  };
  const 보기 = (쿼리: string, range?: string) =>
    app.inject({ method: 'GET', url: `/api/authoring/requests/${측정}/funqa-video?service=${접두사}&${쿼리}`, headers: range === undefined ? {} : { range } });

  beforeAll(async () => {
    const g = await q<{ id: string }>(
      `INSERT INTO service (prefix, name, color, tests_repo, tests_dir, kind, game_platform) VALUES ($1, 'XFV fun QA 영상 검사용', '#3A5FCD', '', 'xfv', 'GAME', 'windows')
       ON CONFLICT (prefix) DO UPDATE SET is_active = true RETURNING id`,
      [접두사],
    );
    서비스 = Number(g.rows[0]!.id);
    await q('DELETE FROM authoring_request WHERE service_id = $1', [서비스]);
    const r = await q<{ id: string }>(
      `INSERT INTO authoring_request (service_id, kind, params, requested_by, requested_by_name, status, result, finished_at)
       VALUES ($1, 'AUTHOR', $2, 'xfv', '검사', 'DONE', $3, now()) RETURNING id`,
      [서비스, JSON.stringify({ funQa: true, maps: ['stage:Winter'], players: [1, 4] }), JSON.stringify({ funQa: 리포트 })],
    );
    측정 = Number(r.rows[0]!.id);
    app = Fastify();
    await app.register(funQaRoutes, { prefix: '/api' });
    await app.ready();
  });

  beforeEach(() => {
    process.env.DEVICE_FARM_URL = 팜;
    process.env.DEVICE_FARM_TOKEN = 'xfv-token';
    delete process.env.DEVICE_FARM_RUN_AS;
    부름.length = 0;
    팜답 = () => new Response(조각, { status: 200, headers: { 'content-type': 'video/mp4', 'content-length': String(조각.length) } });
    vi.stubGlobal('fetch', (async (url: string | URL, init?: RequestInit) => {
      부름.push({ url: String(url), auth: new Headers(init?.headers).get('authorization') });
      return 팜답();
    }) as typeof fetch);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    for (const [키, 값] of [['DEVICE_FARM_URL', 옛환경.url], ['DEVICE_FARM_TOKEN', 옛환경.token], ['DEVICE_FARM_RUN_AS', 옛환경.runAs]] as const) {
      if (값 === undefined) delete process.env[키];
      else process.env[키] = 값;
    }
  });

  afterAll(async () => {
    await app.close();
    await q('DELETE FROM authoring_request WHERE service_id = $1', [서비스]);
    await q('DELETE FROM service WHERE id = $1', [서비스]);
  });

  it('리포트 칸에 실린 녹화 번호로 VISION 의 그 조각을 받아 전체를 흘려보낸다. 화면은 녹화 번호를 주지 않는다', async () => {
    const res = await 보기('cell=stage:Winter@4P&part=2');
    expect(res.statusCode).toBe(200);
    expect(res.headers['accept-ranges']).toBe('bytes');
    expect(res.headers['content-type']).toBe('video/mp4');
    expect(new Uint8Array(res.rawPayload)).toEqual(조각);
    expect(부름).toEqual([{ url: `${팜}/api/sessions/hold-0f3a/artifacts/video-2.mp4`, auth: 'Bearer xfv-token' }]);
  });

  it('VISION 이 Range 를 안 받아 앞을 읽고 버린 뒤 206 으로 그 구간만 준다 — 칸 시작 초로 건너뛰어야 한다. VISION 이 길이를 안 주면 구간을 못 맞춰 전체를 200 으로 준다', async () => {
    const 뒤 = await 보기('cell=stage:Winter@4P&part=2', 'bytes=300-');
    expect(뒤.statusCode).toBe(206);
    expect(뒤.headers['content-range']).toBe('bytes 300-999/1000');
    expect(new Uint8Array(뒤.rawPayload)).toEqual(조각.subarray(300));
    const 가운데 = await 보기('cell=stage:Winter@4P&part=2', 'bytes=10-19');
    expect(가운데.headers['content-range']).toBe('bytes 10-19/1000');
    expect(new Uint8Array(가운데.rawPayload)).toEqual(조각.subarray(10, 20));
    const 밖 = await 보기('cell=stage:Winter@4P&part=2', 'bytes=1000-');
    expect(밖.statusCode).toBe(416);
    expect(밖.headers['content-range']).toBe('bytes */1000');
    팜답 = () => new Response(new Blob([조각]).stream(), { status: 200, headers: { 'content-type': 'video/mp4' } });
    const 길이없음 = await 보기('cell=stage:Winter@4P&part=2', 'bytes=300-');
    expect(길이없음.statusCode).toBe(200);
    expect(길이없음.headers['accept-ranges']).toBeUndefined();
    expect(new Uint8Array(길이없음.rawPayload)).toEqual(조각);
  });

  it('영상 위치가 없는 칸 · 없는 측정은 404, 조각 번호가 틀리면 400 이고 VISION 을 부르지 않는다', async () => {
    expect((await 보기('cell=stage:Winter@1P&part=1')).statusCode).toBe(404);
    expect((await 보기('cell=stage:Desert@4P&part=1')).statusCode).toBe(404);
    for (const part of ['0', '10000', 'a', '']) expect((await 보기(`cell=stage:Winter@4P&part=${part}`)).statusCode).toBe(400);
    expect((await app.inject({ method: 'GET', url: `/api/authoring/requests/${측정 + 100000}/funqa-video?service=${접두사}&cell=stage:Winter@4P&part=1` })).statusCode).toBe(404);
    expect(부름).toEqual([]);
  });

  it('보관 기간이 지나 VISION 에 없으면 404, PC 가 꺼져 있으면 503 이다', async () => {
    팜답 = () => new Response('{}', { status: 404 });
    expect((await 보기('cell=stage:Winter@4P&part=2')).statusCode).toBe(404);
    팜답 = () => new Response('{}', { status: 503 });
    expect((await 보기('cell=stage:Winter@4P&part=2')).statusCode).toBe(503);
  });
});
