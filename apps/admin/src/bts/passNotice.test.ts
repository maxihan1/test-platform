// 열린 Issue Bunker 이슈의 케이스가 Pass 하면 그 이슈에 한 번 알린다 (도메인/BTS "Pass 알림" · 결정 35)
// DATABASE_URL 이 있을 때만 돈다

import { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { Pass알림넣기 } from './passNotice.js';

const 연결 = process.env.DATABASE_URL;

describe.skipIf(연결 === undefined)('Pass 알림', () => {
  let pool: Pool;
  let 프로젝트 = 0;
  let 서비스 = 0;
  let 차례 = 0;
  const 앞주소 = process.env.PLATFORM_PUBLIC_URL;

  /** 케이스마다 항목 상태(화면 하나에 하나). 붙는실행을 주면 그 실행의 한 건 실행이다 */
  async function 실행(항목: Record<string, string[]>, 붙는실행: number | null = null): Promise<number> {
    차례++;
    const r = await pool.query<{ run_id: string }>(
      `INSERT INTO test_run (title, triggered_by, env, status, service_id, service_name, tests_repo, base_url, kind, build_no, started_at, finished_at, origin, rerun_of)
       VALUES ($1, 'xbz', 'qa', 'FINISHED', $2, 'XBZ 마켓', '', '', 'FN', 'abc1234-202612200900',
               now() - interval '1 day' + $3 * interval '1 minute', now() - interval '1 day' + $3 * interval '1 minute' + interval '30 seconds', $4, $5)
       RETURNING run_id`,
      [`XBZ 실행 ${String(차례)}`, 서비스, 차례, 붙는실행 === null ? 'MANUAL' : 'SINGLE', 붙는실행],
    );
    const runId = Number(r.rows[0]!.run_id);
    for (const [tcId, 상태들] of Object.entries(항목)) {
      for (const [i, status] of 상태들.entries()) {
        await pool.query(
          `INSERT INTO run_item (run_id, tc_id, platform, attempt, tc_name, file_path, timeout_ms, precondition, params, expected,
                                 param_schema, expected_schema, status, duration_ms, finished_at)
           VALUES ($1, $2, $3, 1, $2, 'xbz/a.spec.ts', 300000, '[]', '{}', '{}', '{}', '{}', $4, 100, now())`,
          [runId, tcId, ['desktop', 'mobile'][i], status],
        );
      }
    }
    return runId;
  }

  const 열린짝 = (tcId: string, key: string) =>
    pool.query(`INSERT INTO bts_issue_case (project_id, issue_key, service_id, tc_id, env) VALUES ($1, $2, $3, $4, 'qa')`, [프로젝트, key, 서비스, tcId]);

  const 알림들 = async () =>
    (
      await pool.query<{ issue_key: string; run_id: string | null; env: string; payload: { body: string; passRun: number } }>(
        `SELECT issue_key, run_id, env, payload FROM bts_outbox WHERE service_id = $1 AND payload ? 'passRun' ORDER BY id`,
        [서비스],
      )
    ).rows;

  const 본문 = (runId: number, 케이스: string, 고리: number = runId) =>
    [
      `Test Commander 실행 #${String(runId)} 에서 이 이슈의 케이스가 Pass 했습니다`,
      `대상 서버 qa · 빌드 abc1234-202612200900 · 케이스 ${케이스}`,
      `https://qa.example.com/#/runs/${String(고리)}`,
      '더 확인할 것이 없으면 이 이슈를 닫아도 됩니다',
    ].join('\n');

  beforeAll(async () => {
    process.env.PLATFORM_PUBLIC_URL = 'https://qa.example.com/';
    pool = new Pool({ connectionString: 연결 });
    프로젝트 = Number((await pool.query<{ id: string }>(`INSERT INTO project (name) VALUES ('XBZ 프로젝트') RETURNING id`)).rows[0]!.id);
    서비스 = Number(
      (
        await pool.query<{ id: string }>(
          `INSERT INTO service (prefix, name, color, tests_repo, tests_dir, project_id) VALUES ('XBZ', 'XBZ 마켓', '#112233', '', 'xbz', $1) RETURNING id`,
          [프로젝트],
        )
      ).rows[0]!.id,
    );
    await pool.query(
      `INSERT INTO bts_link (project_id, base_url, bts_project, bot_username, webhook_secret, status_map, resolution_map, updated_by)
       VALUES ($1, 'https://bts.example.com', 'PZ', 'qahub-xbz', 's', '{}', '{}', 'xbz')`,
      [프로젝트],
    );
  });

  afterAll(async () => {
    if (앞주소 === undefined) delete process.env.PLATFORM_PUBLIC_URL;
    else process.env.PLATFORM_PUBLIC_URL = 앞주소;
    // bts_outbox · bts_issue_case · bts_test_fix 는 service 와, bts_link · bts_deploy · bts_claim 은 project 와 같이 지워진다. 남은 애플리케이션이 없는 project 는 트리거가 지운다
    await pool.query('DELETE FROM run_item WHERE run_id IN (SELECT run_id FROM test_run WHERE service_id = $1)', [서비스]);
    await pool.query('DELETE FROM test_run WHERE service_id = $1', [서비스]);
    await pool.query('DELETE FROM service WHERE id = $1', [서비스]);
    await pool.end();
  });

  it('열린 이슈의 케이스가 모든 항목에서 Pass 하면 이슈마다 한 번 알리고, 그 뒤 또 Fail 댓글이 들어가면 다음 Pass 에 다시 알린다 · 그만둔 줄은 없던 것으로 본다', async () => {
    const 또실패 = async (state: string) =>
      pool.query(
        `INSERT INTO bts_outbox (project_id, kind, issue_key, service_id, run_id, tc_id, env, payload, state) VALUES ($1, 'COMMENT', 'PZ-1', $2, $3, 'XBZ-001', 'qa', '{"body": "또 실패"}', $4)`,
        [프로젝트, 서비스, await 실행({ 'XBZ-001': ['FAIL'] }), state],
      );
    await 열린짝('XBZ-001', 'PZ-1');
    const 첫 = await 실행({ 'XBZ-001': ['PASS', 'PASS'] });
    expect(await Pass알림넣기(첫)).toBe(1);
    expect(await 알림들()).toEqual([{ issue_key: 'PZ-1', run_id: null, env: 'qa', payload: { body: 본문(첫, 'XBZ-001'), passRun: 첫 } }]);
    expect(await Pass알림넣기(await 실행({ 'XBZ-001': ['PASS'] }))).toBe(0);

    await 또실패('SENT');
    expect(await Pass알림넣기(await 실행({ 'XBZ-001': ['PASS'] }))).toBe(1);
    await pool.query(`UPDATE bts_outbox SET state = 'GAVE_UP' WHERE service_id = $1 AND payload ? 'passRun'`, [서비스]);
    expect(await Pass알림넣기(await 실행({ 'XBZ-001': ['PASS'] }))).toBe(1);
    await 또실패('GAVE_UP');
    expect(await Pass알림넣기(await 실행({ 'XBZ-001': ['PASS'] }))).toBe(0);
  });

  it('그 이슈의 열린 짝 케이스가 하나라도 이번 실행에 없거나, 항목 하나라도 Pass 가 아니면 알리지 않는다', async () => {
    await 열린짝('XBZ-002', 'PZ-2');
    await 열린짝('XBZ-003', 'PZ-2');
    await 열린짝('XBZ-004', 'PZ-4');
    expect(await Pass알림넣기(await 실행({ 'XBZ-002': ['PASS'], 'XBZ-004': ['PASS', 'FAIL'] }))).toBe(0);
    expect(await Pass알림넣기(await 실행({ 'XBZ-002': ['PASS'], 'XBZ-003': ['FAIL'] }))).toBe(0);
    const 다 = await 실행({ 'XBZ-002': ['PASS'], 'XBZ-003': ['PASS'] });
    expect(await Pass알림넣기(다)).toBe(1);
    expect((await 알림들()).at(-1)!.payload.body).toBe(본문(다, 'XBZ-002 · XBZ-003'));
  });

  it('수정 AI 가 맡은 이슈 · 테스트 수정 중인 이슈 · 테스트 수정 바퀴의 다시 실행에는 알리지 않는다', async () => {
    await 열린짝('XBZ-005', 'PZ-5');
    await 열린짝('XBZ-006', 'PZ-6');
    await 열린짝('XBZ-007', 'PZ-7');
    const 배포 = (
      await pool.query<{ id: string }>(`INSERT INTO bts_deploy (project_id, build_no, service_ids) VALUES ($1, 'abc1234-202612200900', $2) RETURNING id`, [
        프로젝트,
        [서비스],
      ])
    ).rows[0]!.id;
    await pool.query(`INSERT INTO bts_claim (project_id, issue_key, deploy_id, issue_type) VALUES ($1, 'PZ-5', $2, 'BUG')`, [프로젝트, 배포]);
    await pool.query(`INSERT INTO bts_test_fix (project_id, issue_key, service_id, tc_id, env, state) VALUES ($1, 'PZ-6', $2, 'XBZ-006', 'qa', 'FIXING')`, [프로젝트, 서비스]);
    expect(await Pass알림넣기(await 실행({ 'XBZ-005': ['PASS'], 'XBZ-006': ['PASS'] }))).toBe(0);

    const 다시 = await 실행({ 'XBZ-007': ['PASS'] });
    await pool.query(`INSERT INTO bts_test_fix (project_id, issue_key, service_id, tc_id, env, rerun_id, state) VALUES ($1, 'PZ-70', $2, 'XBZ-070', 'qa', $3, 'PASSED')`, [
      프로젝트,
      서비스,
      다시,
    ]);
    expect(await Pass알림넣기(다시)).toBe(0);

    await pool.query(`UPDATE bts_claim SET released_at = now() WHERE project_id = $1 AND issue_key = 'PZ-5'`, [프로젝트]);
    expect(await Pass알림넣기(await 실행({ 'XBZ-005': ['PASS'], 'XBZ-006': ['PASS'], 'XBZ-007': ['PASS'] }))).toBe(2);
    expect((await 알림들()).slice(-2).map((x) => x.issue_key).sort()).toEqual(['PZ-5', 'PZ-7']);
  });

  it('한 건 실행은 붙는 실행 카드의 지금 결과로 보고, 실행 결과 고리는 그 카드가 서는 실행 페이지로 간다', async () => {
    await 열린짝('XBZ-009', 'PZ-9');
    await 열린짝('XBZ-010', 'PZ-9');
    const 부모 = await 실행({ 'XBZ-009': ['FAIL'], 'XBZ-010': ['PASS'] });
    expect(await Pass알림넣기(부모)).toBe(0);
    const 한건 = await 실행({ 'XBZ-009': ['PASS'] }, 부모);
    expect(await Pass알림넣기(한건)).toBe(1);
    expect((await 알림들()).at(-1)!.payload).toEqual({ body: 본문(한건, 'XBZ-009 · XBZ-010', 부모), passRun: 한건 });
  });

  it('자동 수정으로 Pass 한 한 건 실행은 카드처럼 지금 결과로 보지 않는다', async () => {
    await 열린짝('XBZ-011', 'PZ-11');
    await 열린짝('XBZ-012', 'PZ-11');
    const 부모 = await 실행({ 'XBZ-011': ['FAIL'], 'XBZ-012': ['FAIL'] });
    const 자동 = await 실행({ 'XBZ-012': ['PASS'] }, 부모);
    await pool.query(`INSERT INTO bts_test_fix (project_id, issue_key, service_id, tc_id, env, rerun_id, state) VALUES ($1, 'PZ-11', $2, 'XBZ-012', 'qa', $3, 'PASSED')`, [
      프로젝트,
      서비스,
      자동,
    ]);
    expect(await Pass알림넣기(await 실행({ 'XBZ-011': ['PASS'] }, 부모))).toBe(0);
  });
});
