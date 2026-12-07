// 게임 호환성 전체 화면 목록과 케이스가 지나는 화면을 실제 DB 로 본다. 화면이 아닌 빈 창 · 장면 첫 화면 (도메인/호환성 §3.13 "자동 선택")

import type { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { 셈하기 } from './select.js';
import { 재료읽기 } from './store.js';

const 연결 = process.env.DATABASE_URL;
const 케이스들 = ['XCG-001', 'XCG-002'];

describe.skipIf(연결 === undefined)('게임 호환성 화면 커버리지', () => {
  let pool: Pool;
  let 앱 = 0;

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
    await pool.query('DELETE FROM case_screen WHERE tc_id = ANY($1::text[])', [케이스들]);
    await pool.query('DELETE FROM test_case WHERE tc_id = ANY($1::text[])', [케이스들]);
    await pool.query('DELETE FROM screen_record WHERE service_id = $1', [앱]);
    await pool.query('DELETE FROM service WHERE id = $1', [앱]);
  });

  it('빈 창은 전체 목록에서 빼고, 케이스는 자기 장면 첫 화면과 * 틀의 뿌리가 있는 장면 첫 화면을 지난다', async () => {
    const 재료 = await 재료읽기(앱, 'XCG', 'windows');
    expect(재료.전체.map((u) => u.key)).toEqual(['game:Menu', 'game:Menu/Canvas/Book', 'game:Menu/Canvas/Book/Chapter01', 'game:Stage1', 'game:Stage2']);
    expect(재료.후보들.map((c) => [c.tcId, c.화면수])).toEqual([['XCG-001', 2], ['XCG-002', 3]]);
    const 셈 = 셈하기(재료.전체, 재료.후보들, [], 재료.fallback);
    expect(셈.coverage).toEqual({ covered: 4, total: 5, fallback: false });
    expect(셈.uncovered.map((u) => u.key)).toEqual(['game:Stage2']);
  });
});
