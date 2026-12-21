// 게임 호환성 전체 화면 목록과 케이스가 지나는 화면을 실제 DB 로 본다. 화면이 아닌 빈 창 · 장면 첫 화면 · 찍힌 부분 (도메인/호환성 §3.13 "자동 선택")

import type { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { 셈하기 } from './select.js';
import { 재료읽기, 찍힌화면읽기 } from './store.js';

const 연결 = process.env.DATABASE_URL;
const 케이스들 = ['XCG-001', 'XCG-002'];

describe.skipIf(연결 === undefined)('게임 호환성 화면 커버리지', () => {
  let pool: Pool;
  let 앱 = 0;
  let 세트 = 0;
  const 실행: number[] = [];

  beforeAll(async () => {
    ({ pool } = await import('../db/index.js'));
    앱 = Number(
      (await pool.query<{ id: string }>(`INSERT INTO service (prefix, name, color, tests_repo, tests_dir) VALUES ('XCG', 'XCG', '#445566', '', 'xcg') RETURNING id`)).rows[0]?.id,
    );
    for (const tc of 케이스들) {
      await pool.query(`INSERT INTO test_case (tc_id, name, platforms, file_path, param_schema, expected_schema) VALUES ($1, $1, '["windows"]', 'tests/xcg/a.spec.ts', '{}', '{}')`, [tc]);
    }
    await pool.query(
      `INSERT INTO case_screen (tc_id, file, screen_url, name, open_urls) VALUES
         ('XCG-001', 'tests/xcg/pages/hud.page.ts', 'game:*/HudCanvas', '판화면', '{game:*/HudCanvas/Score}'),
         ('XCG-002', 'tests/xcg/pages/guide.page.ts', 'game:Menu/Canvas/Book', '가이드창', '{game:Menu/Canvas/Book/Chapter01}')`,
    );
    for (const [url, 기록] of [
      ['game:Stage1', '# scene:Stage1\n- HudCanvas [주소=HudCanvas]\n  - Text Score "0" [주소=Score]\n'],
      ['game:Stage2', '# scene:Stage2\n- Text Hint "x" [주소=Hint]\n'],
      ['game:Menu', '# scene:Menu\n- Canvas [주소=Canvas]\n'],
      ['game:Menu/Canvas/Book', '# /Canvas/Book\n- Text Title "가이드" [주소=Title]\n'],
      ['game:Menu/Canvas/Book/Chapter01', '# /Canvas/Book/Chapter01\n- Text Title "1장" [주소=/Canvas/Book/Chapter01/Title]\n'],
      ['game:Menu/WindZone', '# /WindZone\n# 연 곳: scene:Menu 의 Start\n'],
    ]) {
      await pool.query(
        `INSERT INTO screen_record (service_id, env, state, url, name, text_fp, struct_fp, record, crawled_at) VALUES ($1, 'qa', '로그아웃', $2, $2, 'a', 'b', $3, now())`,
        [앱, url, 기록],
      );
    }
  });

  afterAll(async () => {
    await pool.query('DELETE FROM compat_screen WHERE run_id = ANY($1::bigint[])', [실행]);
    await pool.query('DELETE FROM compat_run_case WHERE run_id = ANY($1::bigint[])', [실행]);
    await pool.query('DELETE FROM compat_run_device WHERE run_id = ANY($1::bigint[])', [실행]);
    await pool.query('DELETE FROM test_run WHERE service_id = $1', [앱]);
    await pool.query('DELETE FROM compat_set WHERE service_id = $1', [앱]);
    await pool.query('DELETE FROM case_screen WHERE tc_id = ANY($1::text[])', [케이스들]);
    await pool.query('DELETE FROM test_case WHERE tc_id = ANY($1::text[])', [케이스들]);
    await pool.query('DELETE FROM screen_record WHERE service_id = $1', [앱]);
    await pool.query('DELETE FROM service WHERE id = $1', [앱]);
  });

  it('빈 창은 전체 목록에서 빼고, 케이스는 자기 장면 첫 화면과 * 틀의 뿌리가 한 장면에만 있는 장면 첫 화면을 지난다. 게임 여는 주소는 세지 않는다', async () => {
    const 재료 = await 재료읽기(앱, 'XCG', 'windows');
    expect(재료.전체.map((u) => u.key)).toEqual(['game:Menu', 'game:Menu/Canvas/Book', 'game:Menu/Canvas/Book/Chapter01', 'game:Stage1', 'game:Stage2']);
    expect(재료.후보들.map((c) => [c.tcId, c.화면수, c.키])).toEqual([
      ['XCG-001', 2, ['game:*/HudCanvas']],
      ['XCG-002', 2, ['game:Menu/Canvas/Book', 'game:Menu']],
    ]);
    const 셈 = 셈하기(재료.전체, 재료.후보들, [], 재료.fallback);
    expect(셈.coverage).toEqual({ covered: 3, captured: 0, total: 5, fallback: false });
    expect(셈.uncovered.map((u) => u.key)).toEqual(['game:Menu/Canvas/Book/Chapter01', 'game:Stage2']);
  });

  it('찍힌 화면은 점검을 마친 가장 최근 실행 하나에서 점검을 마친 줄의 화면 키다. 화면 모름은 빼고, 앞선실행을 주면 그보다 앞 실행만 본다', async () => {
    세트 = Number((await pool.query<{ id: string }>(`INSERT INTO compat_set (service_id, name, devices, one_per_model, created_by) VALUES ($1, 'XCG 세트', '[]', true, 'xcg') RETURNING id`, [앱])).rows[0]?.id);
    // 각 실행: [점검 상태 seq, 케이스, check_state, 화면 키들]
    const 실행들: [number, string, string, string[]][][] = [
      [[1, 'XCG-001', 'done', ['game:*/HudCanvas']], [1, 'XCG-002', 'done', ['game:Menu/Canvas/Book/Chapter01']]],
      [[1, 'XCG-001', 'missing', []], [1, 'XCG-002', 'done', ['game:Stage2', 'unknown:XCG-002#1']], [2, 'XCG-002', 'failed', ['game:Menu']]],
    ];
    for (const 줄들 of 실행들) {
      const runId = Number((await pool.query<{ run_id: string }>(
        `INSERT INTO test_run (title, service_id, service_name, tests_repo, triggered_by, env, base_url, status, kind, compat_set_id)
         VALUES ('XCG 세트', $1, 'XCG', '', 'xcg', 'qa', 'https://qa.example.com', 'FINISHED', 'COMPAT', $2) RETURNING run_id`,
        [앱, 세트],
      )).rows[0]?.run_id);
      실행.push(runId);
      for (const seq of new Set(줄들.map(([q]) => q))) await pool.query(`INSERT INTO compat_run_device (run_id, seq, serial, model, name, state) VALUES ($1, $2, 'XCG1', 'PC', 'PC', 'DONE')`, [runId, seq]);
      for (const [seq, tc, 점검, 키들] of 줄들) {
        const id = (await pool.query<{ id: string }>(
          `INSERT INTO compat_run_case (run_id, seq, tc_id, tc_name, picked, file_path, timeout_ms, check_state) VALUES ($1, $2, $3, $3, 'AUTO', 'x', 1000, $4) RETURNING id`,
          [runId, seq, tc, 점검],
        )).rows[0]?.id;
        for (const k of 키들) {
          await pool.query(`INSERT INTO compat_screen (case_run_id, run_id, seq, screen_key, at, before, status) VALUES ($1, $2, $3, $4, now(), 'game key', 'skipped')`, [id, runId, seq, k]);
        }
      }
    }
    const 케이스 = ['XCG-001', 'XCG-002'];
    expect(Object.fromEntries(await 찍힌화면읽기(앱, 'android', 케이스))).toEqual({ 'XCG-001': ['game:*/HudCanvas'], 'XCG-002': ['game:Stage2'] });
    expect(Object.fromEntries(await 찍힌화면읽기(앱, 'android', 케이스, 실행[1]))).toEqual({ 'XCG-001': ['game:*/HudCanvas'], 'XCG-002': ['game:Menu/Canvas/Book/Chapter01'] });
    // PC 는 결정 19 연결 규칙 전에 시작한 실행만 뺀다. 실행 번호가 아니라 시작한 때라 신규 설치한 서버의 실행은 빠지지 않는다
    expect(Object.fromEntries(await 찍힌화면읽기(앱, 'windows', 케이스))).toEqual({ 'XCG-001': ['game:*/HudCanvas'], 'XCG-002': ['game:Stage2'] });
    await pool.query("UPDATE test_run SET started_at = '2026-12-08T09:00:00Z' WHERE run_id = $1", [실행[1]]);
    expect(Object.fromEntries(await 찍힌화면읽기(앱, 'windows', 케이스))).toEqual({ 'XCG-001': ['game:*/HudCanvas'], 'XCG-002': ['game:Menu/Canvas/Book/Chapter01'] });
  });
});
