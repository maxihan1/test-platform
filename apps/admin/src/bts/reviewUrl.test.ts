// 실패 카드 응답의 판정할 이슈 목록 주소(btsReviewUrl) — Issue Bunker 를 이었고 "QA 검토" 상태를 짝지은 프로젝트만 (도메인/리포팅 §7 · 도메인/BTS §8.15)
// DATABASE_URL 이 있을 때만 돈다

import { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { 실패카드 } from '../reporting/failures.js';

const 연결 = process.env.DATABASE_URL;

describe.skipIf(연결 === undefined)('판정할 이슈 목록 주소', () => {
  let pool: Pool;
  let 프로젝트 = 0;
  let 서비스 = 0;
  let 실행 = 0;

  beforeAll(async () => {
    pool = new Pool({ connectionString: 연결 });
    프로젝트 = Number((await pool.query<{ id: string }>(`INSERT INTO project (name) VALUES ('XBE 프로젝트') RETURNING id`)).rows[0]!.id);
    서비스 = Number(
      (await pool.query<{ id: string }>(`INSERT INTO service (prefix, name, color, tests_repo, tests_dir, project_id) VALUES ('XBE', 'XBE', '#112233', '', 'xbe', $1) RETURNING id`, [프로젝트]))
        .rows[0]!.id,
    );
    await pool.query(
      `INSERT INTO bts_link (project_id, base_url, bts_project, bot_username, webhook_secret, status_map, resolution_map, updated_by)
       VALUES ($1, 'https://bts.example.com/', 'PE', 'qahub-xbe', 's', '{"QA_REVIEW": "qa_review"}', '{}', 'xbe')`,
      [프로젝트],
    );
    실행 = Number(
      (
        await pool.query<{ run_id: string }>(
          `INSERT INTO test_run (title, triggered_by, status, env, service_id, service_name, tests_repo, base_url, finished_at)
           VALUES ('XBE 실행', 'xbe', 'FINISHED', 'qa', $1, 'XBE', '', 'https://qa.xbe.test', now()) RETURNING run_id`,
          [서비스],
        )
      ).rows[0]!.run_id,
    );
  });

  afterAll(async () => {
    // bts_link 는 project 와 같이 지워진다. 남은 애플리케이션이 없는 project 는 트리거가 지운다
    await pool.query('DELETE FROM test_run WHERE service_id = $1', [서비스]);
    await pool.query('DELETE FROM service WHERE id = $1', [서비스]);
    await pool.end();
  });

  it('Issue Bunker 를 이었고 "QA 검토" 상태를 짝지었을 때만 그 상태 · QA Hub 라벨로 필터한 이슈 목록 주소를 싣는다', async () => {
    expect((await 실패카드(실행, 1)).btsReviewUrl).toBe('https://bts.example.com/projects/PE/issues?status=qa_review&label=QA%20Hub');
    await pool.query(`UPDATE bts_link SET status_map = '{"QA_REVIEW": ""}' WHERE project_id = $1`, [프로젝트]);
    expect('btsReviewUrl' in (await 실패카드(실행, 1))).toBe(false);
    await pool.query(`UPDATE bts_link SET status_map = '{}' WHERE project_id = $1`, [프로젝트]);
    expect('btsReviewUrl' in (await 실패카드(실행, 1))).toBe(false);
    await pool.query('DELETE FROM bts_link WHERE project_id = $1', [프로젝트]);
    expect('btsReviewUrl' in (await 실패카드(실행, 1))).toBe(false);
  });
});
