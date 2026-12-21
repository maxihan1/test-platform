// 테스트 수정 묶음 — 정각 묶기 · 사람 댓글 앞에 싣기 · 묶음 PR 의 케이스 끝 · 제외 케이스 복원 · 닫힌 이슈는 댓글만 (도메인/BTS §3.12 "테스트 수정 묶음")
// 이슈 글 읽기 형태는 늘, 나머지는 DATABASE_URL 이 있을 때만 돈다

import { Pool } from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import type { 부르기함수 } from './client.js';
import { 이슈글읽기 } from './close.js';
import { 테스트수정PR열림 } from './testFix.js';
import { 시도기억비우기, 정각묶기 } from './testFixBatch.js';
import { 제외복원 } from './testFixDrop.js';
import { 테스트수정병합판정 } from './testFixMerge.js';
import { 테스트수정실행뒤 } from './testFixRerun.js';
import { 테스트수정점검 } from './testFixSweep.js';

const 자리 = { baseUrl: 'https://bts.example.com', 봇: 'qahub-xqh' };

const 댓글답 =
  (댓글들: { body: string; authorId: string }[]): 부르기함수 =>
  async (_자리, _method, 경로) =>
    경로.endsWith('/comments') ? { status: 200, json: { data: 댓글들 } } : { status: 200, json: { data: { key: 'DM-1', summary: '주문 실패', description: '이슈 본문' } } };

describe('테스트 수정 자료의 이슈 글', () => {
  const 댓글들 = [
    { body: '대기열에 넣었어요', authorId: 'bot-1' },
    { body: '버튼 이름이 바뀌었어요', authorId: 'u-qa' },
    { body: '새 이름은 주문하기예요', authorId: 'u-dev' },
  ];

  it('사람 댓글을 맨 앞 수정 방향에 싣고 이슈 글 · 자동 댓글은 뒤 참고 자료에 싣는다', async () => {
    const 글 = await 이슈글읽기(자리, 'DM-1', 댓글답(댓글들), 'bot-1');
    expect(글.indexOf('## 수정 방향')).toBeLessThan(글.indexOf('버튼 이름이 바뀌었어요'));
    expect(글.indexOf('새 이름은 주문하기예요')).toBeLessThan(글.indexOf('## 참고 자료'));
    expect(글.indexOf('## 참고 자료')).toBeLessThan(글.indexOf('이슈 본문'));
    expect(글.indexOf('이슈 본문')).toBeLessThan(글.indexOf('대기열에 넣었어요'));
  });

  it('사람 댓글만으로 상한을 넘으면 오래된 사람 댓글부터 뺀다 · 봇 번호를 모르면 모두 참고 자료다 · 봇 번호를 안 주면 이전 꼴이다', async () => {
    const 긴 = [
      { body: `옛 댓글 ${'가'.repeat(5000)}`, authorId: 'u-qa' },
      { body: `새 댓글 ${'나'.repeat(5000)}`, authorId: 'u-qa' },
    ];
    const 글 = await 이슈글읽기(자리, 'DM-1', 댓글답(긴), 'bot-1');
    expect(글).toContain('새 댓글');
    expect(글).not.toContain('옛 댓글');
    expect(await 이슈글읽기(자리, 'DM-1', 댓글답(댓글들), null)).not.toContain('## 수정 방향');
    expect(await 이슈글읽기(자리, 'DM-1', 댓글답(댓글들))).toContain('## 댓글 1');
  });

  it('봇 번호를 모르면 사람 댓글을 자동 댓글이라 부르지 않는다', async () => {
    const 글 = await 이슈글읽기(자리, 'DM-1', 댓글답(댓글들), null);
    expect(글).not.toContain('자동 댓글');
    expect(글).toContain('## 참고 자료 (이슈 글 · 댓글');
    expect(글.indexOf('### 댓글 2')).toBeLessThan(글.indexOf('버튼 이름이 바뀌었어요'));
  });
});

const 연결 = process.env.DATABASE_URL;

