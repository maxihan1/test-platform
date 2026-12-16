// 기기 성능 실행 — Appium 2대 × 2회 · 게임 케이스의 구간 · 회차 붙이기 · 사람의 중단 · 도중 중단의 러너 끊기 · 무소식 AGENT_LOST 를 실제 DB 와 가짜 팜 · 가짜 서버 러너로 본다

import { mkdir, writeFile, rm } from 'node:fs/promises';

import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { 보관개수, 빌드파일자리, 빌드폴더, 오래된빌드치우기 } from '../execution/buildFile.js';

import type { 차림 } from './dbFixture.js';
import { type 기기차림타입, 기기차림, 쉼, type 가짜, 환경로 } from './deviceFixture.js';
import { 설정 } from './deviceRun.js';

vi.mock('../execution/farmToken.js', async (원래) => ({ ...(await 원래<typeof import('../execution/farmToken.js')>()), 서버팜토큰: vi.fn(async () => 'pat_runas') }));

const 연결 = process.env.DATABASE_URL;

describe.skipIf(연결 === undefined)('기기 성능 실행', { timeout: 90_000 }, () => {
  let f: 기기차림타입;
  let 판: 차림;
  let 팜: 가짜;
  let 러너: 가짜;
  let 로컬: 가짜;
  const 측정 = (...a: Parameters<기기차림타입['측정']>) => f.측정(...a);
  const 만들기 = (...a: Parameters<기기차림타입['만들기']>) => f.만들기(...a);
  const 끝날때까지 = (runId: number) => f.끝날때까지(runId);
  const 결과 = (...a: Parameters<기기차림타입['결과']>) => f.결과(...a);
  const 홀드삭제수 = (serial: string) => f.홀드삭제수(serial);

  beforeAll(async () => {
    f = await 기기차림('XQDR', false);
    ({ 판, 팜, 러너, 로컬 } = f);
  }, 60_000);

  afterAll(async () => {
    await f.정리();
  }, 60_000);

  it('Appium 2대 × 2회 — 기기마다 케이스를 보내고 구간 · 회차를 줄에 붙인다', async () => {
    f.상태.러너지연 = 2100;
    try {
      const runId = await 만들기({ drive: 'APPIUM', durationSec: undefined, caseIds: ['XQDR-001'], repeat: 2, devices: [{ serial: 'FA1', where: 'FARM' }, { serial: 'FA2', where: 'FARM' }] }, 0);
      const 끝 = await 끝날때까지(runId);
      expect(끝).toMatchObject({ status: 'DONE', verdict: 'PASS' });
      const 보냄 = 러너.호출들.filter((h) => h.path === '/execute').map((h) => h.body);
      expect(보냄.filter((b) => b.udid === 'FA1')).toHaveLength(2);
      expect(보냄.filter((b) => b.udid === 'FA2')).toHaveLength(2);
      expect(보냄[0]).toMatchObject({ runId: 0, cases: [{ tcId: 'XQDR-001' }], platform: 'android', app: '/apps/demo.apk', baseUrl: 'http://shop.xqdr.test', filePath: 'x/x.spec.ts' });
      expect('engine' in 보냄[0]!).toBe(false);
      expect(보냄.map((b) => b.farmToken)).toEqual(['pat_runas', 'pat_runas', 'pat_runas', 'pat_runas']);
      expect(팜.호출들.filter((h) => h.method === 'POST' && h.path === '/api/devices/FA1/hold').at(-1)?.body).toMatchObject({ minutes: 120, exclusive: true, requestedBy: 'xqd', purpose: 'run' });
      const r = await 결과(runId);
      for (const serial of ['FA1', 'FA2']) {
        const 구간 = r.segments.filter((x) => x.serial === serial);
        for (const loop of [1, 2]) {
          expect(구간.filter((x) => x.loop === loop).map((x) => x.segment)).toEqual(expect.arrayContaining(['XQDR-001 · 로그인', 'XQDR-001 · 목록']));
        }
        expect(r.loops.filter((x) => x.serial === serial).map((x) => x.loop)).toEqual([1, 2]);
        expect(r.metrics.filter((x) => x.serial === serial && x.segment !== null).length).toBeGreaterThan(0);
      }
      expect(홀드삭제수('FA2')).toBeGreaterThan(0);
    } finally {
      f.상태.러너지연 = 0;
    }
  });

  it('Appium 케이스는 그 줄에 어드민 키가 있으면 엔진 없이 키만 싣는다 (2026-12-04)', async () => {
    await 판.pool.query(`UPDATE service_env SET admin_key = $2 WHERE service_id = $1 AND env = 'qa'`, [판.서비스, JSON.stringify({ header: 'X-Admin-Key', value: 'k-app-1234' })]);
    f.상태.러너지연 = 2100;
    try {
      const 전 = 러너.호출들.length;
      const runId = await 만들기({ drive: 'APPIUM', durationSec: undefined, caseIds: ['XQDR-001'], repeat: 1, devices: [{ serial: 'FA1', where: 'FARM' }] }, 0);
      expect(await 끝날때까지(runId)).toMatchObject({ status: 'DONE' });
      const 보낸것 = 러너.호출들.slice(전).filter((h) => h.path === '/execute');
      expect(보낸것.map((h) => [h.body.engine, h.body.adminKey, h.body.keepGame])).toEqual([[undefined, { header: 'X-Admin-Key', value: 'k-app-1234' }, undefined]]);
    } finally {
      f.상태.러너지연 = 0;
      await 판.pool.query(`UPDATE service_env SET admin_key = NULL WHERE service_id = $1 AND env = 'qa'`, [판.서비스]);
    }
  });

  it('게임 케이스는 조작 요청에 엔진 GAME · 어드민 키 · keepGame attach 를 싣고 단계 제목으로 구간을 붙인다. Android 는 첫 요청의 다시 켜짐도 남긴다', async () => {
    const 원래 = (await 판.pool.query<{ kind: string }>('SELECT kind FROM service WHERE id = $1', [판.서비스])).rows[0]!.kind;
    await 판.pool.query(`UPDATE service SET kind = 'GAME', game_platform = 'android' WHERE id = $1`, [판.서비스]);
    await 판.pool.query(`UPDATE service_env SET admin_key = $2 WHERE service_id = $1 AND env = 'qa'`, [판.서비스, JSON.stringify({ header: 'X-Admin-Key', value: 'k-1234' })]);
    f.상태.러너지연 = 2100;
    f.상태.답덧 = [{ gameLaunched: true }];
    try {
      const 전 = 러너.호출들.length;
      const runId = await 만들기({ drive: 'GAME', durationSec: undefined, caseIds: ['XQDR-001'], repeat: 1, devices: [{ serial: 'FA1', where: 'FARM' }] }, 0);
      expect(await 끝날때까지(runId)).toMatchObject({ status: 'DONE', config: { drive: 'GAME', caseIds: ['XQDR-001'] } });
      const 보낸것 = 러너.호출들.slice(전).filter((h) => h.path === '/execute');
      expect(보낸것.map((h) => [h.body.engine, h.body.adminKey, h.body.keepGame])).toEqual([['GAME', { header: 'X-Admin-Key', value: 'k-1234' }, 'attach']]);
      expect((await 결과(runId)).segments.map((x) => x.segment)).toEqual(expect.arrayContaining(['XQDR-001 · 로그인', 'XQDR-001 · 목록']));
      expect((await 판.pool.query<{ config: { devices: { relaunchedLoops?: number[] }[] } }>('SELECT config FROM perf_run WHERE id = $1', [runId])).rows[0]!.config.devices[0]?.relaunchedLoops).toEqual([1]);
    } finally {
      f.상태.러너지연 = 0;
      f.상태.답덧 = [];
      await 판.pool.query(`UPDATE service_env SET admin_key = NULL WHERE service_id = $1 AND env = 'qa'`, [판.서비스]);
      await 판.pool.query("UPDATE service SET kind = $2::text, game_platform = CASE WHEN $2::text = 'GAME' THEN 'android' END WHERE id = $1", [판.서비스, 원래]);
    }
  });

  it('사람이 중단하면 기록기를 닫고 폰을 놓는다 — 판정은 없다', async () => {
    const 놓기전 = 홀드삭제수('FA1');
    const res = await 측정({ devices: [{ serial: 'FA1', where: 'FARM' }, { serial: 'LC1', where: 'LOCAL' }] });
    expect(res.statusCode).toBe(201);
    const runId = res.json<{ runId: number }>().runId;
    for (let i = 0; i < 200; i++) {
      const n = (await 판.pool.query<{ n: string }>('SELECT count(DISTINCT serial) AS n FROM perf_device_metric WHERE run_id = $1', [runId])).rows[0]?.n;
      if (Number(n) === 2) break;
      await 쉼(100);
    }
    expect((await 판.사람(판.쓰기, 'POST', `/api/perf/runs/${runId}/stop`)).statusCode).toBe(202);
    const 끝 = await 끝날때까지(runId);
    expect(끝).toMatchObject({ status: 'STOPPED', verdict: null, stop_reason: 'USER', targets: null });
    expect(홀드삭제수('FA1')).toBe(놓기전 + 1);
    expect(로컬.호출들.some((h) => h.method === 'POST' && h.path === '/perf/device/lrec/stop')).toBe(true);
    expect((await 판.사람(판.쓰기, 'POST', `/api/perf/runs/${runId}/stop`)).statusCode).toBe(409);
  });

  it('Appium 도중 중단하면 보낸 케이스를 러너에서 끊고 더 보내지 않는다', async () => {
    f.상태.러너지연 = 1500;
    try {
      const 보낸수 = 러너.호출들.filter((h) => h.path === '/execute').length;
      const runId = await 만들기({ drive: 'APPIUM', durationSec: undefined, caseIds: ['XQDR-001'], repeat: 5 }, 0);
      void 끝날때까지(runId);
      for (let i = 0; i < 100 && 러너.호출들.filter((h) => h.path === '/execute').length === 보낸수; i++) await 쉼(50);
      expect((await 판.사람(판.쓰기, 'POST', `/api/perf/runs/${runId}/stop`)).statusCode).toBe(202);
      const 끝 = await 끝날때까지(runId);
      expect(끝).toMatchObject({ status: 'STOPPED', stop_reason: 'USER' });
      const 보냄 = 러너.호출들.filter((h) => h.path === '/execute').slice(보낸수);
      expect(보냄).toHaveLength(1);
      expect(러너.호출들.filter((h) => h.path === '/abort').map((h) => h.body.historyId)).toContain(보냄[0]?.body.historyId);
    } finally {
      f.상태.러너지연 = 0;
    }
  });

  it('할당 끝 10분 안에서 연장을 거절당해도 연장 경고는 디바이스마다 한 번만 남긴다', async () => {
    f.상태.연장거절 = true;
    try {
      const 전 = 팜.호출들.length;
      const runId = await 만들기({ devices: [{ serial: 'FA1', where: 'FARM' }] }, 1);
      expect(await 끝날때까지(runId)).toMatchObject({ status: 'DONE' });
      expect(팜.호출들.slice(전).filter((h) => h.path === '/api/devices/FA1/hold/extend').length).toBeGreaterThan(1);
      const 로그 = await 판.pool.query<{ message: string }>('SELECT message FROM perf_event WHERE run_id = $1', [runId]);
      expect(로그.rows.filter((x) => x.message.includes('할당 시간을 늘리지 못했습니다'))).toHaveLength(1);
    } finally {
      f.상태.연장거절 = false;
    }
  });

  it('연장이 한 번 되면 다음 거절에 경고를 다시 한 번 남긴다', async () => {
    f.상태.연장거절 = true;
    try {
      const runId = await 만들기({ devices: [{ serial: 'FA1', where: 'FARM' }] }, 3);
      const 끝 = 끝날때까지(runId);
      const 경고수 = async () => (await 판.pool.query<{ message: string }>('SELECT message FROM perf_event WHERE run_id = $1', [runId])).rows.filter((x) => x.message.includes('할당 시간을 늘리지 못했습니다')).length;
      const 연장수 = () => 팜.호출들.filter((h) => h.path === '/api/devices/FA1/hold/extend').length;
      for (let i = 0; i < 100 && (await 경고수()) === 0; i++) await 쉼(20);
      f.상태.연장거절 = false;
      const 전 = 연장수();
      for (let i = 0; i < 100 && 연장수() < 전 + 2; i++) await 쉼(20);
      f.상태.연장거절 = true;
      expect(await 끝).toMatchObject({ status: 'DONE' });
      expect(await 경고수()).toBe(2);
    } finally {
      f.상태.연장거절 = false;
    }
  });

  it('한 기기에서 무소식이 길면 AGENT_LOST 로 멈추고 폰을 놓는다', async () => {
    설정.무소식ms = 400;
    f.줄끔.add('FA2');
    try {
      const 놓기전 = 홀드삭제수('FA2');
      const runId = await 만들기({ devices: [{ serial: 'FA2', where: 'FARM' }] }, 60);
      const 끝 = await 끝날때까지(runId);
      expect(끝).toMatchObject({ status: 'STOPPED', verdict: null, stop_reason: 'AGENT_LOST' });
      expect(홀드삭제수('FA2')).toBe(놓기전 + 1);
      const 로그 = await 판.pool.query<{ message: string }>('SELECT message FROM perf_event WHERE run_id = $1', [runId]);
      expect(로그.rows.some((x) => x.message.includes('측정값이 오지 않아'))).toBe(true);
    } finally {
      설정.무소식ms = 2500;
      f.줄끔.delete('FA2');
    }
  });

  it('그 줄에 업로드한 빌드가 있으면 측정을 켜기 전에 설치하고 케이스도 그 빌드의 서명 주소로 보낸다 (app_path 가 없어도) · 연결이 열린 요청까지만 설치했다고 알린다', async () => {
    await 판.pool.query(`UPDATE service_env SET app_path = NULL WHERE service_id = $1 AND env = 'qa'`, [판.서비스]);
    const id = Number((await 판.pool.query<{ id: string }>(`INSERT INTO app_build (service_id, env, build_no, file_path, uploaded_by) VALUES ($1, 'qa', '72', 'x', 'xqd') RETURNING id`, [판.서비스])).rows[0]!.id);
    try {
      await mkdir(빌드폴더(), { recursive: true });
      await writeFile(빌드파일자리(id), 'APK-BYTES');
      await 판.pool.query('UPDATE app_build SET file_path = $2 WHERE id = $1', [id, 빌드파일자리(id)]);
      await 환경로({ PLATFORM_PUBLIC_URL: 'http://hub.xqdr.test', SESSION_SECRET: 'xqdr-secret' }, async () => {
        const 전팜 = 팜.호출들.length;
        const 전러너 = 러너.호출들.length;
        f.상태.답덧 = [{}, { device: { model: 'SM-A236', osVersion: '14', appVersion: null } }];
        const runId = await 만들기({ drive: 'APPIUM', durationSec: undefined, caseIds: ['XQDR-001'], repeat: 3, devices: [{ serial: 'FA1', where: 'FARM' }] }, 0);
        expect(await 끝날때까지(runId)).toMatchObject({ status: 'DONE' });
        const 부름 = 팜.호출들.slice(전팜).filter((h) => h.method === 'POST' && h.path.startsWith('/api/devices/FA1/'));
        expect(부름.map((h) => h.path)).toEqual(['/api/devices/FA1/hold', '/api/devices/FA1/install', '/api/devices/FA1/hold']);
        expect(부름[0]?.body).not.toHaveProperty('perf');
        expect(부름[1]?.body).toEqual({ bytes: 'APK-BYTES'.length });
        expect(부름[2]?.body).toMatchObject({ exclusive: true, ticket: 부름[0]?.body.ticket, perf: { package: 'com.demo.market' } });
        const 보냄 = 러너.호출들.slice(전러너).filter((h) => h.path === '/execute');
        expect(보냄).toHaveLength(3);
        expect(보냄[0]?.body.app).toMatch(new RegExp(`^http://hub\\.xqdr\\.test/api/builds/${id}/apk\\?exp=\\d+&sig=`));
        expect(보냄.map((h) => h.body.appInstalled)).toEqual([true, true, undefined]);
      });
    } finally {
      f.상태.답덧 = [];
      await rm(빌드파일자리(id), { force: true });
      await 판.pool.query('DELETE FROM app_build WHERE id = $1', [id]);
      await 판.pool.query(`UPDATE service_env SET app_path = '/apps/demo.apk' WHERE service_id = $1 AND env = 'qa'`, [판.서비스]);
    }
  });

  it('내 컴퓨터 러너 디바이스에는 업로드한 빌드를 설치하지 않고 그 사실을 실행 로그에 남긴다', async () => {
    const id = Number((await 판.pool.query<{ id: string }>(`INSERT INTO app_build (service_id, env, build_no, app_url, uploaded_by) VALUES ($1, 'qa', '73', 'https://repo.xqdr.test/73.apk', 'xqd') RETURNING id`, [판.서비스])).rows[0]!.id);
    try {
      const 전팜 = 팜.호출들.length;
      const runId = await 만들기({ devices: [{ serial: 'LC1', where: 'LOCAL' }] }, 1);
      expect(await 끝날때까지(runId)).toMatchObject({ status: 'DONE' });
      expect(팜.호출들.slice(전팜).filter((h) => h.path.endsWith('/install'))).toEqual([]);
      const 로그 = await 판.pool.query<{ message: string; level: string }>('SELECT message, level FROM perf_event WHERE run_id = $1', [runId]);
      expect(로그.rows).toContainEqual(expect.objectContaining({ level: 'WARN', message: '내 컴퓨터 러너 디바이스에는 업로드한 빌드 73 를 설치하지 않습니다. 그 디바이스에 이미 설치된 앱을 측정합니다' }));
    } finally {
      await 판.pool.query('DELETE FROM app_build WHERE id = $1', [id]);
    }
  });

  it('측정이 실행 중인 줄은 시작 전에 업로드한 빌드를 보관 수를 넘어도 남기고, 측정이 끝나면 보관 수만 남긴다', async () => {
    const runId = await 만들기({}, 1);
    await 끝날때까지(runId);
    await 판.pool.query(`UPDATE perf_run SET status = 'RUNNING', verdict = NULL, stop_reason = NULL, started_at = now() WHERE id = $1`, [runId]);
    const 수 = async () => (await 판.pool.query<{ n: number }>(`SELECT count(*)::int AS n FROM app_build WHERE service_id = $1 AND env = 'qa'`, [판.서비스])).rows[0]!.n;
    try {
      for (let i = 0; i < 보관개수 + 2; i++) {
        await 판.pool.query(`INSERT INTO app_build (service_id, env, build_no, file_path, uploaded_by, uploaded_at) VALUES ($1, 'qa', $2, 'x', 'xqd', now() - make_interval(mins => 60 - $3::int))`, [판.서비스, String(80 + i), i]);
      }
      await 오래된빌드치우기(판.서비스, 'qa');
      expect(await 수()).toBe(보관개수 + 2);
      await 판.pool.query(`UPDATE perf_run SET status = 'ERROR' WHERE id = $1`, [runId]);
      await 오래된빌드치우기(판.서비스, 'qa');
      expect(await 수()).toBe(보관개수);
    } finally {
      await 판.pool.query(`UPDATE perf_run SET status = 'ERROR' WHERE id = $1`, [runId]);
      await 판.pool.query('DELETE FROM app_build WHERE service_id = $1', [판.서비스]);
    }
  });
});
