// 테스트 수정 묶음의 먼저 반영 — PR 이 열리면 기대 결과 변경 때문에 뗀 줄을 대기열에 다시 넣고, 다음 정각에 그 줄만 personMerge 로 묶는다 (도메인/BTS §3.12 "테스트 수정 묶음" 2 · 6 "먼저 반영")
// DATABASE_URL 이 있을 때만 돈다

import { Pool } from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import type { 부르기함수 } from './client.js';
import { 테스트수정PR열림 } from './testFix.js';
import { 시도기억비우기, 정각묶기 } from './testFixBatch.js';
import { 먼저반영글, 제외복원 } from './testFixDrop.js';

const 연결 = process.env.DATABASE_URL;

describe.skipIf(연결 === undefined)('테스트 수정 묶음의 먼저 반영', () => {
  let pool: Pool;
  let 프로젝트 = 0;
  let 서비스 = 0;
  let 실행 = 0;
  const 케이스들 = ['XQU-FN-001', 'XQU-FN-002', 'XQU-FN-003', 'XQU-FN-004', 'XQU-FN-005', 'XQU-FN-006', 'XQU-FN-007'];
  const 한시간뒤 = (n = 1) => new Date(Date.now() + n * 3_600_000);
  const 주소 = 'https://github.com/o/r/pull/931';

  const 답: 부르기함수 = async (_자리, _method, 경로) => {
    if (경로.endsWith('/whoami')) return { status: 200, json: { userId: 'bot-1' } };
    if (경로 === '/api/v1/resolutions') return { status: 200, json: { data: [] } };
    if (경로.endsWith('/comments')) return { status: 200, json: { data: [] } };
    return { status: 200, json: { data: { key: decodeURIComponent(경로.split('/')[4] ?? ''), currentStateKey: 'fix', resolution: null, summary: '실패', description: '본문' } } };
  };
  const 대기 = (issueKey: string, tcId: string) =>
    pool.query(`INSERT INTO bts_test_fix (project_id, issue_key, service_id, tc_id, env, failed_run, moved_by_id, state) VALUES ($1, $2, $3, $4, 'qa', $5, 'u-qa', 'QUEUED')`, [
      프로젝트,
      issueKey,
      서비스,
      tcId,
      실행,
    ]);
  const 줄들 = async () =>
    (
      await pool.query<{ tc_id: string; state: string; request_id: string | null; pr_url: string | null; held: string[]; reason: string | null }>(
        'SELECT tc_id, state, request_id, pr_url, held, reason FROM bts_test_fix WHERE service_id = $1 ORDER BY id',
        [서비스],
      )
    ).rows;
  const 보낼것 = async (key: string) =>
    (await pool.query<{ kind: string; payload: Record<string, unknown> }>('SELECT kind, payload FROM bts_outbox WHERE project_id = $1 AND issue_key = $2 ORDER BY id', [프로젝트, key])).rows;
  const 요청 = async (id: number) =>
    (await pool.query<{ params: Record<string, unknown>; requested_by_name: string }>('SELECT params, requested_by_name FROM authoring_request WHERE id = $1', [id])).rows[0]!;

  // DM-1 은 PR 에 든 케이스와 뗀 케이스가 섞였고 DM-2 는 뗀 케이스만 둘이다. 003 은 고친 곳 줄 없이 본 것만, 004 는 둘 다 없다
  // DM-3 은 시간 안에 수정하지 못한 케이스와 뗀 케이스가 섞여 반영 뒤 사람에게 돌아간다
  const 결과 = {
    testFix: {
      summary: '버튼을 새 이름으로 찾게 변경',
      reruns: 1,
      autoMerge: true,
      held: [],
      prdChanged: [],
      files: [
        { path: 'tests/xqu/a.spec.ts', tcIds: ['XQU-FN-001'], outcome: 'IN_PR' },
        { path: 'tests/xqu/b.spec.ts', tcIds: ['XQU-FN-002'], outcome: 'DROPPED', why: 'PRD_WAIT' },
        { path: 'tests/xqu/c.spec.ts', tcIds: ['XQU-FN-003', 'XQU-FN-004'], outcome: 'DROPPED', why: 'PRD_WAIT' },
        { path: 'tests/xqu/d.spec.ts', tcIds: ['XQU-FN-005'], outcome: 'DROPPED', why: 'BUDGET' },
        { path: 'tests/xqu/e.spec.ts', tcIds: ['XQU-FN-006'], outcome: 'DROPPED', why: 'PRD_WAIT' },
      ],
      cases: [
        { tcId: 'XQU-FN-001', outcome: 'FIXED', fix: '버튼을 새 이름으로 찾게 변경' },
        { tcId: 'XQU-FN-002', outcome: 'NOT_FOUND', note: '기대 결과를 4로 맞췄다', fix: '합계 기대 결과를 4로 변경' },
        { tcId: 'XQU-FN-003', outcome: 'NOT_FOUND', note: '화면 글자를 새 이름으로 맞췄다' },
        { tcId: 'XQU-FN-004', outcome: 'NOT_FOUND' },
        { tcId: 'XQU-FN-005', outcome: 'NOT_FOUND', note: '대기 시간을 늘려 봤다' },
        { tcId: 'XQU-FN-006', outcome: 'NOT_FOUND', fix: '버튼 이름 기대 결과를 새 이름으로 변경' },
      ],
    },
  };
  const 나눈PR열기 = async (): Promise<number> => {
    await 대기('DM-1', 'XQU-FN-001');
    await 대기('DM-1', 'XQU-FN-002');
    await 대기('DM-2', 'XQU-FN-003');
    await 대기('DM-2', 'XQU-FN-004');
    await 대기('DM-3', 'XQU-FN-005');
    await 대기('DM-3', 'XQU-FN-006');
    const [id] = await 정각묶기(답, 한시간뒤());
    await pool.query(`UPDATE authoring_request SET status = 'DONE', pr_url = $2, result = $3 WHERE id = $1`, [id, 주소, 결과]);
    await 테스트수정PR열림({ serviceId: 서비스, params: (await 요청(id!)).params }, id!, 주소, 결과);
    return id!;
  };

  beforeAll(async () => {
    delete process.env.PLATFORM_PUBLIC_URL;
    pool = new Pool({ connectionString: 연결 });
    프로젝트 = Number((await pool.query<{ id: string }>(`INSERT INTO project (name) VALUES ('XQU 프로젝트') RETURNING id`)).rows[0]!.id);
    서비스 = Number(
      (await pool.query<{ id: string }>(`INSERT INTO service (prefix, name, color, tests_repo, tests_dir, project_id) VALUES ('XQU', 'XQU 마켓', '#112233', '', 'xqu', $1) RETURNING id`, [프로젝트]))
        .rows[0]!.id,
    );
    await pool.query(
      `INSERT INTO bts_link (project_id, base_url, bts_project, bot_username, webhook_secret, status_map, resolution_map, updated_by)
       VALUES ($1, 'https://bts.example.com', 'DM', 'qahub-xqu', 's', '{"TEST_FIX": "fix", "CLOSED": "closed", "QA_REVIEW": "qa_review"}', '{}', 'xqu')`,
      [프로젝트],
    );
    실행 = Number(
      (
        await pool.query<{ run_id: string }>(
          `INSERT INTO test_run (title, triggered_by, status, env, service_id, service_name, tests_repo, base_url)
           VALUES ('XQU 실행', 'xqu', 'FINISHED', 'qa', $1, 'XQU', '', 'https://qa.xqu.test') RETURNING run_id`,
          [서비스],
        )
      ).rows[0]!.run_id,
    );
    for (const tcId of 케이스들) {
      await pool.query(
        `INSERT INTO run_item (run_id, tc_id, platform, tc_name, params, expected, status, duration_ms, finished_at, file_path, param_schema, expected_schema, timeout_ms)
         VALUES ($1, $2, 'desktop', '검사', '{}', '{}', 'FAIL', 100, now(), 'tests/xqu/a.spec.ts', '{}', '{}', 300000)`,
        [실행, tcId],
      );
    }
  });

  beforeEach(async () => {
    시도기억비우기();
    await pool.query('DELETE FROM bts_test_fix WHERE service_id = $1', [서비스]);
    await pool.query('DELETE FROM bts_outbox WHERE project_id = $1', [프로젝트]);
    await pool.query('DELETE FROM authoring_request WHERE service_id = $1', [서비스]);
  });

  afterAll(async () => {
    // bts_test_fix · bts_outbox 는 service 와, bts_link 는 project 와 같이 지워진다. 남은 애플리케이션이 없는 project 는 트리거가 지운다
    await pool.query('DELETE FROM authoring_request WHERE service_id = $1', [서비스]);
    await pool.query('DELETE FROM run_item WHERE run_id IN (SELECT run_id FROM test_run WHERE service_id = $1)', [서비스]);
    await pool.query('DELETE FROM test_run WHERE service_id = $1', [서비스]);
    await pool.query('DELETE FROM service WHERE id = $1', [서비스]);
    await pool.end();
  });

  it('PR 이 열리면 뗀 케이스의 줄은 대기열에 다시 넣고 수정 내용을 남긴다. 안내 댓글은 이슈마다 PR 댓글 뒤에 한 번이다', async () => {
    const id = await 나눈PR열기();
    expect((await 줄들()).map((x) => [x.tc_id, x.state, x.request_id, x.pr_url, x.held, x.reason])).toEqual([
      ['XQU-FN-001', 'WAIT_MERGE', String(id), 주소, [], null],
      ['XQU-FN-002', 'QUEUED', null, null, ['EXPECTED_CHANGED'], '합계 기대 결과를 4로 변경'],
      ['XQU-FN-003', 'QUEUED', null, null, ['EXPECTED_CHANGED'], '화면 글자를 새 이름으로 맞췄다'],
      ['XQU-FN-004', 'QUEUED', null, null, ['EXPECTED_CHANGED'], null],
      ['XQU-FN-005', 'FAILED', String(id), null, [], '시간 안에 수정하지 못했어요 — 대기 시간을 늘려 봤다'],
      ['XQU-FN-006', 'FAILED', String(id), null, [], '기대 결과가 변경됐어요 — 버튼 이름 기대 결과를 새 이름으로 변경'],
    ]);
    const 앞 = [await 보낼것('DM-1'), await 보낼것('DM-2'), await 보낼것('DM-3')];
    expect(앞[0]).toEqual([
      { kind: 'COMMENT', payload: { body: `테스트 수정 PR 을 열었어요 — 버튼을 새 이름으로 찾게 변경\n${주소}` } },
      { kind: 'COMMENT', payload: { body: 먼저반영글 } },
    ]);
    expect(앞[1]).toEqual([{ kind: 'COMMENT', payload: { body: 먼저반영글 } }]);
    expect(앞[2]).toEqual([]);

    // 같은 PR 로 또 끝나도 다시 넣은 줄과 댓글은 그대로다
    await 테스트수정PR열림({ serviceId: 서비스, params: (await 요청(id)).params }, id, 주소, 결과);
    expect([await 보낼것('DM-1'), await 보낼것('DM-2'), await 보낼것('DM-3')]).toEqual(앞);
  });

  it('같은 이슈에 PR 없이 끝난 케이스가 있으면 뗀 케이스도 다시 넣지 않고, 반영 뒤 복원 댓글에 수정 내용을 같이 싣는다. 다시 넣은 다른 이슈의 줄은 그대로다', async () => {
    const id = await 나눈PR열기();
    await 제외복원(id, 답);
    expect(await 보낼것('DM-3')).toEqual([
      { kind: 'TRANSITION', payload: { toStatusKey: 'qa_review' } },
      { kind: 'ASSIGN', payload: { assigneeId: 'u-qa' } },
      { kind: 'COMMENT', payload: { body: '사람 확인이 필요해요 — 시간 안에 수정하지 못했어요 — 대기 시간을 늘려 봤다' } },
      { kind: 'COMMENT', payload: { body: '사람 확인이 필요해요 — 기대 결과가 변경됐어요 — 버튼 이름 기대 결과를 새 이름으로 변경' } },
    ]);
    expect((await 줄들()).map((x) => x.state)).toEqual(['WAIT_MERGE', 'QUEUED', 'QUEUED', 'QUEUED', 'FAILED', 'FAILED']);
  });

  it('PR 에서 제외한 케이스의 해 본 것은 그 실패 실행의 비밀값을 가린 뒤 남긴다', async () => {
    const 비밀칸 = (값: object, 틀: object) => pool.query(`UPDATE run_item SET params = $3, param_schema = $4 WHERE run_id = $1 AND tc_id = $2`, [실행, 'XQU-FN-005', 값, 틀]);
    await 비밀칸({ password: 'pw-xqu-005' }, { properties: { password: { type: 'string', secret: true } } });
    try {
      await 대기('DM-1', 'XQU-FN-001');
      await 대기('DM-3', 'XQU-FN-005');
      const [id] = await 정각묶기(답, 한시간뒤());
      const 비밀결과 = {
        testFix: {
          ...결과.testFix,
          files: [결과.testFix.files[0]!, 결과.testFix.files[3]!],
          cases: [결과.testFix.cases[0]!, { tcId: 'XQU-FN-005', outcome: 'NOT_FOUND', note: 'pw-xqu-005 로 다시 로그인해 봤다' }],
        },
      };
      await pool.query(`UPDATE authoring_request SET status = 'DONE', pr_url = $2, result = $3 WHERE id = $1`, [id, 주소, 비밀결과]);
      await 테스트수정PR열림({ serviceId: 서비스, params: (await 요청(id!)).params }, id!, 주소, 비밀결과);
      expect((await 줄들()).map((x) => [x.tc_id, x.state, x.reason])).toEqual([
        ['XQU-FN-001', 'WAIT_MERGE', null],
        ['XQU-FN-005', 'FAILED', '시간 안에 수정하지 못했어요 — ******** 로 다시 로그인해 봤다'],
      ]);
    } finally {
      await 비밀칸({}, {});
    }
  });

  it('앞 묶음이 종료된 다음 정각에는 다시 넣은 줄만 묶고 personMerge 와 앞 수정 내용을 싣는다. 수정 내용이 없는 다시 넣은 줄은 앞서 Fail 로 종료된 줄의 이유도 싣지 않는다. 새 대기 줄은 그 묶음이 종료된 뒤에 묶는다', async () => {
    const 첫 = await 나눈PR열기();
    await pool.query(
      `INSERT INTO bts_test_fix (project_id, issue_key, service_id, tc_id, env, failed_run, moved_by_id, state, reason, updated_at)
       VALUES ($1, 'DM-0', $2, 'XQU-FN-004', 'qa', $3, 'u-qa', 'FAILED', '시간 안에 수정하지 못했어요 — 앞 바퀴에서 해 본 것', now() - interval '1 day')`,
      [프로젝트, 서비스, 실행],
    );
    await 대기('DM-4', 'XQU-FN-007');
    await pool.query(`UPDATE authoring_request SET discarded_at = date_trunc('hour', now()) + interval '1 hour 20 minutes' WHERE id = $1`, [첫]);
    const [둘째] = await 정각묶기(답, 한시간뒤(2));
    const 행 = await 요청(둘째!);
    expect(행.requested_by_name).toBe('Issue Bunker DM-1 외 1건');
    expect(행.params).toMatchObject({
      testFix: {
        personMerge: true,
        issues: [{ issueKey: 'DM-1' }, { issueKey: 'DM-2' }],
        cases: [
          { tcId: 'XQU-FN-002', prior: '합계 기대 결과를 4로 변경' },
          { tcId: 'XQU-FN-003', prior: '화면 글자를 새 이름으로 맞췄다' },
          { tcId: 'XQU-FN-004' },
        ],
      },
    });
    expect('prior' in (행.params.testFix as { cases: object[] }).cases[2]!).toBe(false);
    const 묶은 = (await 줄들()).filter((x) => x.request_id === String(둘째));
    expect(묶은.map((x) => [x.tc_id, x.state, x.held, x.reason])).toEqual([
      ['XQU-FN-002', 'FIXING', [], null],
      ['XQU-FN-003', 'FIXING', [], null],
      ['XQU-FN-004', 'FIXING', [], null],
    ]);
    expect((await 줄들()).at(-1)).toMatchObject({ tc_id: 'XQU-FN-007', state: 'QUEUED' });

    await pool.query(`UPDATE authoring_request SET discarded_at = date_trunc('hour', now()) + interval '2 hours 20 minutes' WHERE id = $1`, [둘째]);
    const [셋째] = await 정각묶기(답, 한시간뒤(3));
    expect((await 요청(셋째!)).params.testFix).toMatchObject({ issues: [{ issueKey: 'DM-4' }], cases: [{ tcId: 'XQU-FN-007' }] });
    expect((await 요청(셋째!)).params.testFix).not.toHaveProperty('personMerge');
  });
});
