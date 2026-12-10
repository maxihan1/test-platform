// 게임 실패 자동 수정 앞 절반 — 실행 끝에서 조작 실패로 세우기 · 거르기 (도메인/게임 §3.10 「실패 자동 수정」 1 · 2). PR · 반영 · 다시 실행 쪽은 gameFixPr.test.ts
// DATABASE_URL 이 있을 때만 돈다. 분배는 가짜로 바꿔 러너를 부르지 않는다

import { Pool } from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { 게임자동수정실행뒤 } from './gameFix.js';
import { 정각묶기 } from './testFixBatch.js';

vi.mock('../execution/dispatcher.js', () => ({ dispatch: vi.fn(async () => undefined) }));

const 연결 = process.env.DATABASE_URL;

const 찾지못함 = '켜진 오브젝트 중에 「공격」 이 없습니다';
const 시간초과 = '게임이 30초 안에 답하지 않았습니다';

describe.skipIf(연결 === undefined)('게임 실패 자동 수정', () => {
  let pool: Pool;
  let 서비스 = 0;
  let 이은서비스 = 0;
  let 웹서비스 = 0;
  const 프로젝트들: number[] = [];
  const 팜 = process.env.DEVICE_FARM_URL;
  const 공개 = process.env.PLATFORM_PUBLIC_URL;
  const 케이스들 = Array.from({ length: 12 }, (_, i) => `XQZ-FN-${String(i + 1).padStart(3, '0')}`);

  interface 항목 {
    tcId: string;
    status?: string;
    error?: string;
    실패확인?: string;
    절차오류?: string;
    attempt?: number;
    이름?: string;
  }

  const 실행 = async (항목들: 항목[], 옵션: { 서비스?: number; origin?: string; status?: string } = {}): Promise<number> => {
    const runId = Number(
      (
        await pool.query<{ run_id: string }>(
          `INSERT INTO test_run (title, triggered_by, status, env, service_id, service_name, tests_repo, base_url, kind, origin)
           VALUES ('XQZ 실행', 'xqz', $2, 'qa', $1, 'XQZ', '', 'https://qa.xqz.test', 'FN', $3) RETURNING run_id`,
          [옵션.서비스 ?? 서비스, 옵션.status ?? 'FINISHED', 옵션.origin ?? 'MANUAL'],
        )
      ).rows[0]!.run_id,
    );
    for (const i of 항목들) {
      const 번호 = Number(
        (
          await pool.query<{ history_id: string }>(
            `INSERT INTO run_item (run_id, tc_id, platform, attempt, tc_name, params, expected, status, duration_ms, finished_at, file_path, param_schema, expected_schema, timeout_ms, error)
             VALUES ($1, $2, 'android', $3, $6, '{}', '{}', $4, 100, now(), 'tests/xqz/a.spec.ts', '{}', '{}', 0, $5) RETURNING history_id`,
            [runId, i.tcId, i.attempt ?? 1, i.status ?? 'FAIL', i.error === undefined ? null : JSON.stringify({ message: i.error }), i.이름 ?? '검사'],
          )
        ).rows[0]!.history_id,
      );
      if (i.실패확인 !== undefined) {
        await pool.query(`INSERT INTO run_item_step (history_id, seq, title, status, duration_ms, assertions) VALUES ($1, 1, '처치한다', 'FAIL', 10, $2)`, [
          번호,
          JSON.stringify([{ statement: i.실패확인, status: 'FAIL', actual: 1, expected: 2 }]),
        ]);
      }
      if (i.절차오류 !== undefined) {
        await pool.query(`INSERT INTO run_item_step (history_id, seq, title, status, duration_ms, assertions, error) VALUES ($1, 1, '던전에 들어간다', 'FAIL', 10, '[]', $2)`, [
          번호,
          JSON.stringify({ message: i.절차오류 }),
        ]);
      }
    }
    return runId;
  };

  const 줄들 = async () =>
    (
      await pool.query<{ tc_id: string; state: string; failure: string; reason: string | null; pr_url: string | null; merge: string | null; person_why: string[]; request_id: string | null; rerun_id: string | null }>(
        'SELECT tc_id, state, failure, reason, pr_url, merge, person_why, request_id, rerun_id FROM bts_test_fix WHERE service_id = $1 ORDER BY id',
        [서비스],
      )
    ).rows;
  const 요청 = async (id: number) =>
    (await pool.query<{ params: Record<string, unknown>; requested_by: string; requested_by_name: string; kind: string; discarded_at: Date | null }>('SELECT params, requested_by, requested_by_name, kind, discarded_at FROM authoring_request WHERE id = $1', [id])).rows[0]!;

  /** 다음 정각의 묶기 — 이 애플리케이션에 선 가장 늦은 고침 요청 번호 */
  const 묶는다 = async () => {
    await 정각묶기(undefined, new Date(Date.now() + 3_600_000));
    const r = await pool.query<{ id: string | null }>('SELECT max(request_id) AS id FROM bts_test_fix WHERE service_id = $1', [서비스]);
    return r.rows[0]?.id == null ? null : Number(r.rows[0].id);
  };

  /** 조작 실패 두 건을 낸 끝난 실행을 대기열에 넣고 다음 정각에 묶어 고침 요청을 세운다 */
  const 세운다 = async (tcIds: string[] = [케이스들[0]!, 케이스들[1]!]) => {
    const runId = await 실행(tcIds.map((tcId, i) => ({ tcId, error: i % 2 === 0 ? 찾지못함 : 시간초과 })));
    await 게임자동수정실행뒤(runId);
    return { runId, 번호: (await 묶는다())! };
  };
  const 비운다 = async () => {
    await pool.query('DELETE FROM bts_test_fix WHERE service_id = ANY($1)', [[서비스, 이은서비스, 웹서비스]]);
    await pool.query(`DELETE FROM authoring_request WHERE service_id = $1 AND kind = 'MERGE'`, [서비스]);
    await pool.query('DELETE FROM authoring_request WHERE service_id = $1', [서비스]);
    await pool.query('DELETE FROM run_item WHERE run_id IN (SELECT run_id FROM test_run WHERE service_id = ANY($1))', [[서비스, 이은서비스, 웹서비스]]);
    await pool.query('DELETE FROM test_run WHERE service_id = ANY($1) AND rerun_of IS NOT NULL', [[서비스, 이은서비스, 웹서비스]]);
    await pool.query('DELETE FROM test_run WHERE service_id = ANY($1)', [[서비스, 이은서비스, 웹서비스]]);
  };

  const 서비스만들기 = async (prefix: string, 프로젝트: number, kind: string, 플랫폼: string | null) =>
    Number(
      (
        await pool.query<{ id: string }>(
          `INSERT INTO service (prefix, name, color, tests_repo, tests_dir, project_id, kind, game_platform) VALUES ($1, $1, '#112233', '', $1, $2, $3, $4) RETURNING id`,
          [prefix, 프로젝트, kind, 플랫폼],
        )
      ).rows[0]!.id,
    );

  beforeAll(async () => {
    delete process.env.PLATFORM_PUBLIC_URL;
    process.env.DEVICE_FARM_URL = 'http://farm.xqz.test';
    pool = new Pool({ connectionString: 연결 });
    const 프로젝트 = Number((await pool.query<{ id: string }>(`INSERT INTO project (name) VALUES ('XQZ 프로젝트') RETURNING id`)).rows[0]!.id);
    const 이은프로젝트 = Number((await pool.query<{ id: string }>(`INSERT INTO project (name) VALUES ('XQZ 이은 프로젝트') RETURNING id`)).rows[0]!.id);
    프로젝트들.push(프로젝트, 이은프로젝트);
    서비스 = await 서비스만들기('XQZ', 프로젝트, 'GAME', 'android');
    웹서비스 = await 서비스만들기('XQZW', 프로젝트, 'SCREEN', null);
    이은서비스 = await 서비스만들기('XQZB', 이은프로젝트, 'GAME', 'android');
    await pool.query(`INSERT INTO service_env (service_id, env, base_url) VALUES ($1, 'qa', 'https://qa.xqz.test')`, [서비스]);
    await pool.query(
      `INSERT INTO bts_link (project_id, base_url, bts_project, bot_username, webhook_secret, status_map, resolution_map, updated_by)
       VALUES ($1, 'https://bts.example.com', 'DM', 'qahub-xqz', 's', '{"TEST_FIX": "fix"}', '{}', 'xqz')`,
      [이은프로젝트],
    );
    for (const tcId of 케이스들) {
      await pool.query(
        `INSERT INTO test_case (tc_id, name, platforms, precondition, file_path, param_schema, expected_schema)
         VALUES ($1, $1, '["android"]', '[]', 'xqz/a.spec.ts', '{"type":"object","properties":{}}', '{"type":"object","properties":{}}')`,
        [tcId],
      );
    }
  });

  beforeEach(async () => {
    await 비운다();
    process.env.DEVICE_FARM_URL = 'http://farm.xqz.test';
  });

  afterAll(async () => {
    await 비운다();
    await pool.query('DELETE FROM test_case WHERE tc_id = ANY($1)', [케이스들]);
    await pool.query('DELETE FROM service_env WHERE service_id = $1', [서비스]);
    await pool.query('DELETE FROM service WHERE id = ANY($1)', [[서비스, 이은서비스, 웹서비스]]);
    await pool.end();
    if (팜 === undefined) delete process.env.DEVICE_FARM_URL;
    else process.env.DEVICE_FARM_URL = 팜;
    if (공개 !== undefined) process.env.PLATFORM_PUBLIC_URL = 공개;
  });

  it('요소를 찾지 못함 · 타임아웃만 대기열에 넣는다 — 작성은 정각 묶기가 세운다', async () => {
    const runId = await 실행([
      { tcId: 'XQZ-FN-001', error: 찾지못함 },
      { tcId: 'XQZ-FN-002', error: 시간초과 },
    ]);
    expect(await 게임자동수정실행뒤(runId)).toBe(2);
    expect(await 줄들()).toEqual([
      expect.objectContaining({ tc_id: 'XQZ-FN-001', state: 'QUEUED', request_id: null }),
      expect.objectContaining({ tc_id: 'XQZ-FN-002', state: 'QUEUED', request_id: null }),
    ]);
    expect(await 정각묶기(undefined, new Date())).toEqual([]);
  });

  it('정각 묶기가 대기 줄을 요청 하나에 담는다 — 요청자는 Agent, 케이스마다 줄이 선다', async () => {
    const { runId, 번호 } = await 세운다();
    expect(await 요청(번호)).toMatchObject({ kind: 'AUTHOR', requested_by: 'agent', requested_by_name: 'Agent' });
    expect((await 요청(번호)).params).toMatchObject({
      prdApply: true,
      testFix: {
        auto: true,
        cases: [
          { runId, tcId: 'XQZ-FN-001', env: 'qa', failure: 'notFound' },
          { runId, tcId: 'XQZ-FN-002', env: 'qa', failure: 'timeout' },
        ],
        note: '',
      },
      decision: { after: [], count: 2 },
    });
    expect(await 줄들()).toEqual([
      expect.objectContaining({ tc_id: 'XQZ-FN-001', state: 'FIXING', failure: 'notFound', request_id: String(번호) }),
      expect.objectContaining({ tc_id: 'XQZ-FN-002', state: 'FIXING', failure: 'timeout', request_id: String(번호) }),
    ]);
    expect((await pool.query('SELECT issue_key FROM bts_test_fix WHERE service_id = $1', [서비스])).rows.every((r) => r.issue_key === null)).toBe(true);
  });

  it('기대 결과 불일치가 섞인 케이스는 안 맡는다 — 확인 문장이 깨진 디바이스가 하나라도 있으면 그 케이스를 뺀다', async () => {
    const runId = await 실행([
      { tcId: 'XQZ-FN-003', error: 찾지못함, 실패확인: '처치 로그가 남는다' },
      { tcId: 'XQZ-FN-004', error: 시간초과 },
    ]);
    const 번호 = await 게임자동수정실행뒤(runId);
    expect((await 줄들()).map((r) => r.tc_id)).toEqual(['XQZ-FN-004']);
    expect(번호).not.toBeNull();
  });

  it('앞 케이스에 막힌 항목(Blocked)은 안 맡는다 — 깨진 준비 절차가 요소를 못 찾았어도 고칠 곳이 그 케이스에 없다', async () => {
    const runId = await 실행([
      { tcId: 'XQZ-FN-003', error: 찾지못함 },
      { tcId: 'XQZ-FN-004', status: 'NA', error: 'BLOCKED', 절차오류: 찾지못함 },
    ]);
    expect(await 게임자동수정실행뒤(runId)).not.toBeNull();
    expect((await 줄들()).map((r) => r.tc_id)).toEqual(['XQZ-FN-003']);
  });

  it('작전 미확인 미션은 타임아웃이어도 안 맡는다 — 질 줄 알고 넣은 미션이다', async () => {
    const runId = await 실행([
      { tcId: 'XQZ-FN-003', error: 시간초과, 이름: '작전 미확인 - 첫 맵 6웨이브를 넘겨 깬다' },
      { tcId: 'XQZ-FN-004', error: 시간초과 },
    ]);
    expect(await 게임자동수정실행뒤(runId)).not.toBeNull();
    expect((await 줄들()).map((r) => r.tc_id)).toEqual(['XQZ-FN-004']);
  });

  it('BTS 를 이은 프로젝트 · 웹 애플리케이션 · 한 건 실행 · 반복 실행 · 안 끝난 실행은 안 세운다', async () => {
    const 실패 = [{ tcId: 'XQZ-FN-001', error: 찾지못함 }];
    expect(await 게임자동수정실행뒤(await 실행(실패, { 서비스: 이은서비스 }))).toBeNull();
    expect(await 게임자동수정실행뒤(await 실행(실패, { 서비스: 웹서비스 }))).toBeNull();
    expect(await 게임자동수정실행뒤(await 실행(실패, { origin: 'SINGLE' }))).toBeNull();
    expect(await 게임자동수정실행뒤(await 실행([...실패, { tcId: 'XQZ-FN-001', error: 찾지못함, attempt: 2 }]))).toBeNull();
    expect(await 게임자동수정실행뒤(await 실행(실패, { status: 'ABORTED' }))).toBeNull();
    expect(await 줄들()).toEqual([]);
  });

  it('맡을 케이스가 상한(10)을 넘으면 하나도 안 세운다', async () => {
    const 로그 = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    expect(await 게임자동수정실행뒤(await 실행(케이스들.slice(0, 11).map((tcId) => ({ tcId, error: 시간초과 }))))).toBeNull();
    expect(로그).toHaveBeenCalledTimes(1);
    로그.mockRestore();
    expect(await 줄들()).toEqual([]);
    expect(await 게임자동수정실행뒤(await 실행(케이스들.slice(0, 10).map((tcId) => ({ tcId, error: 시간초과 }))))).not.toBeNull();
  });

  it('열린 작성이 있어도 대기열에는 넣고, 묶기는 열린 작성이 끝난 뒤 정각까지 기다린다', async () => {
    const { 번호 } = await 세운다([케이스들[0]!]);
    expect(await 게임자동수정실행뒤(await 실행([{ tcId: 'XQZ-FN-005', error: 찾지못함 }]))).toBe(1);
    expect(await 묶는다()).toBe(번호);
    expect((await 줄들()).map((r) => [r.tc_id, r.state])).toEqual([
      ['XQZ-FN-001', 'FIXING'],
      ['XQZ-FN-005', 'QUEUED'],
    ]);
    await pool.query('UPDATE authoring_request SET discarded_at = now() WHERE id = $1', [번호]);
    await pool.query(`UPDATE bts_test_fix SET state = 'GAVE_UP' WHERE service_id = $1 AND state = 'FIXING'`, [서비스]);
    // 앞 작성이 끝난 시각보다 늦은 정각이어야 한다 — 지금 시각의 정각은 삭제보다 이르다
    expect(await 정각묶기(undefined, new Date())).toEqual([]);
    const 다음 = await 묶는다();
    expect(다음).not.toBe(번호);
    expect((await 요청(다음!)).params).toMatchObject({ testFix: { auto: true, cases: [{ tcId: 'XQZ-FN-005' }] } });
  });

  it('실패 · 그만둠으로 끝난 케이스는 풀림 전까지 안 맡고, 그 뒤 모든 디바이스가 통과하면 다시 맡는다', async () => {
    await pool.query(
      `INSERT INTO bts_test_fix (project_id, service_id, tc_id, env, failure, state, updated_at)
       VALUES ($1, $2, 'XQZ-FN-001', 'qa', 'timeout', 'FAILED', now() - interval '1 hour')`,
      [프로젝트들[0], 서비스],
    );
    expect(await 게임자동수정실행뒤(await 실행([{ tcId: 'XQZ-FN-001', error: 시간초과 }]))).toBeNull();
    await 실행([{ tcId: 'XQZ-FN-001', status: 'PASS' }]);
    expect(await 게임자동수정실행뒤(await 실행([{ tcId: 'XQZ-FN-001', error: 시간초과 }]))).not.toBeNull();
  });

  it('흔들려 끝난 케이스가 연달아 둘이면 풀림 전까지 안 맡고, 한 번이면 맡는다', async () => {
    const 흔들림 = (분전: number) =>
      pool.query(
        `INSERT INTO bts_test_fix (project_id, service_id, tc_id, env, failure, state, updated_at)
         VALUES ($1, $2, 'XQZ-FN-001', 'qa', 'notFound', 'FLAKY', now() - make_interval(mins => $3))`,
        [프로젝트들[0], 서비스, 분전],
      );
    await 흔들림(120);
    await 흔들림(60);
    expect(await 게임자동수정실행뒤(await 실행([{ tcId: 'XQZ-FN-001', error: 찾지못함 }]))).toBeNull();
    await pool.query(`UPDATE bts_test_fix SET state = 'PASSED' WHERE service_id = $1 AND updated_at < now() - interval '90 minutes'`, [서비스]);
    expect(await 게임자동수정실행뒤(await 실행([{ tcId: 'XQZ-FN-001', error: 찾지못함 }]))).not.toBeNull();
  });

  it('같은 프로시저의 다른 케이스만 고친 게임 고침의 반영은 풀림이 아니고, 그 케이스를 고친 반영은 풀림이다', async () => {
    await pool.query(
      `INSERT INTO bts_test_fix (project_id, service_id, tc_id, env, failure, state, updated_at)
       VALUES ($1, $2, 'XQZ-FN-001', 'qa', 'timeout', 'GAVE_UP', now() - interval '1 hour')`,
      [프로젝트들[0], 서비스],
    );
    const 반영 = async (맡은: string[], 끝들?: { tcId: string; outcome: string }[]) => {
      const params = 맡은.length === 0 ? {} : { testFix: { auto: true, cases: 맡은.map((tcId) => ({ runId: 1, tcId, env: 'qa', failure: 'timeout' })), note: '' } };
      const result = {
        cases: ['XQZ-FN-001', 'XQZ-FN-002'].map((tcId) => ({ tcId, file: 'tests/xqz/XQZ-TP-001.spec.ts' })),
        ...(끝들 === undefined ? {} : { testFix: { cases: 끝들 } }),
      };
      const 작성 = (
        await pool.query<{ id: string }>(
          `INSERT INTO authoring_request (service_id, kind, params, requested_by, requested_by_name, status, result, discarded_at) VALUES ($1, 'AUTHOR', $2, 'agent', 'Agent', 'DONE', $3, now()) RETURNING id`,
          [서비스, JSON.stringify(params), JSON.stringify(result)],
        )
      ).rows[0]!.id;
      await pool.query(
        `INSERT INTO authoring_request (service_id, kind, params, requested_by, requested_by_name, status, source_id, finished_at) VALUES ($1, 'MERGE', '{}', 'agent', 'Agent', 'DONE', $2, now())`,
        [서비스, 작성],
      );
    };
    const 다시맡나 = async () => (await 게임자동수정실행뒤(await 실행([{ tcId: 'XQZ-FN-001', error: 시간초과 }]))) !== null;
    const 둘째고침 = { tcId: 'XQZ-FN-002', outcome: 'FIXED' };
    await 반영(['XQZ-FN-001', 'XQZ-FN-002'], [{ tcId: 'XQZ-FN-001', outcome: 'NOT_FOUND' }, 둘째고침]);
    await 반영(['XQZ-FN-002'], [둘째고침]);
    await 반영(['XQZ-FN-001', 'XQZ-FN-002'], [둘째고침]);
    await 반영(['XQZ-FN-002']);
    expect(await 다시맡나()).toBe(false);
    await 반영(['XQZ-FN-001'], [{ tcId: 'XQZ-FN-001', outcome: 'FIXED' }]);
    expect(await 다시맡나()).toBe(true);
  });

  it('테스트 고침이 아닌 작성이 그 케이스를 고쳐 반영되면 풀린다', async () => {
    await pool.query(
      `INSERT INTO bts_test_fix (project_id, service_id, tc_id, env, failure, state, updated_at)
       VALUES ($1, $2, 'XQZ-FN-001', 'qa', 'timeout', 'GAVE_UP', now() - interval '1 hour')`,
      [프로젝트들[0], 서비스],
    );
    const 작성 = (
      await pool.query<{ id: string }>(
        `INSERT INTO authoring_request (service_id, kind, params, requested_by, requested_by_name, status, result, discarded_at)
         VALUES ($1, 'AUTHOR', '{}', 'xqz', 'XQZ', 'DONE', '{"cases":[{"tcId":"XQZ-FN-001","file":"tests/xqz/XQZ-TP-001.spec.ts"}]}', now()) RETURNING id`,
        [서비스],
      )
    ).rows[0]!.id;
    await pool.query(
      `INSERT INTO authoring_request (service_id, kind, params, requested_by, requested_by_name, status, source_id, finished_at) VALUES ($1, 'MERGE', '{}', 'xqz', 'XQZ', 'DONE', $2, now())`,
      [서비스, 작성],
    );
    expect(await 게임자동수정실행뒤(await 실행([{ tcId: 'XQZ-FN-001', error: 시간초과 }]))).not.toBeNull();
  });
});
