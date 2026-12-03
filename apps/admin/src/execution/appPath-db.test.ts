// 대상 서버 줄의 앱 파일 경로를 설정이 지키고, 정식 실행이 android 항목에만 싣는지 본다 (러너 §5.2 · 인증 §7 · APP-F1-03 — DATABASE_URL 이 있을 때만)

import { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { 대상서버넣기, 대상서버칸식 } from '../settings/envs.js';
import { createRun } from './store.js';

const 연결 = process.env.DATABASE_URL;
const 번호들 = ['XAP-001', 'XAP-002'];
const 서비스번호 = "(SELECT id FROM service WHERE prefix = 'XAP')";

describe.skipIf(연결 === undefined)('대상 서버 앱 파일 경로', () => {
  let pool: Pool;
  let 서비스: number;

  async function 치운다(): Promise<void> {
    await pool.query(`DELETE FROM run_item WHERE run_id IN (SELECT run_id FROM test_run WHERE service_id = ${서비스번호})`);
    await pool.query(`DELETE FROM run_exec WHERE run_id IN (SELECT run_id FROM test_run WHERE service_id = ${서비스번호})`);
    await pool.query(`DELETE FROM test_run WHERE service_id = ${서비스번호}`);
    await pool.query('DELETE FROM test_case WHERE tc_id = ANY($1)', [번호들]);
    await pool.query(`DELETE FROM service_env WHERE service_id = ${서비스번호}`);
    // 세트 · 회차는 같이 지워진다
    await pool.query("DELETE FROM sched_set WHERE name = 'XAP 세트'");
    await pool.query("DELETE FROM service WHERE prefix = 'XAP'");
  }

  async function 저장(줄: Parameters<typeof 대상서버넣기>[2][number]): Promise<void> {
    const client = await pool.connect();
    try {
      await 대상서버넣기(client, 서비스, [줄]);
    } finally {
      client.release();
    }
  }

  const 읽기 = async (): Promise<unknown> =>
    (await pool.query(`SELECT ${대상서버칸식} AS j FROM service_env e WHERE e.service_id = $1`, [서비스])).rows[0]?.j.appPath;

  beforeAll(async () => {
    pool = new Pool({ connectionString: 연결 });
    await 치운다();
    서비스 = Number(
      (
        await pool.query(
          `INSERT INTO service (prefix, name, color, tests_repo, tests_dir)
           VALUES ('XAP', 'XAP 서비스', '#445566', 'https://xap.example.com', 'xap') RETURNING id`,
        )
      ).rows[0].id,
    );
    for (const [tcId, platforms] of [['XAP-001', '["android"]'], ['XAP-002', '["desktop"]']]) {
      await pool.query(
        `INSERT INTO test_case (tc_id, name, platforms, precondition, file_path, param_schema, expected_schema)
         VALUES ($1, $1, $2, '[]', 'xap/x.spec.ts', '{"type":"object","properties":{}}', '{"type":"object","properties":{}}')`,
        [tcId, platforms],
      );
    }
  });

  afterAll(async () => {
    await 치운다();
    await pool.end();
    const { pool: shared } = await import('../db/index.js');
    await shared.end();
  });

  it('저장은 앞뒤 공백을 떼고, 키를 안 보내면 지키고, 빈 글자면 지운다', async () => {
    await 저장({ env: 'qa', baseUrl: 'https://qa.example.com', appPath: ' /apk/qa.apk ' });
    const 처음 = await 읽기();
    await 저장({ env: 'qa', baseUrl: 'https://qa.example.com' });
    const 안보냄 = await 읽기();
    await 저장({ env: 'qa', baseUrl: 'https://qa.example.com', appPath: '' });
    expect([처음, 안보냄, await 읽기()]).toEqual(['/apk/qa.apk', '/apk/qa.apk', null]);
  });

  it('정식 실행은 android 항목에만 그 대상 서버의 앱 경로를 싣는다', async () => {
    await 저장({ env: 'qa', baseUrl: 'https://qa.example.com', appPath: '/apk/qa.apk' });
    const { items } = await createRun({
      origin: 'MANUAL',
      triggeredBy: 'tester',
      env: 'qa',
      items: [
        { tcId: 'XAP-001', platforms: ['android'], params: {}, expected: {} },
        { tcId: 'XAP-002', platforms: ['desktop'], params: {}, expected: {} },
      ],
    });
    expect(items.map((i) => [i.tcId, i.app])).toEqual([['XAP-001', '/apk/qa.apk'], ['XAP-002', undefined]]);
  });

  it('게임 애플리케이션이면 android 항목에만 엔진 GAME 과 그 줄의 어드민 키 · 조작 맵의 돌발 팝업을 싣고, 웹은 엔진 없이 어드민 키만 싣는다', async () => {
    await 저장({ env: 'qa', baseUrl: 'https://qa.example.com', appPath: '/apk/qa.apk' });
    const 만든다 = async () =>
      (
        await createRun({
          origin: 'MANUAL',
          triggeredBy: 'tester',
          env: 'qa',
          items: [
            { tcId: 'XAP-001', platforms: ['android'], params: {}, expected: {} },
            { tcId: 'XAP-002', platforms: ['desktop'], params: {}, expected: {} },
          ],
        })
      ).items.map((i) => [i.engine, i.adminKey]);
    const 키 = { header: 'X-Admin-Key', value: 'k-1234' };
    expect(await 만든다()).toEqual([[undefined, undefined], [undefined, undefined]]);
    try {
      // 웹 애플리케이션도 엔진 없이 그 줄의 어드민 키를 항목마다 싣는다 (2026-12-04)
      await pool.query("UPDATE service_env SET admin_key = $2 WHERE service_id = $1 AND env = 'qa'", [서비스, JSON.stringify(키)]);
      expect(await 만든다()).toEqual([[undefined, 키], [undefined, 키]]);
      await pool.query("UPDATE service_env SET admin_key = NULL WHERE service_id = $1", [서비스]);
      await pool.query("UPDATE service SET kind = 'GAME', game_platform = 'android' WHERE id = $1", [서비스]);
      expect(await 만든다()).toEqual([['GAME', undefined], [undefined, undefined]]);
      await pool.query("UPDATE service_env SET admin_key = $2 WHERE service_id = $1 AND env = 'qa'", [서비스, JSON.stringify(키)]);
      expect(await 만든다()).toEqual([['GAME', 키], [undefined, undefined]]);
      await pool.query(
        `INSERT INTO game_route (service_id, kind, from_key, action, status) VALUES ($1, 'POPUP', 'game:Main/Canvas/Invite', '/Canvas/Invite/Decline', 'OK')`,
        [서비스],
      );
      const 팝업 = (await createRun({
        origin: 'MANUAL', triggeredBy: 'tester', env: 'qa',
        items: [{ tcId: 'XAP-001', platforms: ['android'], params: {}, expected: {} }, { tcId: 'XAP-002', platforms: ['desktop'], params: {}, expected: {} }],
      })).items.map((i) => i.gamePopups);
      expect(팝업).toEqual([[{ window: '/Canvas/Invite', close: '/Canvas/Invite/Decline' }], undefined]);
    } finally {
      await pool.query('DELETE FROM game_route WHERE service_id = $1', [서비스]);
      await pool.query("UPDATE service SET kind = 'SCREEN', game_platform = NULL WHERE id = $1", [서비스]);
      await pool.query("UPDATE service_env SET admin_key = NULL WHERE service_id = $1", [서비스]);
    }
  });

  it('안정화 기준 세트 회차의 실행만 android 항목에 안정화 표시를 싣는다 — 러너가 통과 항목 logcat 을 받는다', async () => {
    await 저장({ env: 'qa', baseUrl: 'https://qa.example.com', appPath: '/apk/qa.apk' });
    const 회차 = Number(
      (
        await pool.query(
          `WITH s AS (INSERT INTO sched_set (project_id, name, at, tz, days, created_by)
                      SELECT project_id, 'XAP 세트', '03:00', 'UTC', '{0,1,2,3,4,5,6}', 'tester' FROM service WHERE id = $1 RETURNING id)
           INSERT INTO sched_occurrence (set_id, planned_on, planned_at, state) SELECT id, '2001-01-01', '2001-01-01T03:00Z', 'RUNNING' FROM s RETURNING id`,
          [서비스],
        )
      ).rows[0].id,
    );
    const 만든다 = async (origin: 'MANUAL' | 'SCHEDULED', base?: boolean) =>
      (
        await createRun({
          origin,
          triggeredBy: 'tester',
          env: 'qa',
          ...(base !== undefined && { sched: { occurrenceId: 회차, setName: 'XAP 세트', base } }),
          items: [
            { tcId: 'XAP-001', platforms: ['android'], params: {}, expected: {} },
            { tcId: 'XAP-002', platforms: ['desktop'], params: {}, expected: {} },
          ],
        })
      ).items.map((i) => i.stability);
    expect(await 만든다('SCHEDULED', true)).toEqual([true, undefined]);
    expect(await 만든다('SCHEDULED', false)).toEqual([undefined, undefined]);
    expect(await 만든다('MANUAL')).toEqual([undefined, undefined]);
    const 제목 = await pool.query<{ title: string; sched_occurrence_id: string }>(
      'SELECT title, sched_occurrence_id FROM test_run WHERE service_id = $1 AND sched_occurrence_id IS NOT NULL ORDER BY run_id LIMIT 1',
      [서비스],
    );
    expect(제목.rows[0]).toEqual({ title: '정기 · XAP 세트 · 기능 전체 2건', sched_occurrence_id: String(회차) });
  });

  it('앱 경로가 빈 줄이면 싣지 않는다 — 러너가 자기 환경값을 쓴다', async () => {
    await 저장({ env: 'qa', baseUrl: 'https://qa.example.com', appPath: null });
    const { items } = await createRun({
      origin: 'MANUAL',
      triggeredBy: 'tester',
      env: 'qa',
      items: [{ tcId: 'XAP-001', platforms: ['android'], params: {}, expected: {} }],
    });
    expect('app' in items[0]!).toBe(false);
  });
});
