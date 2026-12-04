// 실행 조회 Fail 줄의 작성 중 실행 집계가 그 케이스가 든 가장 최근 완료 작성에서 오는지 본다 (도메인/실행 §7 items[].authoringTrial)
// DATABASE_URL 이 있을 때만 돈다

import { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { RawItem } from './runItemRow.js';
import { 작성때들 } from './runItemFailure.js';

const 연결 = process.env.DATABASE_URL;
const 요청자 = 'xit-maker';

describe.skipIf(연결 === undefined)('작성 중 실행 집계', () => {
  let pool: Pool;
  let 서비스: number;
  const 번호: Record<string, number> = {};

  async function 작성하나(이름: string, status: string, cases: unknown, 지움 = false): Promise<void> {
    const r = await pool.query<{ id: string }>(
      `INSERT INTO authoring_request (service_id, kind, params, requested_by, requested_by_name, status, result, discarded_at)
       VALUES ($1, 'AUTHOR', '{}', $2, 'XIT 작성자', $3, $4, $5) RETURNING id`,
      [서비스, 요청자, status, JSON.stringify({ trials: { rounds: 3, cases } }), 지움 ? new Date() : null],
    );
    번호[이름] = Number(r.rows[0]!.id);
  }

  const 줄 = (tc_id: string, status: string): RawItem => ({ tc_id, status, finished_at: new Date() }) as unknown as RawItem;
  const 시도 = (runs: number, pass: number, last: string) => ({ runs, pass, fail: runs - pass, blocked: 0, skipped: 0, mismatch: 0, last });

  beforeAll(async () => {
    pool = new Pool({ connectionString: 연결 });
    const s = await pool.query<{ id: string }>(
      `INSERT INTO service (prefix, name, color, tests_repo, tests_dir)
            VALUES ('XIT', 'XIT 작성 중 실행 검사용', '#3A5FCD', 'https://github.com/acme/xit', 'xit')
       ON CONFLICT (prefix) DO UPDATE SET is_active = true
         RETURNING id`,
    );
    서비스 = Number(s.rows[0]!.id);
    await pool.query('DELETE FROM authoring_request WHERE service_id = $1', [서비스]);
    await 작성하나('앞', 'DONE', { 'XIT-001': 시도(4, 2, 'pass'), 'XIT-003': 시도(2, 2, 'pass') });
    await 작성하나('뒤', 'DONE', { 'XIT-001': 시도(6, 3, 'mismatch') });
    await 작성하나('지운', 'DONE', { 'XIT-001': 시도(9, 9, 'pass') }, true);
    await 작성하나('도는', 'RUNNING', { 'XIT-001': 시도(1, 1, 'pass') });
    await 작성하나('어긋난', 'DONE', { 'XIT-002': { runs: '3', pass: 1, fail: 2, blocked: 0, last: 'pass' } });
  });

  afterAll(async () => {
    await pool.query('DELETE FROM authoring_request WHERE service_id = $1', [서비스]);
    await pool.query('DELETE FROM service WHERE id = $1', [서비스]);
    await pool.end();
  });

  it('가장 최근 완료 작성의 값을 싣는다 — 삭제한 작성 · 진행 중인 작성은 안 본다', async () => {
    const 답 = await 작성때들(pool, [줄('XIT-001', 'FAIL')]);
    expect(답.get('XIT-001')).toEqual({ requestId: 번호['뒤'], runs: 6, pass: 3, fail: 3, blocked: 0, last: 'mismatch' });
  });

  it('Fail 줄의 케이스만 묻는다 — Pass 줄의 케이스는 작성 기록이 있어도 없다', async () => {
    const 답 = await 작성때들(pool, [줄('XIT-003', 'PASS')]);
    expect(답.size).toBe(0);
  });

  it('형태가 어긋난 값은 싣지 않는다', async () => {
    const 답 = await 작성때들(pool, [줄('XIT-002', 'FAIL')]);
    expect(답.has('XIT-002')).toBe(false);
  });
});
