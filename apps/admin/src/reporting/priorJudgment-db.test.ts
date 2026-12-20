// 지난 판정 · 흔들리는 테스트 검사 — 판정 출처 넷 · 값이 모두 같은 Fail 만 · 가장 늦은 판정 · 같은 빌드 Pass (도메인/리포팅 §7 priorJudgment · flakyPassRun)
// DATABASE_URL 이 있을 때만 돈다

import { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { 판정없는실패들 } from '../authoring/decisionReads.js';
import { 실패카드 } from './failures.js';
import { 지난판정들, 흔들린Pass들 } from './priorJudgment.js';

const 연결 = process.env.DATABASE_URL;
const 활성케이스 = ['XJP-FN-001', 'XJP-FN-002'];
const 틀림 = (statement: string, expected?: unknown, actual?: unknown) => ({ statement, status: 'FAIL', ...(expected !== undefined && { expected, actual }) });

describe.skipIf(연결 === undefined)('지난 판정 · 흔들리는 테스트', () => {
  let pool: Pool;
  let 프로젝트 = 0;
  let 웹 = 0;
  let 게임 = 0;
  let 앞 = 0;
  let 지금 = 0;
  const 이번회차 = new Map<string, number[]>();
  const 요청번호 = new Map<string, number>();
  const 게임실행 = new Map<string, number>();

  async function 치우기(): Promise<void> {
    const 서비스들 = (await pool.query<{ id: string }>(`SELECT id FROM service WHERE prefix IN ('XJP', 'XJPG')`)).rows.map((r) => Number(r.id));
    const 실행들 = 'SELECT run_id FROM test_run WHERE service_id = ANY($1)';
    for (const 구문 of [
      'DELETE FROM bts_test_fix WHERE service_id = ANY($1)',
      'DELETE FROM bts_outbox WHERE service_id = ANY($1)',
      'DELETE FROM bts_issue_case WHERE service_id = ANY($1)',
      `DELETE FROM run_case_bug WHERE run_id IN (${실행들})`,
      `DELETE FROM run_item_step WHERE history_id IN (SELECT history_id FROM run_item WHERE run_id IN (${실행들}))`,
      `DELETE FROM run_item WHERE run_id IN (${실행들})`,
      'DELETE FROM test_run WHERE service_id = ANY($1)',
      'DELETE FROM compat_set WHERE service_id = ANY($1)',
      'DELETE FROM authoring_request WHERE service_id = ANY($1)',
      'DELETE FROM service_env WHERE service_id = ANY($1)',
      'DELETE FROM service WHERE id = ANY($1)',
    ]) {
      await pool.query(구문, [서비스들]);
    }
    await pool.query(`DELETE FROM project WHERE name = 'XJP 프로젝트'`);
    await pool.query('DELETE FROM test_case WHERE tc_id = ANY($1::text[])', [활성케이스]);
  }

  async function 실행(서비스: number, 빌드: string | null, 끝: string, 더: { env?: string; 호환세트?: number } = {}): Promise<number> {
    const r = await pool.query<{ run_id: string }>(
      `INSERT INTO test_run (title, triggered_by, env, status, service_id, service_name, tests_repo, base_url, kind, compat_set_id, build_no, started_at, finished_at)
       VALUES ('XJP 실행', 'xjp', $4, 'FINISHED', $1, 'XJP', '', '', CASE WHEN $5::bigint IS NULL THEN 'FN' ELSE 'COMPAT' END, $5, $2, $3, $3) RETURNING run_id`,
      [서비스, 빌드, 끝, 더.env ?? 'qa', 더.호환세트 ?? null],
    );
    return Number(r.rows[0]!.run_id);
  }

  async function 항목(runId: number, tcId: string, status: 'PASS' | 'FAIL', 확인들: object[] = [], platform = 'desktop'): Promise<number> {
    const r = await pool.query<{ history_id: string }>(
      `INSERT INTO run_item (run_id, tc_id, platform, tc_name, file_path, params, expected, param_schema, expected_schema, status, attempt, finished_at)
       SELECT $1, $2, $3, $2, '', '{}', '{}', '{}', '{}', $4, 1, finished_at FROM test_run WHERE run_id = $1 RETURNING history_id`,
      [runId, tcId, platform, status],
    );
    const h = Number(r.rows[0]!.history_id);
    if (확인들.length > 0) {
      await pool.query(`INSERT INTO run_item_step (history_id, seq, title, status, duration_ms, assertions) VALUES ($1, 1, '단계', $2, 10, $3)`, [h, status, JSON.stringify(확인들)]);
    }
    return h;
  }

  async function 지금Fail(tcId: string, 확인들: object[], platform = 'desktop'): Promise<void> {
    이번회차.set(tcId, [...(이번회차.get(tcId) ?? []), await 항목(지금, tcId, 'FAIL', 확인들, platform)]);
  }

  const 결함 = (runId: number, tcId: string, at: string) =>
    pool.query(`INSERT INTO run_case_bug (run_id, tc_id, marked_by, marked_by_name, marked_at) VALUES ($1, $2, 'xjp-a', '김판정', $3)`, [runId, tcId, at]);
  const 이슈 = (key: string, tcId: string, resolution: string, 닫힘: string, 처음: number) =>
    pool.query(`INSERT INTO bts_issue_case (project_id, issue_key, service_id, tc_id, env, first_run, closed_at, resolution) VALUES ($1, $2, $3, $4, 'qa', $5, $6, $7)`, [
      프로젝트,
      key,
      웹,
      tcId,
      처음,
      닫힘,
      resolution,
    ]);

  const 댓글 = (key: string, tcId: string, runId: number, 보냄: string) =>
    pool.query(
      `INSERT INTO bts_outbox (project_id, kind, issue_key, service_id, run_id, tc_id, env, payload, state, created_at) VALUES ($1, 'COMMENT', $2, $3, $4, $5, 'qa', '{}', 'SENT', $6)`,
      [프로젝트, key, 웹, runId, tcId, 보냄],
    );

  async function 요청(tcId: string, status: string, 칸: { params?: object; result?: object; progress?: object }): Promise<number> {
    const r = await pool.query<{ id: string }>(
      `INSERT INTO authoring_request (service_id, kind, params, requested_by, requested_by_name, status, result, progress)
       VALUES ($1, 'AUTHOR', $2, 'xjp', '요청자', $3, $4, $5) RETURNING id`,
      [웹, JSON.stringify(칸.params ?? {}), status, 칸.result === undefined ? null : JSON.stringify(칸.result), 칸.progress === undefined ? null : JSON.stringify(칸.progress)],
    );
    const id = Number(r.rows[0]!.id);
    요청번호.set(tcId, id);
    return id;
  }

  const 다름판정 = (requestId: number, tcId: string, verdict: string) =>
    pool.query(`INSERT INTO authoring_case_diff (request_id, tc_id, verdict, marked_by, marked_by_name, marked_at) VALUES ($1, $2, $3, 'xjp-c', '박판정', '2026-12-13T00:00:00Z')`, [
      requestId,
      tcId,
      verdict,
    ]);

  beforeAll(async () => {
    pool = new Pool({ connectionString: 연결 });
    await 치우기();
    프로젝트 = Number((await pool.query<{ id: string }>(`INSERT INTO project (name) VALUES ('XJP 프로젝트') RETURNING id`)).rows[0]!.id);
    await pool.query(
      `INSERT INTO bts_link (project_id, base_url, bts_project, bot_username, webhook_secret, status_map, resolution_map, updated_by)
       VALUES ($1, 'https://bts.example.com/', 'DM', 'qahub-xjp', 's', '{}', '{}', 'xjp')`,
      [프로젝트],
    );
    const 서비스 = async (prefix: string, kind: string) =>
      Number(
        (
          await pool.query<{ id: string }>(
            `INSERT INTO service (prefix, name, color, tests_repo, tests_dir, project_id, kind, game_platform)
             VALUES ($1, $1, '#223344', '', lower($1), $2, $3::text, CASE WHEN $3::text = 'GAME' THEN 'android' END) RETURNING id`,
            [prefix, 프로젝트, kind],
          )
        ).rows[0]!.id,
      );
    웹 = await 서비스('XJP', 'SCREEN');
    게임 = await 서비스('XJPG', 'GAME');
    await pool.query(`INSERT INTO service_env (service_id, env, base_url, login_id, login_password) VALUES ($1, 'qa', 'https://qa.xjp.test', 'xjp', 'pw-xjp-77')`, [웹]);
    for (const tcId of 활성케이스) {
      await pool.query(
        `INSERT INTO test_case (tc_id, name, platforms, precondition, file_path, param_schema, expected_schema)
         VALUES ($1, $1, '["desktop"]', '[]', $2, '{"type":"object","properties":{}}', '{"type":"object","properties":{}}')`,
        [tcId, `xjp/${tcId}.spec.ts`],
      );
    }

    const 옛 = await 실행(웹, null, '2026-12-05T00:00:00Z');
    앞 = await 실행(웹, null, '2026-12-10T00:00:00Z');
    지금 = await 실행(웹, null, '2026-12-15T00:00:00Z');

    const 저장 = 틀림('저장 버튼 글이 맞다', '저장', '보관');
    await 항목(앞, 'XJP-FN-001', 'FAIL', [저장]);
    await 결함(앞, 'XJP-FN-001', '2026-12-11T01:00:00Z');
    await 지금Fail('XJP-FN-001', [저장]);

    await 항목(앞, 'XJP-FN-002', 'FAIL', [저장]);
    await 결함(앞, 'XJP-FN-002', '2026-12-11T01:00:00Z');
    await 지금Fail('XJP-FN-002', [틀림('저장 버튼 글이 맞다', '저장', '삭제')]);

    await 결함(지금, 'XJP-FN-003', '2026-12-15T01:00:00Z');
    await 지금Fail('XJP-FN-003', [저장]);

    const 안내 = 틀림('안내 문구가 맞다', '저장했어요', '저장되었습니다');
    await 항목(앞, 'XJP-FN-004', 'FAIL', [{ statement: '제목이 보인다', status: 'PASS' }, 안내]);
    await 요청('XJP-FN-004', 'DONE', {
      params: { prdApply: true, screenRight: [{ runId: 앞, tcId: 'XJP-FN-004', env: 'qa', reqIds: ['XJP-R1'], byName: '이판정', at: '2026-12-12T00:00:00Z' }] },
    });
    await 지금Fail('XJP-FN-004', [안내]);

    const 금액 = 다름판정(
      await 요청('XJP-FN-005', 'DONE', { result: { specDiffers: [{ tcId: 'XJP-FN-005', statement: 'Error: 검증 실패: 금액이 맞다 (기대 "1,000원" · 화면 "1,000 원")' }] } }),
      'XJP-FN-005',
      'TEST',
    );
    await 금액;
    await 지금Fail('XJP-FN-005', [틀림('금액이 맞다', '1,000원', '1,000 원')]);

    await 다름판정(
      await 요청('XJP-FN-006', 'RUNNING', { progress: { specDiffers: [{ tcId: 'XJP-FN-006', statement: '검증 실패: 인사말이 맞다 (기대 "안녕 ********" · 화면 "안녕")', reqs: ['XJP-R1'] }] } }),
      'XJP-FN-006',
      'BUG',
    );
    await 지금Fail('XJP-FN-006', [틀림('인사말이 맞다', '안녕 pw-xjp-77', '안녕')]);

    const 여러줄 = 틀림('안내 문구가 맞다\n저장 뒤 첫 화면에서', '저장했어요', '저장되었습니다');
    const 작성다름 = async (tcId: string, statement: string, 확인: object) => {
      await 다름판정(await 요청(tcId, 'DONE', { result: { specDiffers: [{ tcId, statement }] } }), tcId, 'BUG');
      await 지금Fail(tcId, [확인]);
    };
    await 작성다름('XJP-FN-018', 'Error: 검증 실패: 안내 문구가 맞다 (기대 "저장했어요" · 화면 "저장되었습니다")', 여러줄);
    await 작성다름(
      'XJP-FN-019',
      `Error: 검증 실패: 안내 문구가 맞다 ${'가'.repeat(176)} (기대 "저장했어요" · 화면 "저장되었습니다")`,
      틀림(`안내 문구가 맞다 ${'가'.repeat(185)}`, '저장했어요', '저장되었습니다'),
    );
    await 작성다름('XJP-FN-012', '검증 실패: 안내 문구가 맞다', 여러줄);

    const 목록 = 틀림('목록이 보인다', 10, 0);
    await 항목(옛, 'XJP-FN-007', 'FAIL', [목록]);
    await 이슈('DM-7', 'XJP-FN-007', 'ENV', '2026-12-06T00:00:00Z', 옛);
    await 지금Fail('XJP-FN-007', [목록]);

    await 항목(옛, 'XJP-FN-008', 'FAIL', [목록]);
    await 이슈('DM-8', 'XJP-FN-008', 'FIXED', '2026-12-06T00:00:00Z', 옛);
    await 지금Fail('XJP-FN-008', [목록]);

    await 항목(앞, 'XJP-FN-009', 'FAIL', [목록]);
    await 결함(앞, 'XJP-FN-009', '2026-12-11T01:00:00Z');
    await 이슈('DM-9', 'XJP-FN-009', 'FLAKY', '2026-12-14T00:00:00Z', 앞);
    await 지금Fail('XJP-FN-009', [목록]);

    await 항목(앞, 'XJP-FN-010', 'FAIL', [저장]);
    await 결함(앞, 'XJP-FN-010', '2026-12-11T01:00:00Z');
    await 지금Fail('XJP-FN-010', [저장]);
    await 지금Fail('XJP-FN-010', [], 'mobile');

    await 항목(앞, 'XJP-FN-011', 'FAIL', [저장]);
    await 결함(앞, 'XJP-FN-011', '2026-12-11T01:00:00Z');
    await 결함(지금, 'XJP-FN-011', '2026-12-15T01:00:00Z');
    await 지금Fail('XJP-FN-011', [저장]);

    const 셋 = 틀림('목록이 보인다', 10, 3);
    for (const tc of ['XJP-FN-013', 'XJP-FN-014', 'XJP-FN-017']) {
      await 항목(옛, tc, 'FAIL', [목록]);
      await 항목(앞, tc, 'FAIL', [셋]);
      await 이슈(tc.replace('XJP-FN-0', 'DM-'), tc, 'SCREEN_RIGHT', '2026-12-14T00:00:00Z', 옛);
      await 지금Fail(tc, [셋]);
    }
    await 댓글('DM-14', 'XJP-FN-014', 앞, '2026-12-10T01:00:00Z');
    await 댓글('DM-17', 'XJP-FN-017', 앞, '2026-12-14T01:00:00Z');

    const 스테이지 = await 실행(웹, null, '2026-12-10T00:00:00Z', { env: 'stage' });
    await 항목(스테이지, 'XJP-FN-015', 'FAIL', [저장]);
    await 결함(스테이지, 'XJP-FN-015', '2026-12-11T01:00:00Z');
    await 지금Fail('XJP-FN-015', [저장]);
    await 항목(스테이지, 'XJP-FN-016', 'FAIL', [안내]);
    await 요청('XJP-FN-016', 'DONE', {
      params: { prdApply: true, screenRight: [{ runId: 스테이지, tcId: 'XJP-FN-016', env: 'stage', reqIds: ['XJP-R1'], byName: '이판정', at: '2026-12-12T00:00:00Z' }] },
    });
    await 지금Fail('XJP-FN-016', [안내]);

    const 빌드7 = [await 실행(게임, '7', '2026-12-01T00:00:00Z'), await 실행(게임, '7', '2026-12-02T00:00:00Z')];
    for (const r of 빌드7) await 항목(r, 'XJPG-FN-001', 'PASS', [], 'android');
    await 항목(await 실행(게임, '8', '2026-12-03T00:00:00Z'), 'XJPG-FN-002', 'PASS', [], 'android');
    const 수정실행 = await 실행(게임, '7', '2026-12-04T00:00:00Z');
    await 항목(수정실행, 'XJPG-FN-003', 'PASS', [], 'android');
    await pool.query(`INSERT INTO bts_test_fix (project_id, issue_key, service_id, tc_id, env, rerun_id, state) VALUES ($1, 'DM-90', $2, 'XJPG-FN-003', 'qa', $3, 'PASSED')`, [
      프로젝트,
      게임,
      수정실행,
    ]);
    await 항목(await 실행(게임, '7', '2026-12-05T00:00:00Z'), 'XJPG-FN-004', 'PASS', [], 'windows');
    const 세트 = await pool.query<{ id: string }>(`INSERT INTO compat_set (service_id, name, devices, created_by) VALUES ($1, 'XJPG 세트', '[]', 'xjp') RETURNING id`, [게임]);
    await 항목(await 실행(게임, '7', '2026-12-06T00:00:00Z', { 호환세트: Number(세트.rows[0]!.id) }), 'XJPG-FN-005', 'PASS', [], 'android');
    const 게임지금 = await 실행(게임, '7', '2026-12-09T00:00:00Z');
    for (const tc of ['XJPG-FN-001', 'XJPG-FN-002', 'XJPG-FN-003', 'XJPG-FN-004', 'XJPG-FN-005']) await 항목(게임지금, tc, 'FAIL', [틀림('보스가 쓰러진다')], 'android');
    const 빌드없음 = await 실행(게임, null, '2026-12-09T01:00:00Z');
    await 항목(빌드없음, 'XJPG-FN-001', 'FAIL', [], 'android');
    게임실행.set('지금', 게임지금).set('빌드7둘째', 빌드7[1]!).set('빌드없음', 빌드없음);

    await 항목(await 실행(웹, '7', '2026-12-01T00:00:00Z'), 'XJP-FN-020', 'PASS');
    const 웹빌드 = await 실행(웹, '7', '2026-12-02T00:00:00Z');
    await 항목(웹빌드, 'XJP-FN-020', 'FAIL', [저장]);
    게임실행.set('웹빌드', 웹빌드);
  });

  afterAll(async () => {
    await 치우기();
    await pool.end();
  });

  const 대상 = (tcId: string) => ({ tcId, runId: 지금, env: 'qa', historyIds: 이번회차.get(tcId)! });
  const 없음 = { runId: null, requestId: null, issueKey: null, url: null };

  it('판정 때와 확인 문장 · 기대 결과 · 화면 값이 모두 같은 Fail 만 출처마다 판정함이다', async () => {
    const 판정 = await 지난판정들(웹, [...이번회차.keys()].map(대상));
    expect(판정.get('XJP-FN-001')).toEqual({ ...없음, kind: 'BUG', runId: 앞, byName: '김판정', at: '2026-12-11T01:00:00.000Z' });
    expect(판정.get('XJP-FN-004')).toEqual({ ...없음, kind: 'SCREEN', runId: 앞, requestId: 요청번호.get('XJP-FN-004'), byName: '이판정', at: '2026-12-12T00:00:00.000Z' });
    expect(판정.get('XJP-FN-005')).toEqual({ ...없음, kind: 'TEST', requestId: 요청번호.get('XJP-FN-005'), byName: '박판정', at: '2026-12-13T00:00:00.000Z' });
    expect(판정.get('XJP-FN-006')).toEqual({ ...없음, kind: 'BUG', requestId: 요청번호.get('XJP-FN-006'), byName: '박판정', at: '2026-12-13T00:00:00.000Z' });
    expect(판정.get('XJP-FN-007')).toEqual({
      ...없음,
      kind: 'ENV',
      issueKey: 'DM-7',
      url: 'https://bts.example.com/issues/DM-7',
      byName: null,
      at: '2026-12-06T00:00:00.000Z',
    });
  });

  it('값이 하나라도 다르거나 · 이 실행의 판정뿐이거나 · 재검증으로 닫혔거나 · 확인 없이 Fail 한 디바이스가 있으면 신규 Fail 이다', async () => {
    const 판정 = await 지난판정들(웹, [...이번회차.keys()].map(대상));
    for (const tc of ['XJP-FN-002', 'XJP-FN-003', 'XJP-FN-008', 'XJP-FN-010']) expect(판정.has(tc)).toBe(false);
  });

  it('작성 때 판정은 작성이 그린 줄 그대로 비교한다(여러 줄 문장 · 200자에서 자른 오류 줄은 판정함, 값이 있는데 값 꼬리 없는 줄은 아님)', async () => {
    const 판정 = await 지난판정들(웹, [대상('XJP-FN-018'), 대상('XJP-FN-019'), 대상('XJP-FN-012')]);
    expect(판정.get('XJP-FN-018')).toMatchObject({ kind: 'BUG', requestId: 요청번호.get('XJP-FN-018') });
    expect(판정.get('XJP-FN-019')).toMatchObject({ kind: 'BUG', requestId: 요청번호.get('XJP-FN-019') });
    expect(판정.has('XJP-FN-012')).toBe(false);
  });

  it('값이 같은 판정이 여럿이면 가장 늦은 것이다', async () => {
    const 판정 = await 지난판정들(웹, [대상('XJP-FN-009')]);
    expect(판정.get('XJP-FN-009')).toMatchObject({ kind: 'FLAKY', issueKey: 'DM-9', at: '2026-12-14T00:00:00.000Z' });
  });

  it('실패 카드는 이 실행의 판정이 있으면 지난 판정을 싣지 않는다', async () => {
    const 앞판정 = (await 실패카드(지금, 1, undefined, false, 'XJP-FN-001')).items[0]!;
    expect(앞판정.judgment).toBeNull();
    expect(앞판정.priorJudgment).toMatchObject({ kind: 'BUG', runId: 앞 });
    expect(앞판정.flakyPassRun).toBeNull();
    const 둘다 = (await 실패카드(지금, 1, undefined, false, 'XJP-FN-011')).items[0]!;
    expect(둘다.judgment).toMatchObject({ kind: 'BUG' });
    expect(둘다.priorJudgment).toBeNull();
  });

  it('플랫폼 필터를 걸어도 판정함은 그 케이스의 모든 Fail 디바이스로 본다', async () => {
    const 카드 = (await 실패카드(지금, 1, 'desktop', false, 'XJP-FN-010')).items[0]!;
    expect(카드.devices.map((d) => d.platform)).toEqual(['desktop']);
    expect(카드.priorJudgment).toBeNull();
  });

  it('닫힌 이슈는 그 이슈에 올라간 실행(처음 등록 · 닫기 전에 보낸 또 Fail 댓글)의 값만 판정 때 값으로 본다', async () => {
    const 판정 = await 지난판정들(웹, [대상('XJP-FN-013'), 대상('XJP-FN-014'), 대상('XJP-FN-017')]);
    expect(판정.has('XJP-FN-013')).toBe(false);
    expect(판정.get('XJP-FN-014')).toMatchObject({ kind: 'SCREEN', issueKey: 'DM-14' });
    expect(판정.has('XJP-FN-017')).toBe(false);
  });

  it('다른 대상 서버의 실행에서 한 판정은 판정함이 아니다', async () => {
    expect([...(await 지난판정들(웹, [대상('XJP-FN-015'), 대상('XJP-FN-016')])).keys()]).toEqual([]);
  });

  it('흔들리는 테스트는 Fail 한 디바이스와 같은 플랫폼 · 케이스 실행의 Pass 만 본다', async () => {
    for (const tc of ['XJPG-FN-004', 'XJPG-FN-005']) {
      expect((await 실패카드(게임실행.get('지금')!, 1, undefined, false, tc)).items[0]!.flakyPassRun).toBeNull();
    }
  });

  it('결정 목록 실패 판정은 지난 판정과 값이 같은 Fail 을 다시 묻지 않고, 값이 다른 Fail 은 묻는다', async () => {
    expect((await 판정없는실패들(웹)).map((f) => f.tcId)).toEqual(['XJP-FN-002']);
  });

  it('게임은 같은 빌드의 다른 실행에서 Pass 한 가장 늦은 실행이 흔들리는 테스트다 · 다른 빌드 · 자동 수정 다시 실행 · 빌드 없음 · 게임 아님은 아니다', async () => {
    const 흔들림 = await 흔들린Pass들(
      게임실행.get('지금')!,
      ['XJPG-FN-001', 'XJPG-FN-002', 'XJPG-FN-003'].map((tcId) => ({ tcId, platform: 'android' })),
    );
    expect([...흔들림]).toEqual([['XJPG-FN-001', 게임실행.get('빌드7둘째')]]);
    expect((await 흔들린Pass들(게임실행.get('빌드없음')!, [{ tcId: 'XJPG-FN-001', platform: 'android' }])).size).toBe(0);
    expect((await 흔들린Pass들(게임실행.get('웹빌드')!, [{ tcId: 'XJP-FN-020', platform: 'desktop' }])).size).toBe(0);
    const 카드 = (await 실패카드(게임실행.get('지금')!, 1, undefined, false, 'XJPG-FN-001')).items[0]!;
    expect(카드.flakyPassRun).toBe(게임실행.get('빌드7둘째'));
  });
});
