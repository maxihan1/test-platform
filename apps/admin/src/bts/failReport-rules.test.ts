// 실패 → Issue Bunker 등록 규칙. 환경 문제로 닫힌 이슈에 이어 적기 · 꼬리표 근거 (도메인/BTS "버그 바퀴" 결정 32 · 33)
// DATABASE_URL 이 있을 때만 돈다

import { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { 실패카드 } from '../reporting/failures.js';
import { 실패등록 } from './failReport.js';

const 연결 = process.env.DATABASE_URL;
const 확인 = { statement: 'XBH 가입 버튼 문구가 맞다', status: 'FAIL', expected: '가입', actual: '가입하기' };
const 다름줄 = '검증 실패: XBH 가입 버튼 문구가 맞다 (기대 "가입" · 화면 "가입하기")';

describe.skipIf(연결 === undefined)('실패 등록 규칙', () => {
  let pool: Pool;
  let 프로젝트 = 0;
  let 서비스 = 0;
  let 차례 = 0;

  async function 실행(tcId: string, 값: object = 확인, 붙는실행: number | null = null): Promise<number> {
    차례++;
    const r = await pool.query<{ run_id: string }>(
      `INSERT INTO test_run (title, triggered_by, env, status, service_id, service_name, tests_repo, base_url, kind, build_no, started_at, finished_at, origin, rerun_of)
       VALUES ($1, 'xbh', 'qa', 'FINISHED', $2, 'XBH 마켓', '', '', 'FN', 'abc1234-202612200900',
               now() - interval '1 day' + $3 * interval '1 minute', now() - interval '1 day' + $3 * interval '1 minute' + interval '30 seconds', $4, $5)
       RETURNING run_id`,
      [`XBH 실행 ${String(차례)}`, 서비스, 차례, 붙는실행 === null ? 'MANUAL' : 'SINGLE', 붙는실행],
    );
    const runId = Number(r.rows[0]!.run_id);
    const h = await pool.query<{ history_id: string }>(
      `INSERT INTO run_item (run_id, tc_id, platform, attempt, tc_name, file_path, timeout_ms, precondition, params, expected,
                             param_schema, expected_schema, status, duration_ms, finished_at)
       VALUES ($1, $2, 'desktop', 1, $3, 'xbh/a.spec.ts', 300000, '[]', '{}', '{}', '{}', '{}', 'FAIL', 100, now()) RETURNING history_id`,
      [runId, tcId, `${tcId} 가입 버튼`],
    );
    await pool.query(`INSERT INTO run_item_step (history_id, seq, title, status, duration_ms, assertions) VALUES ($1, 1, '가입 화면을 연다', 'FAIL', 10, $2)`, [
      h.rows[0]!.history_id,
      JSON.stringify([값]),
    ]);
    return runId;
  }

  const 마지막줄 = async () =>
    (
      await pool.query<{ kind: string; issue_key: string | null; payload: Record<string, unknown> }>(
        'SELECT kind, issue_key, payload FROM bts_outbox WHERE service_id = $1 ORDER BY id DESC LIMIT 1',
        [서비스],
      )
    ).rows[0]!;

  const 닫힌짝 = (tcId: string, key: string, resolution: string, firstRun: number | null = null) =>
    pool.query(
      `INSERT INTO bts_issue_case (project_id, issue_key, service_id, tc_id, env, closed_at, resolution, first_run) VALUES ($1, $2, $3, $4, 'qa', now(), $5, $6)`,
      [프로젝트, key, 서비스, tcId, resolution, firstRun],
    );

  const 작성 = (result: object, 삭제 = false) =>
    pool.query<{ id: string }>(
      `INSERT INTO authoring_request (service_id, kind, params, requested_by, requested_by_name, status, result, finished_at, discarded_at)
       VALUES ($1, 'AUTHOR', '{}', 'xbh', 'xbh', 'DONE', $2, now(), CASE WHEN $3 THEN now() END) RETURNING id`,
      [서비스, JSON.stringify(result), 삭제],
    );

  beforeAll(async () => {
    pool = new Pool({ connectionString: 연결 });
    프로젝트 = Number((await pool.query<{ id: string }>(`INSERT INTO project (name) VALUES ('XBH 프로젝트') RETURNING id`)).rows[0]!.id);
    서비스 = Number(
      (
        await pool.query<{ id: string }>(
          `INSERT INTO service (prefix, name, color, tests_repo, tests_dir, project_id) VALUES ('XBH', 'XBH 마켓', '#112233', '', 'xbh', $1) RETURNING id`,
          [프로젝트],
        )
      ).rows[0]!.id,
    );
    await pool.query(
      `INSERT INTO bts_link (project_id, base_url, bts_project, bot_username, webhook_secret, status_map, resolution_map, updated_by)
       VALUES ($1, 'https://bts.example.com', 'DH', 'qahub-xbh', 's', '{}', '{}', 'xbh')`,
      [프로젝트],
    );
  });

  afterAll(async () => {
    // bts_outbox · bts_issue_case 는 service 와, bts_link 는 project 와 같이 지워진다
    const 실행들 = 'SELECT run_id FROM test_run WHERE service_id = $1';
    await pool.query(`DELETE FROM run_case_bug WHERE run_id IN (${실행들})`, [서비스]);
    await pool.query(`DELETE FROM run_item WHERE run_id IN (${실행들})`, [서비스]);
    await pool.query('DELETE FROM test_run WHERE service_id = $1', [서비스]);
    await pool.query('DELETE FROM authoring_request WHERE service_id = $1', [서비스]);
    await pool.query('DELETE FROM service WHERE id = $1', [서비스]);
    await pool.end();
  });

  it('환경 문제로 닫힌 이슈는 다음 Fail 을 신규 등록 없이 그 이슈 댓글로 이어 적는다 · 카드는 그 이슈의 환경 문제다', async () => {
    await 닫힌짝('XBH-001', 'DH-1', 'ENV');
    const runId = await 실행('XBH-001');
    expect(await 실패등록(runId)).toBe(1);
    const 줄 = await 마지막줄();
    expect(줄).toMatchObject({ kind: 'COMMENT', issue_key: 'DH-1' });
    expect((줄.payload.body as string).split('\n')[1]).toBe('환경 문제로 닫힌 이슈라 신규 이슈를 만들지 않고 이 이슈에 이어 적었습니다');
    expect((await 실패카드(runId, 1)).items[0]!.bts).toEqual({
      issueKey: 'DH-1',
      url: 'https://bts.example.com/issues/DH-1',
      state: 'SENT',
      reason: null,
      resolution: 'ENV',
    });
  });

  it('환경 문제로 닫힌 뒤 그 케이스를 수정한 작성이 반영되면 다음 Fail 은 신규로 등록한다', async () => {
    const 앞 = await 작성({ cases: [{ tcId: 'XBH-001' }] });
    await pool.query(
      `INSERT INTO authoring_request (service_id, kind, source_id, params, requested_by, requested_by_name, status, finished_at)
       VALUES ($1, 'MERGE', $2, '{}', 'xbh', 'xbh', 'DONE', now() + interval '1 minute')`,
      [서비스, 앞.rows[0]!.id],
    );
    expect(await 실패등록(await 실행('XBH-001'))).toBe(1);
    expect(await 마지막줄()).toMatchObject({ kind: 'CREATE', issue_key: null });
  });

  it('값이 다른 Fail 은 작성 때 기획서와 다름으로 알린 줄과 값이 같을 때만 결함 가능성 높음이다 · 값이 다르거나 삭제한 작성 요청이면 테스트 문제 같음', async () => {
    await 작성({ specDiffers: [{ tcId: 'XBH-002', statement: 다름줄 }, { tcId: 'XBH-004', statement: 다름줄 }] });
    await 작성({ specDiffers: [{ tcId: 'XBH-003', statement: 다름줄 }] }, true);
    const 꼬리표 = async (tcId: string, 값?: object) => {
      expect(await 실패등록(await 실행(tcId, 값))).toBe(1);
      return (await 마지막줄()).payload.labels;
    };
    expect(await 꼬리표('XBH-002')).toEqual(['QA Hub', '결함 가능성 높음']);
    expect(await 꼬리표('XBH-003')).toEqual(['QA Hub', '테스트 문제 같음']);
    expect(await 꼬리표('XBH-004', { ...확인, actual: '회원가입' })).toEqual(['QA Hub', '테스트 문제 같음']);
  });

  it('지난 판정이 결함이면 결함 가능성 높음 · 테스트 문제로 닫혔으면 작성 때 기획서와 다름이 있어도 테스트 문제 같음이다', async () => {
    const 결함실행 = await 실행('XBH-006');
    await pool.query(`INSERT INTO run_case_bug (run_id, tc_id, marked_by, marked_by_name) VALUES ($1, 'XBH-006', 'xbh-a', '김판정')`, [결함실행]);
    expect(await 실패등록(await 실행('XBH-006'))).toBe(1);
    expect((await 마지막줄()).payload.labels).toEqual(['QA Hub', '결함 가능성 높음']);

    await 닫힌짝('XBH-007', 'DH-7', 'TEST_PROBLEM', await 실행('XBH-007'));
    await 작성({ specDiffers: [{ tcId: 'XBH-007', statement: 다름줄 }] });
    expect(await 실패등록(await 실행('XBH-007'))).toBe(1);
    expect(await 마지막줄()).toMatchObject({ kind: 'CREATE', payload: { labels: ['QA Hub', '테스트 문제 같음'] } });
  });

  it('카드가 서는 실행에서 사람이 [결함]으로 판정한 케이스를 한 건 실행으로 다시 실행해 또 Fail 하면 댓글의 꼬리표도 결함 가능성 높음이다', async () => {
    const 부모 = await 실행('XBH-009');
    await pool.query(`INSERT INTO bts_issue_case (project_id, issue_key, service_id, tc_id, env) VALUES ($1, 'DH-9', $2, 'XBH-009', 'qa')`, [프로젝트, 서비스]);
    await pool.query(`INSERT INTO run_case_bug (run_id, tc_id, marked_by, marked_by_name) VALUES ($1, 'XBH-009', 'xbh-a', '김판정')`, [부모]);
    expect(await 실패등록(await 실행('XBH-009', 확인, 부모))).toBe(1);
    const 줄 = await 마지막줄();
    expect(줄).toMatchObject({ kind: 'COMMENT', issue_key: 'DH-9' });
    expect((줄.payload.body as string).split('\n')).toContain('꼬리표: 결함 가능성 높음');
  });

  it('이슈 본문의 실행 결과 고리 바로 위에 짝지은 해결 상태마다 닫으면 할 일을 적고, 짝이 빈 해결 상태는 줄이 없다', async () => {
    await pool.query('UPDATE bts_link SET resolution_map = $2, status_map = $3 WHERE project_id = $1', [
      프로젝트,
      JSON.stringify({ SCREEN_RIGHT: '화면이 맞음', TEST_PROBLEM: '', FLAKY: '흔들림', ENV: '환경 문제', DUPLICATE: 'Duplicate' }),
      JSON.stringify({ QA_REVIEW: 'qa_review', DEV_REQUEST: 'dev_request' }),
    ]);
    const 앞주소 = process.env.PLATFORM_PUBLIC_URL;
    process.env.PLATFORM_PUBLIC_URL = 'https://qa.example.com';
    try {
      expect(await 실패등록(await 실행('XBH-008'))).toBe(1);
    } finally {
      if (앞주소 === undefined) delete process.env.PLATFORM_PUBLIC_URL;
      else process.env.PLATFORM_PUBLIC_URL = 앞주소;
    }
    const 글 = (await 마지막줄()).payload.description as string;
    expect(글.slice(글.indexOf('\n### 닫을 때')).replace(/\/#\/runs\/\d+\/items\/\d+$/, '')).toBe(
      [
        '',
        '### 닫을 때',
        '- 화면이 맞음: 기획서와 테스트를 지금 화면에 맞춰 수정합니다. 대기열에 넣고 정각에 묶어 작성합니다',
        '- 흔들림: 다음 Fail 부터 이슈를 등록하지 않습니다. 이 케이스를 수정한 작성이 반영되면 다시 등록합니다',
        '- 환경 문제: 다음 Fail 은 신규 이슈를 만들지 않고 이 이슈에 댓글로 이어 적습니다',
        '- Duplicate: 기록만 남깁니다. 다음 Fail 은 신규 이슈로 등록합니다',
        '- 화면이 맞음은 닫기 전에 남긴 댓글을 수정 방향으로 읽습니다',
        '- 제품 결함이면 닫지 않고 개발 요청 단계로 옮깁니다',
        '',
        'Test Commander 실행 결과 — https://qa.example.com',
      ].join('\n'),
    );
  });
});
