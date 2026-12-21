// BTS "테스트 수정" 바퀴 앞 절반 — 맡기(다시 읽기 · 옮긴 사람 · 담당자 · 대기열) · 한 번만 · 떠나면 놓기 · PR 열림 필드 · 댓글 (도메인/BTS "테스트 수정 바퀴" 1 · 2 · "테스트 수정 묶음" 1)
// 결과 형태 검사는 늘, 나머지는 DATABASE_URL 이 있을 때만 돈다

import { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { BTS이슈, 부르기함수 } from './client.js';
import { 걸린까닭읽기, 테스트수정PR열림, 테스트수정결과맞나, 테스트수정처리 } from './testFix.js';
import { 시도기억비우기, 정각묶기 } from './testFixBatch.js';
import { 대기열글 } from './testFixQueue.js';

describe('테스트 수정 끝내기 결과 형태', () => {
  it('testFix 줄이고 고친 곳 · 다시 돌린 횟수가 형태에 맞을 때만', () => {
    const 고침줄 = { prdApply: true, testFix: { issueKey: 'DM-1', cases: [], note: '' } };
    expect(테스트수정결과맞나(고침줄, { summary: '기다리기를 고쳤어요', reruns: 3 })).toBe(true);
    expect(테스트수정결과맞나({ prdApply: true }, { summary: '기다리기를 고쳤어요', reruns: 3 })).toBe(false);
    expect(테스트수정결과맞나(고침줄, { summary: '기다리기를 고쳤어요', reruns: -1 })).toBe(false);
    expect(테스트수정결과맞나(고침줄, { summary: 'x'.repeat(501), reruns: 3 })).toBe(false);
    expect(테스트수정결과맞나(고침줄, { reruns: 3 })).toBe(false);
  });

  it('게임 실패 자동 수정 요청은 cases 칸이 없으면 받고, 있으면 케이스 끝 형태일 때만 받는다 — 틀린 줄이 하나라도 있으면 끝내기를 거절한다', () => {
    const 게임줄 = { prdApply: true, testFix: { auto: true, cases: [{ runId: 1, tcId: 'XQ-FN-001', env: 'qa', failure: 'notFound' }], note: '' } };
    expect(테스트수정결과맞나(게임줄, { summary: '', reruns: 1 })).toBe(true);
    expect(테스트수정결과맞나(게임줄, { cases: [{ tcId: 'XQ-FN-001', outcome: 'FIXED' }, { tcId: 'XQ-FN-002', outcome: 'NOT_FOUND', note: '없어요' }] })).toBe(true);
    expect(테스트수정결과맞나(게임줄, { cases: [{ tcId: 'XQ-FN-001', outcome: 'FIXED' }, { tcId: 'XQ-FN-002', outcome: 'DONE' }] })).toBe(false);
    expect(테스트수정결과맞나(게임줄, { cases: 'FIXED' })).toBe(false);
  });

  it('자동 병합 판정은 둘이 같이 오고 autoMerge 는 걸린 이유가 빌 때만 true — 판정 칸이 없거나 틀리면 「재지 못함」', () => {
    const 고침줄 = { testFix: { issueKey: 'DM-1', cases: [], note: '' } };
    const 몸 = { summary: '기다리기를 고쳤어요', reruns: 3 };
    expect(테스트수정결과맞나(고침줄, { ...몸, autoMerge: true, held: [] })).toBe(true);
    expect(테스트수정결과맞나(고침줄, { ...몸, autoMerge: false, held: ['VERIFY_FEWER'] })).toBe(true);
    expect(테스트수정결과맞나(고침줄, { ...몸, autoMerge: true, held: ['VERIFY_FEWER'] })).toBe(false);
    expect(테스트수정결과맞나(고침줄, { ...몸, autoMerge: false, held: [] })).toBe(false);
    expect(테스트수정결과맞나(고침줄, { ...몸, autoMerge: true })).toBe(false);
    expect(테스트수정결과맞나(고침줄, { ...몸, autoMerge: false, held: ['SLOW'] })).toBe(false);
    expect(걸린까닭읽기({ testFix: { ...몸, autoMerge: true, held: [] } })).toEqual([]);
    expect(걸린까닭읽기({ testFix: { ...몸, autoMerge: false, held: ['MUTATION_MISSED', 'MUTATION_MISSED'] } })).toEqual(['MUTATION_MISSED']);
    expect(걸린까닭읽기({ testFix: 몸 })).toEqual(['NOT_MEASURED']);
    expect(걸린까닭읽기(null)).toEqual(['NOT_MEASURED']);
  });

  it('묶음 요청은 issues 로 받고 파일마다 판정 · 기획서 변경 · 케이스 끝을 싣는다 — 기획서를 변경했으면 autoMerge 는 false 다', () => {
    const 묶음 = { testFix: { issues: [{ issueKey: 'DM-1', from: 'TEST_FIX', note: '' }], cases: [] } };
    const 몸 = { summary: '고쳤어요', reruns: 1 };
    const 파일 = [{ path: 'tests/x/a.spec.ts', tcIds: ['X-1'], outcome: 'IN_PR' }, { path: 'tests/x/b.spec.ts', tcIds: ['X-2'], outcome: 'DROPPED', why: 'BUDGET' }];
    expect(테스트수정결과맞나(묶음, { ...몸, autoMerge: true, held: [], files: 파일, prdChanged: [], cases: [{ tcId: 'X-2', outcome: 'NOT_FOUND' }] })).toBe(true);
    expect(테스트수정결과맞나(묶음, { ...몸, autoMerge: false, held: [], prdChanged: ['REQ-001'] })).toBe(true);
    expect(테스트수정결과맞나(묶음, { ...몸, autoMerge: true, held: [], prdChanged: ['REQ-001'] })).toBe(false);
    expect(테스트수정결과맞나(묶음, { ...몸, files: [{ path: 'a', tcIds: [], outcome: 'DROPPED' }] })).toBe(false);
    expect(테스트수정결과맞나(묶음, { ...몸, files: [{ path: 'a', tcIds: [], outcome: 'IN_PR', why: 'BUDGET' }] })).toBe(false);
    expect(테스트수정결과맞나({ testFix: { issues: [] } }, 몸)).toBe(false);
    // held 는 PR 에 든 파일의 이유 모음이어야 하고 PR 에 든 파일이 없으면 자동 반영할 수 없다
    const 바뀐파일 = [{ path: 'a', tcIds: ['X-1'], outcome: 'IN_PR', why: 'EXPECTED_CHANGED' }];
    expect(테스트수정결과맞나(묶음, { ...몸, autoMerge: true, held: [], files: 바뀐파일, prdChanged: [] })).toBe(false);
    expect(테스트수정결과맞나(묶음, { ...몸, autoMerge: false, held: ['EXPECTED_CHANGED'], files: 바뀐파일, prdChanged: ['REQ-1'] })).toBe(true);
    expect(테스트수정결과맞나(묶음, { ...몸, autoMerge: true, held: [], files: [{ path: 'b', tcIds: ['X-2'], outcome: 'DROPPED', why: 'BUDGET' }] })).toBe(false);
  });
});

const 연결 = process.env.DATABASE_URL;

describe.skipIf(연결 === undefined)('Issue Bunker 테스트 수정 맡기', () => {
  let pool: Pool;
  let 프로젝트 = 0;
  let 서비스 = 0;
  let 실행 = 0;
  const 자리 = { baseUrl: 'https://bts.example.com', 봇: 'qahub-xqf' };
  const 이은 = () => ({ projectId: 프로젝트, ...자리 });
  const 옮김 = { from: 'qa_review', to: 'fix' };
  const 이슈 = (key: string, state = 'fix'): BTS이슈 => ({ key, state, resolution: null, assigneeId: null, type: 'bug', summary: '', componentIds: [] });

  const 짝넣기 = (key: string, tcId: string, 첫실행 = 실행) =>
    pool.query(`INSERT INTO bts_issue_case (project_id, issue_key, service_id, tc_id, env, first_run) VALUES ($1, $2, $3, $4, 'qa', $5)`, [프로젝트, key, 서비스, tcId, 첫실행]);
  const 줄 = async (key: string) =>
    (
      await pool.query<{ tc_id: string; state: string; moved_by: string | null; moved_by_id: string | null; request_id: string | null; pr_url: string | null; summary: string | null; reason: string | null }>(
        'SELECT tc_id, state, moved_by, moved_by_id, request_id, pr_url, summary, reason FROM bts_test_fix WHERE issue_key = $1 AND service_id = $2 ORDER BY id',
        [key, 서비스],
      )
    ).rows;
  const 보낼것 = async (key: string) =>
    (await pool.query<{ kind: string; payload: Record<string, unknown> }>('SELECT kind, payload FROM bts_outbox WHERE project_id = $1 AND issue_key = $2 ORDER BY id', [프로젝트, key])).rows;
  const 요청 = async (id: number) =>
    (await pool.query<{ kind: string; params: Record<string, unknown>; requested_by: string; requested_by_name: string }>('SELECT kind, params, requested_by, requested_by_name FROM authoring_request WHERE id = $1', [id])).rows[0]!;
  const 짝열림 = async (key: string) => (await pool.query<{ open: boolean }>('SELECT closed_at IS NULL AS open FROM bts_issue_case WHERE issue_key = $1', [key])).rows[0]?.open;

  const 답 = (기록: number | null = 200): 부르기함수 => async (_자리, _method, 경로) => {
    if (경로.endsWith('/whoami')) return 기록 === 404 ? { status: 403, json: null } : { status: 200, json: { userId: 'bot-1' } };
    if (경로.includes('/changelog')) {
      return 기록 === 200
        ? {
            status: 200,
            json: {
              content: [
                { actorId: 'u-new', actorName: '다른 사람', items: [{ field: 'priority', toValue: 'high' }] },
                { actorId: 'u-qa', actorName: 'QA 김', items: [{ field: 'status', fromValue: 'qa_review', toValue: 'fix' }] },
              ],
            },
          }
        : { status: 기록 ?? 500, json: null };
    }
    if (경로.endsWith('/comments')) return { status: 200, json: { data: [{ body: '실제 폰에서만 새 창을 못 띄웁니다', authorId: 'u-qa' }] } };
    return { status: 200, json: { data: { key: 'DM-1', currentStateKey: 'fix', summary: '주문 실패', description: '테스트 쪽 문제' } } };
  };

  beforeAll(async () => {
    pool = new Pool({ connectionString: 연결 });
    프로젝트 = Number((await pool.query<{ id: string }>(`INSERT INTO project (name) VALUES ('XQF 프로젝트') RETURNING id`)).rows[0]!.id);
    서비스 = Number(
      (await pool.query<{ id: string }>(`INSERT INTO service (prefix, name, color, tests_repo, tests_dir, project_id) VALUES ('XQF', 'XQF 마켓', '#112233', '', 'xqf', $1) RETURNING id`, [프로젝트]))
        .rows[0]!.id,
    );
    await pool.query(
      `INSERT INTO bts_link (project_id, base_url, bts_project, bot_username, webhook_secret, status_map, resolution_map, updated_by, test_fix_field)
       VALUES ($1, $2, 'DM', $3, 's', '{"TEST_FIX": "fix", "CLOSED": "closed"}', '{}', 'xqf', 'qahub_test_fix_pr')`,
      [프로젝트, 자리.baseUrl, 자리.봇],
    );
    실행 = Number(
      (
        await pool.query<{ run_id: string }>(
          `INSERT INTO test_run (title, triggered_by, status, env, service_id, service_name, tests_repo, base_url)
           VALUES ('XQF 실행', 'xqf', 'FINISHED', 'qa', $1, 'XQF', '', 'https://qa.xqf.test') RETURNING run_id`,
          [서비스],
        )
      ).rows[0]!.run_id,
    );
    for (const tcId of ['XQF-FN-001', 'XQF-FN-002', 'XQF-FN-003']) {
      await pool.query(
        `INSERT INTO run_item (run_id, tc_id, platform, tc_name, params, expected, status, duration_ms, finished_at, file_path, param_schema, expected_schema, timeout_ms)
         VALUES ($1, $2, 'mobile', '검사', '{}', '{}', 'FAIL', 100, now(), 'tests/xqf/a.spec.ts', '{}', '{}', 300000)`,
        [실행, tcId],
      );
    }
  });

  afterAll(async () => {
    // bts_test_fix · bts_outbox · bts_issue_case 는 service 와, bts_link 는 project 와 같이 지워진다. 남은 애플리케이션이 없는 project 는 트리거가 지운다
    await pool.query('DELETE FROM authoring_request WHERE service_id = $1', [서비스]);
    await pool.query('DELETE FROM run_item WHERE run_id IN (SELECT run_id FROM test_run WHERE service_id = $1)', [서비스]);
    await pool.query('DELETE FROM test_run WHERE service_id = $1', [서비스]);
    await pool.query('DELETE FROM service WHERE id = $1', [서비스]);
    await pool.end();
  });

  it('"테스트 수정"으로 옮기면 대기열에 넣는다 — 작성은 안 세우고 옮긴 사람 · 담당자 "QA Hub AI" · 대기열 댓글 · 짝 줄은 연 채로, 같은 알림이 또 와도 한 번', async () => {
    await 짝넣기('DM-1', 'XQF-FN-001');
    expect(await 테스트수정처리(이은(), 이슈('DM-1'), 옮김, 답())).toEqual({ 요청들: [], 기록만: [] });
    expect(await 줄('DM-1')).toEqual([expect.objectContaining({ tc_id: 'XQF-FN-001', state: 'QUEUED', moved_by: 'QA 김', moved_by_id: 'u-qa', request_id: null })]);
    expect(await 짝열림('DM-1')).toBe(true);
    expect(await 보낼것('DM-1')).toEqual([
      { kind: 'ASSIGN', payload: { assigneeId: 'bot-1' } },
      { kind: 'COMMENT', payload: { body: expect.stringMatching(/^대기열에 넣었어요\. 다음 정각\(\d\d:00\)에 수정을 시작해요/) } },
    ]);
    // 다시 온 알림은 새로 넣지 않고 담당자만 다시 넣는다 — 줄을 넣은 뒤 깨졌어도 담당자가 바뀌게(이미 그 사람이면 보낼 줄이 건너뛴다)
    expect(await 테스트수정처리(이은(), 이슈('DM-1'), 옮김, 답())).toEqual({ 요청들: [], 기록만: [] });
    expect(await 줄('DM-1')).toHaveLength(1);
    expect((await 보낼것('DM-1')).map((r) => r.kind)).toEqual(['ASSIGN', 'COMMENT', 'ASSIGN']);
  });

  it('대기열 댓글의 정각은 한국 시각 다음 정각이다', () => {
    expect(대기열글(new Date('2026-12-11T04:10:00Z'))).toContain('다음 정각(14:00)');
    expect(대기열글(new Date('2026-12-11T14:59:59Z'))).toContain('다음 정각(00:00)');
  });

  it('알림이 그 상태로 옮긴 것이 아니거나 다시 읽은 이슈가 그 상태가 아니면 아무것도 안 한다', async () => {
    await 짝넣기('DM-2', 'XQF-FN-002');
    expect(await 테스트수정처리(이은(), 이슈('DM-2', 'qa_review'), 옮김, 답())).toEqual({ 요청들: [], 기록만: [] });
    expect(await 테스트수정처리(이은(), 이슈('DM-2'), { from: 'open', to: 'qa_review' }, 답())).toEqual({ 요청들: [], 기록만: [] });
    expect(await 테스트수정처리(이은(), 이슈('DM-2'), {}, 답())).toEqual({ 요청들: [], 기록만: [] });
    expect(await 줄('DM-2')).toEqual([]);
  });

  it('변경 기록을 BTS 가 바빠 못 읽으면 던지고 아무것도 안 세운다 — 권한 · 없음(4xx)은 옮긴 사람 없이 간다', async () => {
    await expect(테스트수정처리(이은(), 이슈('DM-2'), 옮김, 답(503))).rejects.toThrow('DM-2');
    expect(await 줄('DM-2')).toEqual([]);
    await 테스트수정처리(이은(), 이슈('DM-2'), 옮김, 답(403));
    expect(await 줄('DM-2')).toEqual([expect.objectContaining({ moved_by: null, moved_by_id: null, state: 'QUEUED' })]);
    expect((await 보낼것('DM-2')).map((r) => r.kind)).toEqual(['ASSIGN', 'COMMENT']);
    // whoami 가 4xx 면 담당자 바꾸기만 건너뛴다 — 알림을 503 으로 끝없이 되돌리지 않는다
    expect(await 테스트수정처리(이은(), 이슈('DM-2'), 옮김, 답(404))).toEqual({ 요청들: [], 기록만: [] });
    expect(await 보낼것('DM-2')).toHaveLength(2);
  });

  it('사람이 올린 이슈는 맡지 않고 한 번만 알린다 · 다른 이슈가 이미 고치는 테스트는 그 이슈 키를 알린다', async () => {
    expect(await 테스트수정처리(이은(), 이슈('DM-3'), 옮김, 답())).toEqual({ 요청들: [], 기록만: [] });
    await 테스트수정처리(이은(), 이슈('DM-3'), 옮김, 답());
    expect(await 보낼것('DM-3')).toEqual([{ kind: 'COMMENT', payload: { body: 'Test Commander 가 등록한 실패 이슈만 테스트를 수정할 수 있어요' } }]);
    // 열린 짝은 테스트마다 하나다 — 앞 이슈의 짝이 닫혔는데 고침 줄이 아직 도는 때다
    await pool.query(`UPDATE bts_issue_case SET closed_at = now(), resolution = 'DUPLICATE' WHERE issue_key = 'DM-1' AND service_id = $1`, [서비스]);
    await 짝넣기('DM-4', 'XQF-FN-001');
    expect(await 테스트수정처리(이은(), 이슈('DM-4'), 옮김, 답())).toEqual({ 요청들: [], 기록만: [] });
    expect(await 보낼것('DM-4')).toEqual([{ kind: 'COMMENT', payload: { body: '이 테스트는 DM-1 에서 이미 수정 중이에요' } }]);
  });

  it('한 건 실행으로 올린 이슈는 부모가 아니라 그 케이스가 실패한 한 건 실행을 고침 대상으로 삼는다', async () => {
    const 붙은 = Number(
      (
        await pool.query<{ run_id: string }>(
          `INSERT INTO test_run (title, triggered_by, status, env, service_id, service_name, tests_repo, base_url, origin, rerun_of)
           VALUES ('XQF 한 건', 'xqf', 'FINISHED', 'qa', $1, 'XQF', '', 'https://qa.xqf.test', 'SINGLE', $2) RETURNING run_id`,
          [서비스, 실행],
        )
      ).rows[0]!.run_id,
    );
    await pool.query(
      `INSERT INTO run_item (run_id, tc_id, platform, tc_name, params, expected, status, duration_ms, finished_at, file_path, param_schema, expected_schema, timeout_ms)
       VALUES ($1, 'XQF-FN-004', 'desktop', '검사', '{}', '{}', 'FAIL', 100, now(), 'tests/xqf/a.spec.ts', '{}', '{}', 300000)`,
      [붙은],
    );
    await 짝넣기('DM-5', 'XQF-FN-004');
    await 테스트수정처리(이은(), 이슈('DM-5'), 옮김, 답());
    // 다른 이슈의 대기 줄은 빼고 묶는다
    await pool.query(`UPDATE bts_test_fix SET state = 'GAVE_UP' WHERE service_id = $1 AND state = 'QUEUED' AND issue_key <> 'DM-5'`, [서비스]);
    시도기억비우기();
    const [id] = await 정각묶기(답(), new Date(Date.now() + 3_600_000));
    expect((await 요청(id!)).params.testFix).toMatchObject({ cases: [{ issueKey: 'DM-5', runId: 붙은, tcId: 'XQF-FN-004', env: 'qa' }] });
    await pool.query('UPDATE authoring_request SET discarded_at = now() WHERE id = $1', [id]);
    await pool.query(`UPDATE bts_test_fix SET state = 'GAVE_UP' WHERE request_id = $1`, [id]);
  });

  it('PR 이 열리면 줄을 병합 기다림으로 두고 댓글 뒤에 필드를 넣는다 — 같은 PR 로 또 끝나면 한 번, 바퀴 전 요청은 댓글만', async () => {
    await pool.query(`UPDATE bts_test_fix SET state = 'FIXING', request_id = (SELECT max(id) FROM authoring_request WHERE service_id = $1) WHERE service_id = $1 AND issue_key = 'DM-1'`, [서비스]);
    const 뿌리 = Number((await 줄('DM-1'))[0]!.request_id);
    const 고침 = { serviceId: 서비스, params: { testFix: { issueKey: 'DM-1' } } };
    const 주소 = 'https://github.com/o/r/pull/77';
    expect(await 테스트수정PR열림(고침, 뿌리, 주소, { testFix: { summary: '새 창 대신 지금 page.request 를 써요', reruns: 3 } })).toBe(true);
    expect(await 줄('DM-1')).toEqual([expect.objectContaining({ state: 'WAIT_MERGE', pr_url: 주소, summary: '새 창 대신 지금 page.request 를 써요' })]);
    expect((await 보낼것('DM-1')).filter((r) => r.kind !== 'ASSIGN' && !String(r.payload.body).startsWith('대기열'))).toEqual([
      { kind: 'COMMENT', payload: { body: `테스트 수정 PR 을 열었어요 — 새 창 대신 지금 page.request 를 써요\n${주소}` } },
      { kind: 'FIELD', payload: { customFields: { qahub_test_fix_pr: 주소 } } },
    ]);
    expect(await 테스트수정PR열림(고침, 뿌리, 주소, { testFix: { summary: '다시', reruns: 3 } })).toBe(false);
    // 앞 PR 주소가 뒤 PR 주소의 앞부분이어도 다른 PR 이다
    expect(await 테스트수정PR열림(고침, 0, 'https://github.com/o/r/pull/7', null)).toBe(true);
    expect(await 테스트수정PR열림({ serviceId: 서비스, params: { prdApply: true } }, 뿌리, 주소, null)).toBe(false);
    expect(await 테스트수정PR열림({ serviceId: 서비스, params: { testFix: { issueKey: 'DM-9' } } }, 0, 'https://github.com/o/r/pull/78', null)).toBe(true);
    expect(await 보낼것('DM-9')).toEqual([{ kind: 'COMMENT', payload: { body: '테스트 수정 PR 을 열었어요\nhttps://github.com/o/r/pull/78' } }]);
  });

  it('맡았는데 고침을 하나도 못 세웠으면(첫 실행이 지워짐) 옮긴 사람에게 이유와 함께 되돌린다', async () => {
    await pool.query(`INSERT INTO bts_issue_case (project_id, issue_key, service_id, tc_id, env, first_run) VALUES ($1, 'DM-8', $2, 'XQF-FN-006', 'qa', NULL)`, [프로젝트, 서비스]);
    const { 요청들, 기록만 } = await 테스트수정처리(이은(), 이슈('DM-8'), 옮김, 답());
    expect(요청들).toEqual([]);
    expect(기록만).toEqual(['XQF-FN-006 — 처음 실패한 실행이 없다(삭제됐거나 작성 결과로 등록해 아직 정식 실행 Fail 이 없다)']);
    expect(await 보낼것('DM-8')).toEqual([
      { kind: 'ASSIGN', payload: { assigneeId: 'u-qa' } },
      { kind: 'COMMENT', payload: { body: '테스트를 수정하지 못했어요 — 처음 실패한 실행이 삭제됐거나 그 실행에 이 테스트의 실패 기록이 없어요' } },
    ]);
  });

  it('이슈가 「테스트 수정」을 떠나면 그 이슈의 도는 줄을 놓는다 — 늦게 온 떠남 알림이라 지금 다시 그 상태면 그대로 둔다', async () => {
    await 테스트수정처리(이은(), 이슈('DM-1'), { from: 'fix', to: 'qa_review' }, 답());
    expect(await 줄('DM-1')).toEqual([expect.objectContaining({ state: 'WAIT_MERGE' })]);
    await 테스트수정처리(이은(), 이슈('DM-1', 'qa_review'), { from: 'fix', to: 'qa_review' }, 답());
    expect(await 줄('DM-1')).toEqual([expect.objectContaining({ state: 'GAVE_UP', reason: '사람이 이슈를 옮겼어요' })]);
  });
});