describe.skipIf(연결 === undefined)('테스트 수정 묶음', () => {
  let pool: Pool;
  let 프로젝트 = 0;
  let 서비스 = 0;
  let 실행 = 0;
  const 케이스들 = ['XQH-FN-001', 'XQH-FN-002', 'XQH-FN-003', 'XQH-FN-004'];
  const 한시간뒤 = (n = 1) => new Date(Date.now() + n * 3_600_000);

  // 이슈마다 지금 상태 — 없으면 [테스트 수정]이다
  let 이슈상태 = new Map<string, { state: string; resolution?: string; status?: number }>();
  const 답 =
    (바쁨 = false): 부르기함수 =>
    async (_자리, _method, 경로) => {
      if (바쁨) return { status: 503, json: null };
      if (경로.endsWith('/whoami')) return { status: 200, json: { userId: 'bot-1' } };
      if (경로 === '/api/v1/resolutions') return { status: 200, json: { data: [] } };
      const 키 = decodeURIComponent(경로.split('/')[4] ?? '');
      if (경로.endsWith('/comments'))
        return { status: 200, json: { data: [{ body: '대기열에 넣었어요', authorId: 'bot-1' }, { body: '버튼 이름이 바뀌었어요', authorId: 'u-qa' }] } };
      const s = 이슈상태.get(키) ?? { state: 'fix' };
      if (s.status !== undefined) return { status: s.status, json: null };
      return { status: 200, json: { data: { key: 키, currentStateKey: s.state, resolution: s.resolution === undefined ? null : { name: s.resolution }, summary: '실패', description: '본문' } } };
    };

  const 대기 = async (issueKey: string, tcId: string) =>
    pool.query(
      `INSERT INTO bts_test_fix (project_id, issue_key, service_id, tc_id, env, failed_run, moved_by_id, state) VALUES ($1, $2, $3, $4, 'qa', $5, 'u-qa', 'QUEUED')`,
      [프로젝트, issueKey, 서비스, tcId, 실행],
    );
  const 줄들 = async () =>
    (
      await pool.query<{ issue_key: string; tc_id: string; state: string; request_id: string | null; pr_url: string | null; reason: string | null }>(
        'SELECT issue_key, tc_id, state, request_id, pr_url, reason FROM bts_test_fix WHERE service_id = $1 ORDER BY id',
        [서비스],
      )
    ).rows;
  const 요청 = async (id: number) =>
    (
      await pool.query<{ params: Record<string, unknown>; requested_by: string; requested_by_name: string; discarded_at: Date | null }>(
        'SELECT params, requested_by, requested_by_name, discarded_at FROM authoring_request WHERE id = $1',
        [id],
      )
    ).rows[0]!;
  const 보낼것 = async (key: string) =>
    (await pool.query<{ kind: string; payload: Record<string, unknown> }>('SELECT kind, payload FROM bts_outbox WHERE project_id = $1 AND issue_key = $2 ORDER BY id', [프로젝트, key])).rows;

  beforeAll(async () => {
    delete process.env.PLATFORM_PUBLIC_URL;
    pool = new Pool({ connectionString: 연결 });
    프로젝트 = Number((await pool.query<{ id: string }>(`INSERT INTO project (name) VALUES ('XQH 프로젝트') RETURNING id`)).rows[0]!.id);
    서비스 = Number(
      (await pool.query<{ id: string }>(`INSERT INTO service (prefix, name, color, tests_repo, tests_dir, project_id) VALUES ('XQH', 'XQH 마켓', '#112233', '', 'xqh', $1) RETURNING id`, [프로젝트]))
        .rows[0]!.id,
    );
    await pool.query(
      `INSERT INTO bts_link (project_id, base_url, bts_project, bot_username, webhook_secret, status_map, resolution_map, updated_by)
       VALUES ($1, $2, 'DM', $3, 's', '{"TEST_FIX": "fix", "CLOSED": "closed", "QA_REVIEW": "qa_review"}', '{"SCREEN_RIGHT": "Works as designed", "TEST_PROBLEM": "Test issue"}', 'xqh')`,
      [프로젝트, 자리.baseUrl, 자리.봇],
    );
    실행 = Number(
      (
        await pool.query<{ run_id: string }>(
          `INSERT INTO test_run (title, triggered_by, status, env, service_id, service_name, tests_repo, base_url)
           VALUES ('XQH 실행', 'xqh', 'FINISHED', 'qa', $1, 'XQH', '', 'https://qa.xqh.test') RETURNING run_id`,
          [서비스],
        )
      ).rows[0]!.run_id,
    );
    for (const tcId of 케이스들) {
      await pool.query(
        `INSERT INTO run_item (run_id, tc_id, platform, tc_name, params, expected, status, duration_ms, finished_at, file_path, param_schema, expected_schema, timeout_ms)
         VALUES ($1, $2, 'desktop', '검사', '{}', '{}', 'FAIL', 100, now(), 'tests/xqh/a.spec.ts', '{}', '{}', 300000)`,
        [실행, tcId],
      );
    }
    await pool.query(
      `INSERT INTO prd_version (service_id, version, items, last_no, source, saved_by, saved_by_name) VALUES ($1, 1, $2, 1, 'PERSON', 'xqh', 'xqh')`,
      [서비스, JSON.stringify([{ reqId: 'XQH-REQ-001', feature: '주문', text: '주문하면 완료 화면이 뜬다', basis: [], status: 'CONFIRMED' }])],
    );
    await pool.query(`INSERT INTO req_case (service_id, req_id, tc_id, axis) VALUES ($1, 'XQH-REQ-001', 'XQH-FN-001', '정상')`, [서비스]);
  });

  beforeEach(async () => {
    이슈상태 = new Map();
    시도기억비우기();
    await pool.query('DELETE FROM bts_test_fix WHERE service_id = $1', [서비스]);
    await pool.query('DELETE FROM bts_outbox WHERE project_id = $1', [프로젝트]);
    await pool.query(`DELETE FROM authoring_request WHERE service_id = $1 AND kind = 'MERGE'`, [서비스]);
    await pool.query('DELETE FROM authoring_request WHERE service_id = $1', [서비스]);
    await pool.query('DELETE FROM run_item WHERE run_id IN (SELECT run_id FROM test_run WHERE service_id = $1 AND run_id <> $2)', [서비스, 실행]);
    await pool.query('DELETE FROM test_run WHERE service_id = $1 AND run_id <> $2', [서비스, 실행]);
  });

  afterAll(async () => {
    await pool.query(`DELETE FROM authoring_request WHERE service_id = $1 AND kind = 'MERGE'`, [서비스]);
    await pool.query('DELETE FROM authoring_request WHERE service_id = $1', [서비스]);
    await pool.query('DELETE FROM prd_version WHERE service_id = $1', [서비스]);
    await pool.query('DELETE FROM req_case WHERE service_id = $1', [서비스]);
    await pool.query('DELETE FROM run_item WHERE run_id IN (SELECT run_id FROM test_run WHERE service_id = $1)', [서비스]);
    await pool.query('DELETE FROM test_run WHERE service_id = $1', [서비스]);
    await pool.query('DELETE FROM service WHERE id = $1', [서비스]);
    await pool.end();
  });

  it('정각이 지나야 대기 줄을 작성 하나로 묶는다 — 이슈마다 종류 · 사람 댓글이 앞인 자료 · 커버하는 요구사항, 작성자는 첫 이슈 외 N건', async () => {
    await 대기('DM-1', 'XQH-FN-001');
    await 대기('DM-2', 'XQH-FN-002');
    expect(await 정각묶기(답(), new Date())).toEqual([]);
    const [id] = await 정각묶기(답(), 한시간뒤());
    const 행 = await 요청(id!);
    expect(행).toMatchObject({ requested_by: 'bts', requested_by_name: 'Issue Bunker DM-1 외 1건' });
    expect(행.params).toMatchObject({
      prdApply: true,
      testFix: {
        issues: [
          { issueKey: 'DM-1', from: 'TEST_FIX' },
          { issueKey: 'DM-2', from: 'TEST_FIX' },
        ],
        cases: [
          { issueKey: 'DM-1', runId: 실행, tcId: 'XQH-FN-001', env: 'qa', reqIds: ['XQH-REQ-001'] },
          { issueKey: 'DM-2', runId: 실행, tcId: 'XQH-FN-002', env: 'qa', reqIds: [] },
        ],
      },
      decision: { after: [], count: 2 },
    });
    const 자료 = ((행.params.testFix as { issues: { note: string }[] }).issues[0]!).note;
    expect(자료.indexOf('버튼 이름이 바뀌었어요')).toBeLessThan(자료.indexOf('대기열에 넣었어요'));
    expect((await 줄들()).map((x) => [x.state, x.request_id])).toEqual([
      ['FIXING', String(id)],
      ['FIXING', String(id)],
    ]);
  });

  it('케이스마다 앞 묶음 글(prior)을 싣는다 — 같은 케이스 · 대상 서버에서 가장 최근에 FAILED 로 종료된 줄의 까닭이다. 다시 넣은 줄은 testFixSplit.test.ts 가 본다', async () => {
    const 끝난 = (tcId: string, env: string, reason: string, 분전: number) =>
      pool.query(
        `INSERT INTO bts_test_fix (project_id, issue_key, service_id, tc_id, env, failed_run, state, reason, updated_at)
         VALUES ($1, 'DM-0', $2, $3, $4, $5, 'FAILED', $6, now() - make_interval(mins => $7::int))`,
        [프로젝트, 서비스, tcId, env, 실행, reason, 분전],
      );
    await 끝난('XQH-FN-001', 'qa', '시간 안에 수정하지 못했어요 — 앞의 앞 시도', 60);
    await 끝난('XQH-FN-001', 'qa', '시간 안에 수정하지 못했어요 — 대기 시간을 10초로 늘려 봤어요', 10);
    await 끝난('XQH-FN-001', 'stage', '다른 대상 서버', 1);
    await 대기('DM-1', 'XQH-FN-001');
    await 대기('DM-3', 'XQH-FN-003');
    const [id] = await 정각묶기(답(), 한시간뒤());
    const cases = ((await 요청(id!)).params.testFix as { cases: Record<string, unknown>[] }).cases;
    expect(cases.map((c) => [c.tcId, c.prior])).toEqual([
      ['XQH-FN-001', '시간 안에 수정하지 못했어요 — 대기 시간을 10초로 늘려 봤어요'],
      ['XQH-FN-003', undefined],
    ]);
    expect('prior' in cases[1]!).toBe(false);
  });

  it('열린 작성이 있으면 기다리고, 앞 작성이 끝난 시각보다 늦은 정각에 묶는다', async () => {
    await 대기('DM-1', 'XQH-FN-001');
    const [첫] = await 정각묶기(답(), 한시간뒤());
    await 대기('DM-3', 'XQH-FN-003');
    expect(await 정각묶기(답(), 한시간뒤(2))).toEqual([]);
    await pool.query(`UPDATE authoring_request SET discarded_at = date_trunc('hour', now()) + interval '1 hour 20 minutes' WHERE id = $1`, [첫]);
    await pool.query(`UPDATE bts_test_fix SET state = 'GAVE_UP' WHERE request_id = $1`, [첫]);
    expect(await 정각묶기(답(), 한시간뒤())).toEqual([]);
    const [둘째] = await 정각묶기(답(), 한시간뒤(2));
    expect((await 요청(둘째!)).params).toMatchObject({ testFix: { issues: [{ issueKey: 'DM-3' }] } });
  });

  it('묶을 때 다시 읽어 사람이 옮긴 이슈 · 못 읽는 이슈의 줄은 그만두고, 닫기 사유로 닫힌 이슈는 그 사유로 묶는다', async () => {
    이슈상태.set('DM-1', { state: 'qa_review' });
    이슈상태.set('DM-2', { state: 'fix', status: 404 });
    이슈상태.set('DM-3', { state: 'closed', resolution: 'works as designed ' });
    await 대기('DM-1', 'XQH-FN-001');
    await 대기('DM-2', 'XQH-FN-002');
    await 대기('DM-3', 'XQH-FN-003');
    const [id] = await 정각묶기(답(), 한시간뒤());
    expect((await 요청(id!)).params).toMatchObject({ testFix: { issues: [{ issueKey: 'DM-3', from: 'SCREEN_RIGHT' }], cases: [{ tcId: 'XQH-FN-003' }] } });
    expect((await 요청(id!)).requested_by_name).toBe('Issue Bunker DM-3');
    expect((await 줄들()).map((x) => [x.issue_key, x.state, x.reason])).toEqual([
      ['DM-1', 'GAVE_UP', '사람이 이슈를 옮겼어요'],
      ['DM-2', 'GAVE_UP', 'Issue Bunker 이슈를 읽지 못했어요 (404)'],
      ['DM-3', 'FIXING', null],
    ]);
    expect(await 보낼것('DM-1')).toEqual([]);
  });

  it('Issue Bunker 가 바쁘면 이번 정각은 묶지 않고 같은 정각에 다시 읽지 않는다 — 다음 정각에 묶는다', async () => {
    await 대기('DM-1', 'XQH-FN-001');
    expect(await 정각묶기(답(true), 한시간뒤())).toEqual([]);
    expect(await 정각묶기(답(), 한시간뒤())).toEqual([]);
    expect((await 줄들())[0]!.state).toBe('QUEUED');
    expect(await 정각묶기(답(), 한시간뒤(2))).toHaveLength(1);
  });

  it('PR 이 열리면 PR 에 든 줄만 병합 기다림이고 뺀 줄은 바로 끝난다 — 이슈 복원은 반영 뒤에 한 번, 닫힌 이슈는 댓글만', async () => {
    이슈상태.set('DM-3', { state: 'closed', resolution: 'Test issue' });
    이슈상태.set('DM-4', { state: 'closed', resolution: 'Works as designed' });
    await 대기('DM-1', 'XQH-FN-001');
    await 대기('DM-2', 'XQH-FN-002');
    await 대기('DM-3', 'XQH-FN-003');
    await 대기('DM-4', 'XQH-FN-004');
    const [id] = await 정각묶기(답(), 한시간뒤());
    const 주소 = 'https://github.com/o/r/pull/901';
    const 결과 = {
      testFix: {
        summary: '버튼을 새 이름으로 찾아요',
        reruns: 1,
        autoMerge: false,
        held: [],
        prdChanged: ['XQH-REQ-001'],
        files: [
          { path: 'tests/xqh/a.spec.ts', tcIds: ['XQH-FN-001'], outcome: 'IN_PR' },
          { path: 'tests/xqh/b.spec.ts', tcIds: ['XQH-FN-002'], outcome: 'DROPPED', why: 'BUDGET' },
          { path: 'tests/xqh/d.spec.ts', tcIds: ['XQH-FN-004'], outcome: 'DROPPED', why: 'NO_REQ' },
        ],
        cases: [{ tcId: 'XQH-FN-003', outcome: 'FLAKY' }],
      },
    };
    await pool.query(`UPDATE authoring_request SET status = 'DONE', pr_url = $2, result = $3 WHERE id = $1`, [id, 주소, 결과]);
    await 테스트수정PR열림({ serviceId: 서비스, params: (await 요청(id!)).params }, id!, 주소, 결과);
    expect((await 줄들()).map((x) => [x.tc_id, x.state, x.pr_url, x.reason])).toEqual([
      ['XQH-FN-001', 'WAIT_MERGE', 주소, null],
      ['XQH-FN-002', 'FAILED', null, '시간 안에 수정하지 못했어요'],
      ['XQH-FN-003', 'FLAKY', null, null],
      ['XQH-FN-004', 'FAILED', null, '기획서에 그 요구사항이 없어요'],
    ]);
    expect(await 보낼것('DM-1')).toEqual([{ kind: 'COMMENT', payload: { body: `테스트 수정 PR 을 열었어요 — 버튼을 새 이름으로 찾아요\n기획서 변경 1건(XQH-REQ-001)\n${주소}` } }]);
    expect(await 보낼것('DM-2')).toEqual([]);

    // 기획서를 변경한 PR 은 사람이 반영한다
    expect(await 테스트수정병합판정(id!, 서비스, id!, 주소, 결과, 답())).toBe('PERSON');
    expect((await 보낼것('DM-1')).at(-1)).toEqual({ kind: 'COMMENT', payload: { body: `사람 확인이 필요해요 — 기획서가 변경돼 사람이 반영해야 해요\n${주소}` } });

    await 제외복원(id!, 답());
    await 제외복원(id!, 답());
    expect(await 보낼것('DM-2')).toEqual([
      { kind: 'TRANSITION', payload: { toStatusKey: 'qa_review' } },
      { kind: 'ASSIGN', payload: { assigneeId: 'u-qa' } },
      { kind: 'COMMENT', payload: { body: '사람 확인이 필요해요 — 시간 안에 수정하지 못했어요' } },
    ]);
    expect(await 보낼것('DM-3')).toEqual([{ kind: 'COMMENT', payload: { body: '수정 전 실행에서 통과해 수정하지 않았어요. 흔들리는 테스트로 보여요' } }]);
    expect(await 보낼것('DM-4')).toEqual([
      { kind: 'COMMENT', payload: { body: '테스트를 수정하지 못했어요 — 기획서에 그 요구사항이 없어요. 다음 실행에서 다시 실패하면 신규 이슈로 등록돼요' } },
    ]);
  });

  it('이슈마다 PR 댓글에는 그 이슈 케이스의 고친 곳만 싣고, 줄에도 그 케이스 것만 남긴다 — 케이스 고친 곳이 없는 결과는 전체 요약이다', async () => {
    await 대기('DM-1', 'XQH-FN-001');
    await 대기('DM-1', 'XQH-FN-002');
    await 대기('DM-2', 'XQH-FN-003');
    const [id] = await 정각묶기(답(), 한시간뒤());
    const 주소 = 'https://github.com/o/r/pull/902';
    const 결과 = {
      testFix: {
        summary: '기대 결과를 200 으로 변경 · 기다리기 추가 · 경계를 16,777,215바이트로',
        reruns: 1,
        autoMerge: true,
        held: [],
        prdChanged: [],
        files: [
          { path: 'tests/xqh/a.spec.ts', tcIds: ['XQH-FN-001', 'XQH-FN-002'], outcome: 'IN_PR' },
          { path: 'tests/xqh/c.spec.ts', tcIds: ['XQH-FN-003'], outcome: 'IN_PR' },
        ],
        cases: [
          { tcId: 'XQH-FN-001', outcome: 'FIXED', fix: '기대 결과를 200 으로 변경' },
          { tcId: 'XQH-FN-002', outcome: 'FIXED', fix: '기다리기 추가' },
          { tcId: 'XQH-FN-003', outcome: 'FIXED', fix: '경계를 16,777,215바이트로' },
        ],
      },
    };
    await 테스트수정PR열림({ serviceId: 서비스, params: (await 요청(id!)).params }, id!, 주소, 결과);
    expect((await 보낼것('DM-1'))[0]).toEqual({ kind: 'COMMENT', payload: { body: `테스트 수정 PR 을 열었어요 — 기대 결과를 200 으로 변경 · 기다리기 추가\n${주소}` } });
    expect((await 보낼것('DM-2'))[0]).toEqual({ kind: 'COMMENT', payload: { body: `테스트 수정 PR 을 열었어요 — 경계를 16,777,215바이트로\n${주소}` } });
    const 요약들 = (await pool.query<{ tc_id: string; summary: string | null }>('SELECT tc_id, summary FROM bts_test_fix WHERE service_id = $1 ORDER BY id', [서비스])).rows;
    expect(요약들.map((r) => [r.tc_id, r.summary])).toEqual([
      ['XQH-FN-001', '기대 결과를 200 으로 변경'],
      ['XQH-FN-002', '기다리기 추가'],
      ['XQH-FN-003', '경계를 16,777,215바이트로'],
    ]);

    // 이전 버전 에이전트(케이스 고친 곳 없음)는 전체 요약 그대로다
    await pool.query('DELETE FROM bts_test_fix WHERE service_id = $1', [서비스]);
    await pool.query('DELETE FROM bts_outbox WHERE project_id = $1', [프로젝트]);
    await pool.query('DELETE FROM authoring_request WHERE service_id = $1', [서비스]);
    await 대기('DM-1', 'XQH-FN-001');
    const [id2] = await 정각묶기(답(), 한시간뒤(2));
    const 이전 = { testFix: { ...결과.testFix, files: [결과.testFix.files[0]!], cases: 결과.testFix.cases.map(({ tcId, outcome }) => ({ tcId, outcome })) } };
    await 테스트수정PR열림({ serviceId: 서비스, params: (await 요청(id2!)).params }, id2!, 주소, 이전);
    expect((await 보낼것('DM-1'))[0]).toEqual({ kind: 'COMMENT', payload: { body: `테스트 수정 PR 을 열었어요 — ${결과.testFix.summary}\n${주소}` } });
  });

  it('PR 없이 완료된 묶음은 케이스 끝대로 끝내고 이슈를 복원한 뒤 요청을 삭제한다', async () => {
    await 대기('DM-1', 'XQH-FN-001');
    await 대기('DM-2', 'XQH-FN-002');
    const [id] = await 정각묶기(답(), 한시간뒤());
    const 결과 = { testFix: { summary: '', reruns: 0, cases: [{ tcId: 'XQH-FN-001', outcome: 'FLAKY' }, { tcId: 'XQH-FN-002', outcome: 'NOT_FOUND', note: '버튼이 없어요' }] } };
    await pool.query(`UPDATE authoring_request SET status = 'DONE', result = $2 WHERE id = $1`, [id, 결과]);
    await 테스트수정점검(답());
    expect((await 줄들()).map((x) => [x.state, x.reason])).toEqual([
      ['FLAKY', null],
      ['FAILED', '수정할 곳을 찾지 못했어요 — 버튼이 없어요'],
    ]);
    expect((await 보낼것('DM-1')).map((r) => r.kind)).toEqual(['TRANSITION', 'ASSIGN', 'COMMENT']);
    expect((await 보낼것('DM-2')).at(-1)).toEqual({ kind: 'COMMENT', payload: { body: '사람 확인이 필요해요 — 수정할 곳을 찾지 못했어요 — 버튼이 없어요' } });
    expect((await 요청(id!)).discarded_at).not.toBeNull();
  });

  it('PR 없이 완료된 묶음의 해 본 것도 그 실패 실행의 비밀값을 가린 뒤 남긴다', async () => {
    const 비밀칸 = (값: object, 틀: object) => pool.query(`UPDATE run_item SET params = $3, param_schema = $4 WHERE run_id = $1 AND tc_id = $2`, [실행, 'XQH-FN-002', 값, 틀]);
    await 비밀칸({ password: 'pw-xqh-002' }, { properties: { password: { type: 'string', secret: true } } });
    try {
      await 대기('DM-2', 'XQH-FN-002');
      const [id] = await 정각묶기(답(), 한시간뒤());
      const 결과 = { testFix: { summary: '', reruns: 0, cases: [{ tcId: 'XQH-FN-002', outcome: 'NOT_FOUND', note: 'pw-xqh-002 로 다시 로그인해 봤어요' }] } };
      await pool.query(`UPDATE authoring_request SET status = 'DONE', result = $2 WHERE id = $1`, [id, 결과]);
      await 테스트수정점검(답());
      expect((await 줄들()).map((x) => [x.state, x.reason])).toEqual([['FAILED', '수정할 곳을 찾지 못했어요 — ******** 로 다시 로그인해 봤어요']]);
      expect((await 보낼것('DM-2')).at(-1)).toEqual({ kind: 'COMMENT', payload: { body: '사람 확인이 필요해요 — 수정할 곳을 찾지 못했어요 — ******** 로 다시 로그인해 봤어요' } });
    } finally {
      await 비밀칸({}, {});
    }
  });

  it('사람이 다시 옮긴 이슈가 앞 회차와 같은 이유로 또 실패해도 [QA 검토]로 복원한다', async () => {
    const 결과 = { testFix: { summary: '', reruns: 0, cases: [{ tcId: 'XQH-FN-002', outcome: 'NOT_FOUND', note: '버튼이 없어요' }] } };
    for (const 정각 of [1, 2]) {
      await 대기('DM-2', 'XQH-FN-002');
      const [id] = await 정각묶기(답(), 한시간뒤(정각));
      await pool.query(`UPDATE authoring_request SET status = 'DONE', result = $2 WHERE id = $1`, [id, 결과]);
      await 테스트수정점검(답());
    }
    expect((await 보낼것('DM-2')).map((r) => r.kind)).toEqual(['TRANSITION', 'ASSIGN', 'COMMENT', 'TRANSITION', 'ASSIGN', 'COMMENT']);
  });

  it('묶은 뒤 사람이 이슈를 모두 옮겨 줄이 다 그만둬진 채 PR 없이 완료되면 점검이 요청을 삭제한다 — 다음 묶기가 기다리지 않게', async () => {
    await 대기('DM-1', 'XQH-FN-001');
    const [id] = await 정각묶기(답(), 한시간뒤());
    await pool.query(`UPDATE bts_test_fix SET state = 'GAVE_UP', reason = '사람이 이슈를 옮겼어요' WHERE request_id = $1`, [id]);
    await pool.query(`UPDATE authoring_request SET status = 'DONE' WHERE id = $1`, [id]);
    await 테스트수정점검(답());
    expect((await 요청(id!)).discarded_at).not.toBeNull();
    expect(await 보낼것('DM-1')).toEqual([]);
  });

  it('닫기 사유 줄은 다시 실행이 통과해도 실패해도 이슈 상태를 변경하지 않고 댓글만 단다', async () => {
    이슈상태.set('DM-3', { state: 'closed', resolution: 'Test issue' });
    이슈상태.set('DM-4', { state: 'closed', resolution: 'Works as designed' });
    await 대기('DM-3', 'XQH-FN-003');
    await 대기('DM-4', 'XQH-FN-004');
    const [id] = await 정각묶기(답(), 한시간뒤());
    const 다시 = async (tcId: string, status: string) => {
      const run = Number(
        (
          await pool.query<{ run_id: string }>(
            `INSERT INTO test_run (title, triggered_by, status, env, service_id, service_name, tests_repo, base_url)
             VALUES ('XQH 다시', 'bts', 'FINISHED', 'qa', $1, 'XQH', '', 'https://qa.xqh.test') RETURNING run_id`,
            [서비스],
          )
        ).rows[0]!.run_id,
      );
      await pool.query(
        `INSERT INTO run_item (run_id, tc_id, platform, tc_name, params, expected, status, duration_ms, finished_at, file_path, param_schema, expected_schema, timeout_ms)
         VALUES ($1, $2, 'desktop', '검사', '{}', '{}', $3, 100, now(), 'tests/xqh/a.spec.ts', '{}', '{}', 300000)`,
        [run, tcId, status],
      );
      await pool.query(`UPDATE bts_test_fix SET state = 'RERUNNING', rerun_id = $2, pr_url = 'https://github.com/o/r/pull/902' WHERE request_id = $1 AND tc_id = $3`, [id, run, tcId]);
      await 테스트수정실행뒤(run, 답());
      return run;
    };
    const 통과 = await 다시('XQH-FN-003', 'PASS');
    const 실패 = await 다시('XQH-FN-004', 'FAIL');
    expect((await 줄들()).map((x) => x.state)).toEqual(['PASSED', 'FAILED']);
    expect(await 보낼것('DM-3')).toEqual([{ kind: 'COMMENT', payload: { body: `수정한 테스트가 PC 에서 통과했어요 · RUN ${String(통과)}` } }]);
    expect(await 보낼것('DM-4')).toEqual([
      { kind: 'COMMENT', payload: { body: `테스트를 수정하지 못했어요 — PC 에서 통과하지 못했어요 · RUN ${String(실패)}. 다음 실행에서 다시 실패하면 신규 이슈로 등록돼요` } },
    ]);
  });
});
