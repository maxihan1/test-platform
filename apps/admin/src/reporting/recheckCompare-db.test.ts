// 재검증 실행(RECHECK)은 어느 실행의 이전 실행으로도 고르지 않는다 — 딸린 케이스 1~2건짜리라 다음 정기 실행의 새 Fail 이 회귀 실패로 안 세어진다 (도메인/리포팅 §7 insights previous · 2026-12-09)
import { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { 앞판정SQL } from './dashboardSql.js';
import { compareWithPrevious } from './insights.js';

const 연결 = process.env.DATABASE_URL;

describe.skipIf(연결 === undefined)('재검증 실행은 이전 실행 후보가 아니다', () => {
  let pool: Pool;
  let 전체: number;
  let 정기: number;

  async function 지운다(): Promise<void> {
    await pool.query("DELETE FROM run_item WHERE run_id IN (SELECT run_id FROM test_run WHERE service_id = (SELECT id FROM service WHERE prefix = 'XRH'))");
    await pool.query("DELETE FROM test_run WHERE service_id = (SELECT id FROM service WHERE prefix = 'XRH')");
    await pool.query("DELETE FROM service WHERE prefix = 'XRH'");
  }

  async function 실행(startedAt: string, buildStage: 'RECHECK' | null, 항목: Record<string, 'PASS' | 'FAIL'>): Promise<number> {
    const row = await pool.query<{ run_id: string }>(
      `INSERT INTO test_run (title, triggered_by, status, env, base_url, service_id, service_name, tests_repo, started_at, origin, build_no, build_stage)
       VALUES ('XRH 실행', 'tester', 'FINISHED', 'qa', 'https://qa.example.com', (SELECT id FROM service WHERE prefix = 'XRH'),
               'XRH 웹', 'https://github.com/example/xrh-tests', $1, $2, $3, $4)
       RETURNING run_id`,
      [startedAt, buildStage === null ? 'SCHEDULED' : 'BUILD', buildStage === null ? null : 'a1b2c3d', buildStage],
    );
    const runId = Number(row.rows[0]!.run_id);
    for (const [tcId, status] of Object.entries(항목)) {
      await pool.query(
        `INSERT INTO run_item (run_id, tc_id, platform, attempt, tc_name, file_path, timeout_ms,
                               precondition, params, expected, param_schema, expected_schema, status, duration_ms, finished_at)
         VALUES ($1, $2, 'desktop', 1, $2, 'xrh/x.spec.ts', 300000, '[]', '{}', '{}', '{}', '{}', $3, 100, now())`,
        [runId, tcId, status],
      );
    }
    return runId;
  }

  beforeAll(async () => {
    pool = new Pool({ connectionString: 연결 });
    await 지운다();
    await pool.query(
      `INSERT INTO service (prefix, name, color, tests_repo, tests_dir) VALUES ('XRH', 'XRH 웹', '#445566', 'https://github.com/example/xrh-tests', 'xrh')`,
    );
    전체 = await 실행('2026-12-08T18:00:00Z', null, { 'XRH-FN-001': 'PASS', 'XRH-FN-002': 'PASS', 'XRH-FN-003': 'PASS' });
    await 실행('2026-12-09T06:05:00Z', 'RECHECK', { 'XRH-FN-001': 'PASS' });
    정기 = await 실행('2026-12-09T18:00:00Z', null, { 'XRH-FN-001': 'PASS', 'XRH-FN-002': 'FAIL', 'XRH-FN-003': 'PASS' });
  });

  afterAll(async () => {
    await 지운다();
    await pool.end();
  });

  it('밤 정기 실행은 재검증 실행을 건너뛰고 앞 전체 실행과 비교해 새 Fail 을 회귀 실패로 낸다', async () => {
    const 비교 = await compareWithPrevious(정기);
    expect(비교.previous?.runId).toBe(전체);
    expect(비교.케이스들.filter((c) => c.판정 === '새로깨짐').map((c) => c.tcId)).toEqual(['XRH-FN-002']);
    expect(비교.빠진건수).toBe(0);
  });

  it('대시보드 회귀 실패의 앞 판정도 앞 전체 실행 것이다', async () => {
    const 줄 = await pool.query<{ tc_id: string }>(앞판정SQL, [[정기]]);
    expect(줄.rows.map((r) => r.tc_id).sort()).toEqual(['XRH-FN-001', 'XRH-FN-002', 'XRH-FN-003']);
  });
});
