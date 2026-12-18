// BTS 「테스트 수정」 바퀴 뒤 절반 — 반영 뒤 다시 실행 · 통과면 닫기 · 아니면 「QA 검토」로 되돌리기 · 단계마다 이슈 다시 읽기 · 60초 점검 (도메인/BTS 「테스트 수정 바퀴」 4 · 5 · 6)
// DATABASE_URL 이 있을 때만 돈다. 분배는 가짜로 바꿔 러너를 부르지 않는다

import { Pool } from 'pg';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import type { 부르기함수 } from './client.js';
import { 실패등록 } from './failReport.js';
import { 자동반영실패 } from './testFixMerge.js';
import { 다시실행걸기, 테스트수정반영뒤, 테스트수정실행뒤 } from './testFixRerun.js';
import { 테스트수정점검 } from './testFixSweep.js';

vi.mock('../execution/dispatcher.js', () => ({ dispatch: vi.fn(async () => undefined) }));

const 연결 = process.env.DATABASE_URL;

describe.skipIf(연결 === undefined)('Issue Bunker 테스트 수정 다시 실행 · 끝', () => {
  let pool: Pool;
  let 프로젝트 = 0;
  let 서비스 = 0;
  const 팜 = process.env.DEVICE_FARM_URL;
  const 앞공개 = process.env.PLATFORM_PUBLIC_URL;
  const 공개 = 'https://commander.xqr.test';

  /** 이슈 상태 · 해결 상태 목록을 주는 가짜 Issue Bunker */
  const 답 = (상태 = 'fix', 코드 = 200): 부르기함수 => async (_자리, _method, 경로) => {
    if (경로 === '/api/v1/resolutions') return { status: 200, json: { data: [{ id: 'r-fixed', name: 'Fixed' }, { id: 'r-test', name: '테스트 문제' }] } };
    return 코드 === 200 ? { status: 200, json: { data: { currentStateKey: 상태 } } } : { status: 코드, json: null };
  };

  const 실행넣기 = async (항목: { tcId: string; platform: string; status: string; device?: string }[], 상태 = 'FINISHED') => {
    const runId = Number(
      (
        await pool.query<{ run_id: string }>(
          `INSERT INTO test_run (title, triggered_by, status, env, service_id, service_name, tests_repo, base_url)
           VALUES ('XQR 실행', 'xqr', $2, 'qa', $1, 'XQR', '', 'https://qa.xqr.test') RETURNING run_id`,
          [서비스, 상태],
        )
      ).rows[0]!.run_id,
    );
    for (const i of 항목) {
      await pool.query(
        `INSERT INTO run_item (run_id, tc_id, platform, tc_name, params, expected, status, duration_ms, finished_at, file_path, param_schema, expected_schema, timeout_ms, device)
         VALUES ($1, $2, $3, '검사', '{}', '{}', $4, 100, now(), 'tests/xqr/a.spec.ts', '{}', '{}', 300000, $5)`,
        [runId, i.tcId, i.platform, i.status, i.device === undefined ? null : JSON.stringify({ serial: i.device })],
      );
    }
    return runId;
  };

  /** 고침 작성 · (반영) · 바퀴 줄 · 짝 줄 — 줄 번호를 돌려준다 */
  const 바퀴 = async (key: string, tcId: string, 실패실행: number, 끝: { 반영?: boolean; 작성상태?: string; pr?: string | null; merge?: string } = {}) => {
    const pr = 끝.pr === undefined ? `https://github.com/o/r/pull/${tcId.slice(-3)}` : 끝.pr;
    const 뿌리 = Number(
      (
        await pool.query<{ id: string }>(
          `INSERT INTO authoring_request (service_id, kind, params, requested_by, requested_by_name, status, pr_url, stop_reason, stopped_by)
           VALUES ($1, 'AUTHOR', $2, 'bts', $3, $4, $5, $6, $7) RETURNING id`,
          [서비스, { prdApply: true, testFix: { issueKey: key, cases: [], note: '' } }, `Issue Bunker ${key}`, 끝.작성상태 ?? 'DONE', pr,
            끝.작성상태 === 'STOPPED' ? 'USER' : null, 끝.작성상태 === 'STOPPED' ? 'xqr' : null],
        )
      ).rows[0]!.id,
    );
    if (끝.반영 === true) {
      await pool.query(`INSERT INTO authoring_request (service_id, kind, source_id, params, requested_by, requested_by_name, status) VALUES ($1, 'MERGE', $2, '{}', 'bts', 'Issue Bunker', 'DONE')`, [서비스, 뿌리]);
    }
    await pool.query(`INSERT INTO bts_issue_case (project_id, issue_key, service_id, tc_id, env, first_run) VALUES ($1, $2, $3, $4, 'qa', $5)`, [프로젝트, key, 서비스, tcId, 실패실행]);
    return Number(
      (
        await pool.query<{ id: string }>(
          `INSERT INTO bts_test_fix (project_id, issue_key, service_id, tc_id, env, failed_run, moved_by, moved_by_id, request_id, pr_url, merge, state)
           VALUES ($1, $2, $3, $4, 'qa', $5, 'QA 김', 'u-qa', $6, $7, $8, $9) RETURNING id`,
          [프로젝트, key, 서비스, tcId, 실패실행, 뿌리, pr, 끝.merge ?? null, pr === null ? 'FIXING' : 'WAIT_MERGE'],
        )
      ).rows[0]!.id,
    );
  };
  const 줄 = async (id: number) =>
    (await pool.query<{ state: string; reason: string | null; rerun_id: string | null }>('SELECT state, reason, rerun_id FROM bts_test_fix WHERE id = $1', [id])).rows[0]!;
  const 보낼것 = async (key: string) =>
    (await pool.query<{ kind: string; payload: Record<string, unknown> }>('SELECT kind, payload FROM bts_outbox WHERE project_id = $1 AND issue_key = $2 ORDER BY id', [프로젝트, key])).rows;
  const 되돌림 = (까닭: string) => [
    { kind: 'TRANSITION', payload: { toStatusKey: 'qa_review' } },
    { kind: 'ASSIGN', payload: { assigneeId: 'u-qa' } },
    { kind: 'COMMENT', payload: { body: 까닭 } },
  ];

  beforeAll(async () => {
    process.env.PLATFORM_PUBLIC_URL = 공개;
    pool = new Pool({ connectionString: 연결 });
    프로젝트 = Number((await pool.query<{ id: string }>(`INSERT INTO project (name) VALUES ('XQR 프로젝트') RETURNING id`)).rows[0]!.id);
    서비스 = Number(
      (await pool.query<{ id: string }>(`INSERT INTO service (prefix, name, color, tests_repo, tests_dir, project_id) VALUES ('XQR', 'XQR 마켓', '#112233', '', 'xqr', $1) RETURNING id`, [프로젝트]))
        .rows[0]!.id,
    );
    await pool.query(`INSERT INTO service_env (service_id, env, base_url) VALUES ($1, 'qa', 'https://qa.xqr.test')`, [서비스]);
    for (const tcId of ['XQR-FN-001', 'XQR-FN-002', 'XQR-FN-008', 'XQR-FN-012', 'XQR-FN-021', 'XQR-FN-022']) {
      await pool.query(
        `INSERT INTO test_case (tc_id, name, platforms, precondition, file_path, param_schema, expected_schema)
         VALUES ($1, $1, '["desktop","mobile"]', '[]', 'xqr/a.spec.ts', '{"type":"object","properties":{}}', '{"type":"object","properties":{}}')`,
        [tcId],
      );
    }
    await pool.query(
      `INSERT INTO bts_link (project_id, base_url, bts_project, bot_username, webhook_secret, status_map, resolution_map, updated_by)
       VALUES ($1, 'https://bts.example.com', 'DM', 'qahub-xqr', 's', '{"TEST_FIX": "fix", "QA_REVIEW": "qa_review", "CLOSED": "closed"}', '{"TEST_PROBLEM": "테스트 문제"}', 'xqr')`,
      [프로젝트],
    );
  });

  afterEach(() => {
    if (팜 === undefined) delete process.env.DEVICE_FARM_URL;
    else process.env.DEVICE_FARM_URL = 팜;
  });

  afterAll(async () => {
    // bts_test_fix · bts_outbox · bts_issue_case 는 service 와, bts_link 는 project 와 같이 지워진다. 남은 애플리케이션이 없는 project 는 트리거가 지운다
    await pool.query(`DELETE FROM authoring_request WHERE service_id = $1 AND kind = 'MERGE'`, [서비스]);
    await pool.query('DELETE FROM authoring_request WHERE service_id = $1', [서비스]);
    await pool.query('DELETE FROM run_item WHERE run_id IN (SELECT run_id FROM test_run WHERE service_id = $1)', [서비스]);
    await pool.query('DELETE FROM run_exec WHERE run_id IN (SELECT run_id FROM test_run WHERE service_id = $1 AND rerun_of IS NOT NULL)', [서비스]);
    await pool.query('DELETE FROM test_run WHERE service_id = $1 AND rerun_of IS NOT NULL', [서비스]);
    await pool.query('DELETE FROM run_exec WHERE run_id IN (SELECT run_id FROM test_run WHERE service_id = $1)', [서비스]);
    await pool.query('DELETE FROM test_run WHERE service_id = $1', [서비스]);
    await pool.query(
      `DELETE FROM test_case WHERE tc_id IN ('XQR-FN-001', 'XQR-FN-002', 'XQR-FN-008', 'XQR-FN-012', 'XQR-FN-021', 'XQR-FN-022', 'XQR-FN-031', 'XQR-FN-032', 'XQR-FN-033', 'XQR-FN-034', 'XQR-FN-041', 'XQR-FN-042', 'XQR-FN-043')`,
    );
    await pool.query('DELETE FROM service_env WHERE service_id = $1', [서비스]);
    await pool.query('DELETE FROM service WHERE id = $1', [서비스]);
    await pool.end();
    if (앞공개 === undefined) delete process.env.PLATFORM_PUBLIC_URL;
    else process.env.PLATFORM_PUBLIC_URL = 앞공개;
  });

  it('케이스 목록 갱신이 완료된 뒤에 다시 실행한다 — 갱신 중에는 60초 점검도 시작하지 않고, 실행은 갱신된 입력 칸을 쓴다', async () => {
    const 실패 = await 실행넣기([{ tcId: 'XQR-FN-021', platform: 'desktop', status: 'FAIL' }]);
    const id = await 바퀴('DM-21', 'XQR-FN-021', 실패, { 반영: true });
    const 뿌리 = Number((await pool.query<{ request_id: string }>('SELECT request_id FROM bts_test_fix WHERE id = $1', [id])).rows[0]!.request_id);
    let 갱신완료 = (): void => undefined;
    const 뒤 = 테스트수정반영뒤(뿌리, 답(), new Promise<void>((r) => (갱신완료 = r)));
    await 테스트수정점검(답());
    expect((await 줄(id)).state).toBe('WAIT_MERGE');
    const 칸 = '{"type":"object","properties":{"user2Id":{"type":"string","default":"둘째"}}}';
    await pool.query('UPDATE test_case SET param_schema = $2 WHERE tc_id = $1', ['XQR-FN-021', 칸]);
    갱신완료();
    await 뒤;
    const 걸린 = await 줄(id);
    expect(걸린.state).toBe('RERUNNING');
    expect((await pool.query('SELECT param_schema FROM run_item WHERE run_id = $1', [걸린.rerun_id])).rows[0]).toEqual({ param_schema: JSON.parse(칸) });
  });

  it('60초 점검이 먼저 시작했어도 이슈를 읽는 사이 케이스 목록 갱신이 시작되면 다시 실행하지 않고 갱신 뒤로 미룬다', async () => {
    const 실패 = await 실행넣기([{ tcId: 'XQR-FN-022', platform: 'desktop', status: 'FAIL' }]);
    const id = await 바퀴('DM-22', 'XQR-FN-022', 실패, { 반영: true });
    const 뿌리 = Number((await pool.query<{ request_id: string }>('SELECT request_id FROM bts_test_fix WHERE id = $1', [id])).rows[0]!.request_id);
    let 갱신완료 = (): void => undefined;
    let 뒤: Promise<void> | undefined;
    const 읽는사이갱신: 부르기함수 = (...인자) => {
      뒤 ??= 테스트수정반영뒤(뿌리, 답(), new Promise<void>((r) => (갱신완료 = r)));
      return 답()(...인자);
    };
    await 다시실행걸기(id, 읽는사이갱신);
    expect((await 줄(id)).state).toBe('WAIT_MERGE');
    갱신완료();
    await 뒤;
    expect((await 줄(id)).state).toBe('RERUNNING');
  });

  it('반영이 끝나면 처음 실패한 실행에 붙여 실패 디바이스와 통과 디바이스를 실제 폰으로 다시 돌리고, 다 통과하면 「닫힘 · 테스트 문제」로 닫는다', async () => {
    process.env.DEVICE_FARM_URL = 'http://farm.xqr.test';
    const 실패 = await 실행넣기([
      { tcId: 'XQR-FN-001', platform: 'mobile', status: 'FAIL', device: 'R3CX' },
      { tcId: 'XQR-FN-001', platform: 'desktop', status: 'PASS' },
    ]);
    const id = await 바퀴('DM-1', 'XQR-FN-001', 실패, { 반영: true });
    await 다시실행걸기(id, 답());
    const 걸린 = await 줄(id);
    expect(걸린.state).toBe('RERUNNING');
    const 다시 = Number(걸린.rerun_id);
    expect(
      (await pool.query('SELECT origin, rerun_of, triggered_by, triggered_by_name FROM test_run WHERE run_id = $1', [다시])).rows[0],
    ).toEqual({ origin: 'SINGLE', rerun_of: String(실패), triggered_by: 'bts', triggered_by_name: 'Issue Bunker DM-1' });
    expect((await pool.query('SELECT platform FROM run_item WHERE run_id = $1 ORDER BY platform', [다시])).rows.map((r) => r.platform)).toEqual(['desktop', 'mobile']);
    // 다시 와도 실행은 하나다
    await 다시실행걸기(id, 답());
    expect((await pool.query('SELECT 1 FROM test_run WHERE rerun_of = $1', [실패])).rowCount).toBe(1);

    await pool.query(`UPDATE run_item SET status = 'PASS', finished_at = now(), device = CASE WHEN platform = 'mobile' THEN '{"serial": "R3CX"}'::jsonb END WHERE run_id = $1`, [다시]);
    await pool.query(`UPDATE test_run SET status = 'FINISHED' WHERE run_id = $1`, [다시]);
  });

  it('통과 판정 전에 이슈를 다시 읽어 「테스트 수정」일 때만 닫는다 — 못 닿으면 다음 점검에서, 닫으면 짝 줄을 테스트 문제로', async () => {
    const id = Number((await pool.query<{ id: string }>(`SELECT id FROM bts_test_fix WHERE issue_key = 'DM-1' AND project_id = $1`, [프로젝트])).rows[0]!.id);
    const 붙은 = (await pool.query<{ rerun_of: string }>('SELECT rerun_of FROM test_run WHERE run_id = $1', [(await 줄(id)).rerun_id])).rows[0]!.rerun_of;
    await 테스트수정점검(답('fix', 503));
    expect((await 줄(id)).state).toBe('RERUNNING');
    await 테스트수정점검(답());
    expect((await 줄(id)).state).toBe('PASSED');
    expect(await 보낼것('DM-1')).toEqual([
      { kind: 'TRANSITION', payload: { toStatusKey: 'closed', resolutionId: 'r-test', comment: `실제 디바이스 · PC 에서 통과했어요 · RUN ${붙은}\n${공개}/#/runs/${붙은}` } },
    ]);
    expect((await pool.query(`SELECT closed_at IS NOT NULL AS closed, resolution FROM bts_issue_case WHERE issue_key = 'DM-1' AND project_id = $1`, [프로젝트])).rows[0]).toEqual({
      closed: true,
      resolution: 'TEST_PROBLEM',
    });
  });

  it('다시 실행이 실패하면 「QA 검토」로 옮기고 옮긴 사람에게 돌려준다 · 사람이 이슈를 옮겼으면 아무것도 안 보낸다', async () => {
    const 실패 = await 실행넣기([{ tcId: 'XQR-FN-002', platform: 'desktop', status: 'FAIL' }]);
    const id = await 바퀴('DM-2', 'XQR-FN-002', 실패, { 반영: true });
    await 다시실행걸기(id, 답());
    const 다시 = Number((await 줄(id)).rerun_id);
    await pool.query(`UPDATE run_item SET status = 'FAIL', finished_at = now() WHERE run_id = $1`, [다시]);
    await pool.query(`UPDATE test_run SET status = 'FINISHED' WHERE run_id = $1`, [다시]);
    // 바퀴의 다시 실행은 실행 끝 실패 등록이 건너뛴다 — 열린 이슈에 「또 실패」 댓글이 되돌리기 댓글과 같이 달리지 않게
    expect(await 실패등록(다시, 0)).toBe(0);
    await 테스트수정실행뒤(다시, 답());
    // 한 건 실행은 결과 화면이 없어 붙은 실행 번호 · 화면으로 알린다
    const 까닭 = `PC 에서 통과하지 못했어요 · RUN ${String(실패)}\n${공개}/#/runs/${String(실패)}`;
    expect(await 줄(id)).toMatchObject({ state: 'FAILED', reason: 까닭 });
    expect(await 보낼것('DM-2')).toEqual(되돌림(까닭));

    const 옮김 = await 바퀴('DM-3', 'XQR-FN-003', 실패, { 반영: true });
    await 다시실행걸기(옮김, 답('qa_review'));
    expect(await 줄(옮김)).toMatchObject({ state: 'GAVE_UP', reason: '사람이 이슈를 옮겼어요', rerun_id: null });
    expect(await 보낼것('DM-3')).toEqual([]);
  });

  it('다시 실행이 준비 실패로 끝나면 「테스트 데이터 준비에 실패해」 까닭과 준비 실패 까닭 한 줄로 되돌린다', async () => {
    const 실패 = await 실행넣기([{ tcId: 'XQR-FN-012', platform: 'desktop', status: 'FAIL' }]);
    const id = await 바퀴('DM-12', 'XQR-FN-012', 실패, { 반영: true });
    await 다시실행걸기(id, 답());
    const 다시 = Number((await 줄(id)).rerun_id);
    await pool.query(`UPDATE run_item SET status = 'NA', error = '{"message":"PREP_FAILED"}', finished_at = now() WHERE run_id = $1`, [다시]);
    await pool.query(`UPDATE test_run SET status = 'PREP_FAILED', prep_note = 'HTTP 503 · seed down' WHERE run_id = $1`, [다시]);
    await 테스트수정실행뒤(다시, 답());
    const 까닭 = '테스트 데이터 준비에 실패해 확인하지 못했어요. 수정한 테스트는 반영됐어요 — 준비가 되면 그 테스트를 다시 실행해 주세요\nHTTP 503 · seed down';
    expect(await 줄(id)).toMatchObject({ state: 'FAILED', reason: 까닭 });
    expect(await 보낼것('DM-12')).toEqual(되돌림(까닭));
  });

  it('한 건 실행에서 실패해 올린 이슈도 다시 실행을 건다 — 한 건에는 붙일 수 없어 붙을 곳은 실행 쪽이 고른다', async () => {
    const 부모 = await 실행넣기([{ tcId: 'XQR-FN-008', platform: 'desktop', status: 'PASS' }]);
    const 한건 = await 실행넣기([{ tcId: 'XQR-FN-008', platform: 'desktop', status: 'FAIL' }]);
    await pool.query(`UPDATE test_run SET origin = 'SINGLE', rerun_of = $2 WHERE run_id = $1`, [한건, 부모]);
    const id = await 바퀴('DM-8', 'XQR-FN-008', 한건, { 반영: true });
    await 다시실행걸기(id, 답());
    const 걸린 = await 줄(id);
    expect(걸린.state).toBe('RERUNNING');
    expect((await pool.query('SELECT origin FROM test_run WHERE run_id = $1', [걸린.rerun_id])).rows[0]).toEqual({ origin: 'SINGLE' });
  });

  it('반영 전이면 기다리고, 실제 폰이 필요한데 디바이스 팜이 없으면 실행 없이 되돌린다', async () => {
    delete process.env.DEVICE_FARM_URL;
    const 실패 = await 실행넣기([{ tcId: 'XQR-FN-004', platform: 'mobile', status: 'FAIL', device: 'R3CX' }]);
    const id = await 바퀴('DM-4', 'XQR-FN-004', 실패);
    await 다시실행걸기(id, 답());
    expect((await 줄(id)).state).toBe('WAIT_MERGE');
    await pool.query(
      `INSERT INTO authoring_request (service_id, kind, source_id, params, requested_by, requested_by_name, status) SELECT $1, 'MERGE', request_id, '{}', 'bts', 'Issue Bunker', 'DONE' FROM bts_test_fix WHERE id = $2`,
      [서비스, id],
    );
    await 테스트수정점검(답());
    expect(await 줄(id)).toMatchObject({ state: 'FAILED', reason: '실제 디바이스를 할당하지 못해 확인하지 못했어요', rerun_id: null });
    expect(await 보낼것('DM-4')).toEqual(되돌림('실제 디바이스를 할당하지 못해 확인하지 못했어요'));
  });

  it('고침 작성이 실패 · 멈춤 · PR 없이 끝나면 점검이 되돌린다 · 자동 반영이 실패하면 사람 확인 댓글', async () => {
    const 실패 = await 실행넣기([{ tcId: 'XQR-FN-005', platform: 'desktop', status: 'FAIL' }]);
    const 깨짐 = await 바퀴('DM-5', 'XQR-FN-005', 실패, { 작성상태: 'FAILED', pr: null });
    await 테스트수정점검(답());
    expect(await 줄(깨짐)).toMatchObject({ state: 'FAILED', reason: '테스트 수정 작성이 실패했어요' });
    expect(await 보낼것('DM-5')).toEqual(되돌림('테스트 수정 작성이 실패했어요'));
    const 없음 = await 바퀴('DM-6', 'XQR-FN-006', 실패, { pr: null });
    await 테스트수정점검(답());
    expect(await 줄(없음)).toMatchObject({ state: 'FAILED', reason: '수정할 곳을 찾지 못했어요' });

    const 자동 = await 바퀴('DM-7', 'XQR-FN-007', 실패, { merge: 'AUTO' });
    const 뿌리 = Number((await pool.query<{ request_id: string }>('SELECT request_id FROM bts_test_fix WHERE id = $1', [자동])).rows[0]!.request_id);
    await 자동반영실패(뿌리);
    await 자동반영실패(뿌리);
    expect(await 보낼것('DM-7')).toEqual([{ kind: 'COMMENT', payload: { body: '사람 확인이 필요해요 — 자동 반영이 실패했어요\nhttps://github.com/o/r/pull/007' } }]);
    expect((await 줄(자동)).state).toBe('WAIT_MERGE');
  });

  it('한 이슈에 테스트가 둘이면 먼저 통과한 줄은 기다리고 마지막 줄이 한 번 닫는다', async () => {
    const 실패 = await 실행넣기([
      { tcId: 'XQR-FN-009', platform: 'desktop', status: 'FAIL' },
      { tcId: 'XQR-FN-010', platform: 'desktop', status: 'FAIL' },
    ]);
    const 앞 = await 바퀴('DM-9', 'XQR-FN-009', 실패, { 반영: true });
    await pool.query(`INSERT INTO bts_issue_case (project_id, issue_key, service_id, tc_id, env, first_run) VALUES ($1, 'DM-9', $2, 'XQR-FN-010', 'qa', $3)`, [프로젝트, 서비스, 실패]);
    const 뒤 = Number(
      (
        await pool.query<{ id: string }>(
          `INSERT INTO bts_test_fix (project_id, issue_key, service_id, tc_id, env, failed_run, moved_by_id, request_id, state)
           SELECT project_id, issue_key, service_id, 'XQR-FN-010', env, failed_run, moved_by_id, request_id, 'WAIT_MERGE' FROM bts_test_fix WHERE id = $1 RETURNING id`,
          [앞],
        )
      ).rows[0]!.id,
    );
    const 통과실행 = async (id: number, tcId: string) => {
      const run = await 실행넣기([{ tcId, platform: 'desktop', status: 'PASS' }]);
      await pool.query(`UPDATE bts_test_fix SET state = 'RERUNNING', rerun_id = $2 WHERE id = $1`, [id, run]);
      return run;
    };
    const 앞실행 = await 통과실행(앞, 'XQR-FN-009');
    const 뒤실행 = await 통과실행(뒤, 'XQR-FN-010');
    await 테스트수정실행뒤(앞실행, 답());
    expect((await 줄(앞)).state).toBe('PASSED');
    expect(await 보낼것('DM-9')).toEqual([]);
    await 테스트수정실행뒤(뒤실행, 답());
    expect((await 줄(뒤)).state).toBe('PASSED');
    expect(await 보낼것('DM-9')).toEqual([
      { kind: 'TRANSITION', payload: { toStatusKey: 'closed', resolutionId: 'r-test', comment: `PC 에서 통과했어요 · RUN ${String(뒤실행)}\n${공개}/#/runs/${String(뒤실행)}` } },
    ]);
    expect((await pool.query(`SELECT count(*)::int AS n FROM bts_issue_case WHERE issue_key = 'DM-9' AND project_id = $1 AND closed_at IS NULL`, [프로젝트])).rows[0]).toEqual({ n: 0 });
  });

  it('같은 작성에서 반영된 같은 프로시저의 줄은 실행 하나로 같이 걸고, 끝 판정 전에 이슈를 읽어 사람이 옮긴 이슈의 줄만 놓는다', async () => {
    for (const [k, tcId] of ['XQR-FN-031', 'XQR-FN-032', 'XQR-FN-033'].entries()) {
      await pool.query(
        `INSERT INTO test_case (tc_id, name, platforms, precondition, file_path, param_schema, expected_schema, proc_id, proc_seq, proc_name)
         VALUES ($1, $1, '["desktop"]', '[]', 'xqr/XQR-TP-001.spec.ts', '{"type":"object","properties":{}}', '{"type":"object","properties":{}}', 'XQR-TP-001', $2, '주문')`,
        [tcId, k + 1],
      );
    }
    await pool.query(
      `INSERT INTO test_case (tc_id, name, platforms, precondition, file_path, param_schema, expected_schema)
       VALUES ('XQR-FN-034', 'XQR-FN-034', '["desktop"]', '[]', 'xqr/b.spec.ts', '{"type":"object","properties":{}}', '{"type":"object","properties":{}}')`,
    );
    const 실패 = await 실행넣기([
      { tcId: 'XQR-FN-031', platform: 'desktop', status: 'FAIL' },
      { tcId: 'XQR-FN-032', platform: 'desktop', status: 'FAIL' },
      { tcId: 'XQR-FN-033', platform: 'desktop', status: 'PASS' },
      { tcId: 'XQR-FN-034', platform: 'desktop', status: 'FAIL' },
    ]);
    const 앞 = await 바퀴('DM-31', 'XQR-FN-031', 실패, { 반영: true });
    const 같은작성 = async (key: string, tcId: string) => {
      await pool.query(`INSERT INTO bts_issue_case (project_id, issue_key, service_id, tc_id, env, first_run) VALUES ($1, $2, $3, $4, 'qa', $5)`, [프로젝트, key, 서비스, tcId, 실패]);
      return Number(
        (
          await pool.query<{ id: string }>(
            `INSERT INTO bts_test_fix (project_id, issue_key, service_id, tc_id, env, failed_run, moved_by_id, request_id, pr_url, state)
             SELECT project_id, $2, service_id, $3, env, failed_run, moved_by_id, request_id, pr_url, 'WAIT_MERGE' FROM bts_test_fix WHERE id = $1 RETURNING id`,
            [앞, key, tcId],
          )
        ).rows[0]!.id,
      );
    };
    const 뒤 = await 같은작성('DM-32', 'XQR-FN-032');
    const 따로 = await 같은작성('DM-34', 'XQR-FN-034');

    await 다시실행걸기(뒤, 답());
    const 다시 = (await 줄(뒤)).rerun_id;
    expect(다시).not.toBeNull();
    expect(await 줄(앞)).toMatchObject({ state: 'RERUNNING', rerun_id: 다시 });
    expect(await 줄(따로)).toMatchObject({ state: 'WAIT_MERGE', rerun_id: null });
    expect((await pool.query('SELECT origin, rerun_of, triggered_by_name FROM test_run WHERE run_id = $1', [다시])).rows[0]).toEqual({
      origin: 'SINGLE',
      rerun_of: String(실패),
      triggered_by_name: 'Issue Bunker DM-31 외 1건',
    });
    expect((await pool.query('SELECT tc_id FROM run_item WHERE run_id = $1 ORDER BY tc_id', [다시])).rows.map((r) => r.tc_id)).toEqual(['XQR-FN-031', 'XQR-FN-032', 'XQR-FN-033']);
    await 다시실행걸기(앞, 답());
    await 다시실행걸기(따로, 답());
    const 따로실행 = (await 줄(따로)).rerun_id;
    expect(따로실행).not.toBeNull();
    expect(따로실행).not.toBe(다시);
    expect((await pool.query('SELECT triggered_by_name FROM test_run WHERE run_id = $1', [따로실행])).rows[0]).toEqual({ triggered_by_name: 'Issue Bunker DM-34' });
    expect((await pool.query('SELECT count(*)::int AS n FROM test_run WHERE rerun_of = $1', [실패])).rows[0]).toEqual({ n: 2 });

    await pool.query(`UPDATE run_item SET status = CASE WHEN tc_id = 'XQR-FN-033' THEN 'FAIL' ELSE 'PASS' END, finished_at = now() WHERE run_id = $1`, [다시]);
    await pool.query(`UPDATE test_run SET status = 'FINISHED' WHERE run_id = $1`, [다시]);
    const 옮긴답: 부르기함수 = async (자리, method, 경로) => (경로.includes('DM-32') ? 답('qa_review') : 답())(자리, method, 경로);
    await 테스트수정실행뒤(Number(다시), 옮긴답);
    expect((await 줄(앞)).state).toBe('PASSED');
    expect(await 보낼것('DM-31')).toEqual([
      {
        kind: 'TRANSITION',
        payload: {
          toStatusKey: 'closed',
          resolutionId: 'r-test',
          comment: `PC 에서 통과했어요 · RUN ${String(실패)}\n${공개}/#/runs/${String(실패)}\n같은 프로시저의 다른 테스트 1건은 통과하지 못했어요 — XQR-FN-033`,
        },
      },
    ]);
    expect(await 줄(뒤)).toMatchObject({ state: 'GAVE_UP', reason: '사람이 이슈를 옮겼어요' });
    expect(await 보낼것('DM-32')).toEqual([]);
  });

  it('함께 차지한 줄의 실행 재료가 없어 되돌리면 같은 이슈의 다른 줄은 그만둬져 실행에 넣지 않는다', async () => {
    for (const [k, tcId] of ['XQR-FN-041', 'XQR-FN-042', 'XQR-FN-043'].entries()) {
      await pool.query(
        `INSERT INTO test_case (tc_id, name, platforms, precondition, file_path, param_schema, expected_schema, proc_id, proc_seq, proc_name)
         VALUES ($1, $1, '["desktop"]', '[]', 'xqr/XQR-TP-002.spec.ts', '{"type":"object","properties":{}}', '{"type":"object","properties":{}}', 'XQR-TP-002', $2, '결제')`,
        [tcId, k + 1],
      );
    }
    const 실패 = await 실행넣기([
      { tcId: 'XQR-FN-041', platform: 'desktop', status: 'FAIL' },
      { tcId: 'XQR-FN-042', platform: 'desktop', status: 'PASS' },
      { tcId: 'XQR-FN-043', platform: 'desktop', status: 'FAIL' },
    ]);
    const 앞 = await 바퀴('DM-41', 'XQR-FN-041', 실패, { 반영: true });
    const 같은작성 = async (key: string, tcId: string) =>
      Number(
        (
          await pool.query<{ id: string }>(
            `INSERT INTO bts_test_fix (project_id, issue_key, service_id, tc_id, env, failed_run, moved_by_id, request_id, pr_url, state)
             SELECT project_id, $2, service_id, $3, env, failed_run, moved_by_id, request_id, pr_url, 'WAIT_MERGE' FROM bts_test_fix WHERE id = $1 RETURNING id`,
            [앞, key, tcId],
          )
        ).rows[0]!.id,
      );
    const 재료없음 = await 같은작성('DM-41', 'XQR-FN-042');
    const 다른이슈 = await 같은작성('DM-43', 'XQR-FN-043');
    await pool.query(`INSERT INTO bts_issue_case (project_id, issue_key, service_id, tc_id, env, first_run) VALUES ($1, 'DM-43', $2, 'XQR-FN-043', 'qa', $3)`, [프로젝트, 서비스, 실패]);

    await 다시실행걸기(앞, 답());
    expect(await 줄(재료없음)).toMatchObject({ state: 'FAILED', reason: '처음 실패한 실행이 삭제돼 다시 실행하지 못했어요', rerun_id: null });
    expect(await 줄(앞)).toMatchObject({ state: 'GAVE_UP', reason: '같은 이슈의 다른 테스트를 되돌렸어요', rerun_id: null });
    const 다시 = (await 줄(다른이슈)).rerun_id;
    expect((await 줄(다른이슈)).state).toBe('RERUNNING');
    expect((await pool.query('SELECT triggered_by_name FROM test_run WHERE run_id = $1', [다시])).rows[0]).toEqual({ triggered_by_name: 'Issue Bunker DM-43' });
  });

  it('판정 전에 Issue Bunker 에 못 닿아 넘긴 줄은 점검이 다시 판정해 반영을 세운다 — 반영을 한 번 세운 사슬은 다시 판정하지 않는다', async () => {
    const 실패 = await 실행넣기([{ tcId: 'XQR-FN-011', platform: 'desktop', status: 'FAIL' }]);
    const id = await 바퀴('DM-11', 'XQR-FN-011', 실패);
    const 뿌리 = (await pool.query<{ request_id: string }>('SELECT request_id FROM bts_test_fix WHERE id = $1', [id])).rows[0]!.request_id;
    await pool.query(`UPDATE authoring_request SET result = $2 WHERE id = $1`, [뿌리, { testFix: { summary: '', reruns: 3, autoMerge: true, held: [] } }]);
    await 테스트수정점검(답());
    const 머지 = async () => (await pool.query(`SELECT requested_by FROM authoring_request WHERE kind = 'MERGE' AND source_id = $1`, [뿌리])).rows;
    expect(await 머지()).toEqual([{ requested_by: 'bts' }]);
    await pool.query(`UPDATE bts_test_fix SET merge = NULL WHERE id = $1`, [id]);
    await 테스트수정점검(답());
    expect(await 머지()).toHaveLength(1);
  });
});
