// BTS 닫기 사유 → QA Hub 가 할 일 — 사유 이름 짝 · 기록만 · 화면이 맞음과 테스트 문제는 테스트 수정 대기열 · 한 번만 (도메인/BTS "판정은 BTS 에서" · "테스트 수정 묶음" 8)
// 사유찾기는 늘, 나머지는 DATABASE_URL 이 있을 때만 돈다

import { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { BTS이슈 } from './client.js';
import { 닫기처리, 사유찾기 } from './close.js';

const 해결짝 = { SCREEN_RIGHT: 'Works as designed', TEST_PROBLEM: 'Test issue', FLAKY: 'Flaky', ENV: 'Environment', DUPLICATE: '' };

describe('닫기 사유 이름 짝', () => {
  it('회사의 해결 상태 이름을 대소문자 · 앞뒤 빈칸 없이 단계로 찾는다 · 없거나 빈 짝이면 null', () => {
    expect(사유찾기(해결짝, ' flaky ')).toBe('FLAKY');
    expect(사유찾기(해결짝, 'Works as designed')).toBe('SCREEN_RIGHT');
    expect(사유찾기(해결짝, 'Done')).toBeNull();
    expect(사유찾기(해결짝, '')).toBeNull();
    expect(사유찾기(해결짝, null)).toBeNull();
  });
});

const 연결 = process.env.DATABASE_URL;

describe.skipIf(연결 === undefined)('Issue Bunker 닫기 사유 처리', () => {
  let pool: Pool;
  let 프로젝트 = 0;
  let 서비스 = 0;
  let 실행 = 0;
  const 자리 = { baseUrl: 'https://bts.example.com', 봇: 'qahub-xbc' };

  const 없음 = { 요청들: [], 기록만: [] };
  const 이슈 = (key: string, resolution: string | null): BTS이슈 => ({ key, state: 'closed', resolution, assigneeId: null, type: 'bug', summary: '', componentIds: [] });
  const 짝넣기 = (key: string, tcId: string) =>
    pool.query(`INSERT INTO bts_issue_case (project_id, issue_key, service_id, tc_id, env, first_run) VALUES ($1, $2, $3, $4, 'qa', $5)`, [프로젝트, key, 서비스, tcId, 실행]);
  const 짝 = async (key: string) =>
    (await pool.query<{ open: boolean; resolution: string | null }>('SELECT closed_at IS NULL AS open, resolution FROM bts_issue_case WHERE issue_key = $1 AND service_id = $2', [key, 서비스])).rows[0];
  const 요청수 = async () => Number((await pool.query<{ n: string }>('SELECT count(*) AS n FROM authoring_request WHERE service_id = $1', [서비스])).rows[0]!.n);

  beforeAll(async () => {
    pool = new Pool({ connectionString: 연결 });
    프로젝트 = Number((await pool.query<{ id: string }>(`INSERT INTO project (name) VALUES ('XBC 프로젝트') RETURNING id`)).rows[0]!.id);
    서비스 = Number(
      (await pool.query<{ id: string }>(`INSERT INTO service (prefix, name, color, tests_repo, tests_dir, project_id) VALUES ('XBC', 'XBC 마켓', '#112233', '', 'xbc', $1) RETURNING id`, [프로젝트]))
        .rows[0]!.id,
    );
    await pool.query(
      `INSERT INTO bts_link (project_id, base_url, bts_project, bot_username, webhook_secret, status_map, resolution_map, updated_by)
       VALUES ($1, $2, 'DM', $3, 's', '{}', $4, 'xbc')`,
      [프로젝트, 자리.baseUrl, 자리.봇, JSON.stringify(해결짝)],
    );
    실행 = Number(
      (
        await pool.query<{ run_id: string }>(
          `INSERT INTO test_run (title, triggered_by, status, env, service_id, service_name, tests_repo, base_url)
           VALUES ('XBC 실행', 'xbc', 'FINISHED', 'qa', $1, 'XBC', '', 'https://qa.xbc.test') RETURNING run_id`,
          [서비스],
        )
      ).rows[0]!.run_id,
    );
    for (const tcId of ['XBC-FN-001', 'XBC-FN-002', 'XBC-FN-003']) {
      await pool.query(
        `INSERT INTO run_item (run_id, tc_id, platform, tc_name, params, expected, status, duration_ms, finished_at, file_path, param_schema, expected_schema, timeout_ms)
         VALUES ($1, $2, 'desktop', '검사', '{}', '{}', 'FAIL', 100, now(), 'tests/xbc/a.spec.ts', '{}', '{}', 300000)`,
        [실행, tcId],
      );
    }
    await pool.query(
      `INSERT INTO prd_version (service_id, version, items, last_no, source, saved_by, saved_by_name) VALUES ($1, 1, $2, 1, 'PERSON', 'xbc', 'xbc')`,
      [서비스, JSON.stringify([{ reqId: 'XBC-REQ-001', feature: '로그인', text: '로그인하면 홈으로 간다', basis: [], status: 'CONFIRMED' }])],
    );
    await pool.query(`INSERT INTO req_case (service_id, req_id, tc_id, axis) VALUES ($1, 'XBC-REQ-001', 'XBC-FN-002', '정상')`, [서비스]);
  });

  afterAll(async () => {
    // bts_outbox · bts_issue_case 는 service 와, bts_link 는 project 와 같이 지워진다. 남은 애플리케이션이 없는 project 는 트리거가 지운다
    await pool.query('DELETE FROM authoring_request WHERE service_id = $1', [서비스]);
    await pool.query('DELETE FROM prd_version WHERE service_id = $1', [서비스]);
    await pool.query('DELETE FROM req_case WHERE service_id = $1', [서비스]);
    await pool.query('DELETE FROM run_item WHERE run_id IN (SELECT run_id FROM test_run WHERE service_id = $1)', [서비스]);
    await pool.query('DELETE FROM test_run WHERE service_id = $1', [서비스]);
    await pool.query('DELETE FROM service WHERE id = $1', [서비스]);
    await pool.end();
  });

  it('흔들림 · 환경 문제는 짝 줄을 닫고 기록만 한다 · 사유가 없거나 모르는 이름이거나 닫힘 상태가 아니면 그대로 둔다', async () => {
    await 짝넣기('DM-1', 'XBC-FN-001');
    const 앞 = await 요청수();
    expect(await 닫기처리({ projectId: 프로젝트, ...자리 }, 이슈('DM-1', null))).toEqual(없음);
    expect(await 닫기처리({ projectId: 프로젝트, ...자리 }, 이슈('DM-1', 'Done'))).toEqual(없음);
    await pool.query(`UPDATE bts_link SET status_map = '{"CLOSED": "closed"}' WHERE project_id = $1`, [프로젝트]);
    expect(await 닫기처리({ projectId: 프로젝트, ...자리 }, { ...이슈('DM-1', 'Flaky'), state: 'open' })).toEqual(없음);
    expect(await 짝('DM-1')).toEqual({ open: true, resolution: null });
    expect(await 닫기처리({ projectId: 프로젝트, ...자리 }, 이슈('DM-1', 'flaky'))).toEqual(없음);
    expect(await 짝('DM-1')).toEqual({ open: false, resolution: 'FLAKY' });
    expect(await 요청수()).toBe(앞);
  });

  const 줄들 = async () =>
    (await pool.query<{ issue_key: string; tc_id: string; state: string; request_id: string | null }>('SELECT issue_key, tc_id, state, request_id FROM bts_test_fix WHERE service_id = $1 ORDER BY id', [서비스])).rows;
  const 보낼것 = async (key: string) =>
    (await pool.query<{ kind: string; body: string }>(`SELECT kind, payload->>'body' AS body FROM bts_outbox WHERE project_id = $1 AND issue_key = $2 ORDER BY id`, [프로젝트, key])).rows;

  it('테스트 문제는 짝 줄을 닫고 대기열에 넣는다 — 작성은 세우지 않고 담당자도 안 바꾸고 대기열 댓글만, 같은 알림이 또 와도 한 번', async () => {
    await 짝넣기('DM-2', 'XBC-FN-001');
    const 앞 = await 요청수();
    expect(await 닫기처리({ projectId: 프로젝트, ...자리 }, 이슈('DM-2', 'Test issue'))).toEqual(없음);
    expect(await 짝('DM-2')).toEqual({ open: false, resolution: 'TEST_PROBLEM' });
    expect(await 요청수()).toBe(앞);
    expect(await 줄들()).toEqual([{ issue_key: 'DM-2', tc_id: 'XBC-FN-001', state: 'QUEUED', request_id: null }]);
    expect(await 보낼것('DM-2')).toEqual([{ kind: 'COMMENT', body: expect.stringMatching(/^대기열에 넣었어요/) }]);
    await 닫기처리({ projectId: 프로젝트, ...자리 }, 이슈('DM-2', 'Test issue'));
    expect(await 줄들()).toHaveLength(1);
    expect(await 보낼것('DM-2')).toHaveLength(1);
  });

  it('화면이 맞음도 대기열에 넣는다 — 같은 테스트를 다른 이슈가 이미 수정 중이면 줄을 두지 않고 그 이슈 키를 알린다 · 덮는 요구가 없어도 넣는다(묶음이 뺀다)', async () => {
    await 짝넣기('DM-4', 'XBC-FN-002');
    await 짝넣기('DM-5', 'XBC-FN-003');
    expect(await 닫기처리({ projectId: 프로젝트, ...자리 }, 이슈('DM-4', 'Works as designed'))).toEqual(없음);
    expect(await 닫기처리({ projectId: 프로젝트, ...자리 }, 이슈('DM-5', 'Works as designed'))).toEqual(없음);
    expect(await 짝('DM-4')).toEqual({ open: false, resolution: 'SCREEN_RIGHT' });
    expect((await 줄들()).map((x) => [x.issue_key, x.tc_id, x.state])).toEqual([
      ['DM-2', 'XBC-FN-001', 'QUEUED'],
      ['DM-4', 'XBC-FN-002', 'QUEUED'],
      ['DM-5', 'XBC-FN-003', 'QUEUED'],
    ]);
    await 짝넣기('DM-6', 'XBC-FN-002');
    await 닫기처리({ projectId: 프로젝트, ...자리 }, 이슈('DM-6', 'Works as designed'));
    expect(await 줄들()).toHaveLength(3);
    expect(await 보낼것('DM-6')).toEqual([{ kind: 'COMMENT', body: '이 테스트는 DM-4 에서 이미 수정 중이에요' }]);
    expect(await 요청수()).toBe(0);
  });
});
