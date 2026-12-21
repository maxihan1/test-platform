// 계정 보류 — GET /api/prd 의 held · 이어 작성 판정 · 역할 계정 비밀번호 가리기 (도메인/작성 §7 「표준 기획서 통로」 · §3.6 「★ 역할별 계정」)

import Fastify, { type FastifyInstance } from 'fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { type 판, 판차리기 } from '../authoring/continue-fixture.js';
import { 보류읽기 } from './held.js';
import prdRoutes from './routes.js';
import { 테스트비밀번호들 } from './store.js';

const 연결 = process.env.DATABASE_URL;
const 다덮은셈 = { total: 3, cased: 3, held: 0, excluded: {}, missing: [], later: [] };
const 준비셈 = { total: 3, cased: 2, held: 0, excluded: { '준비 경로 없음': 1 }, missing: [], later: [] };
const 관리자비밀번호 = 'adm-pw-5512';
const 일반비밀번호 = 'pw-7731';

describe.skipIf(연결 === undefined)('PRD 보류 칸', () => {
  let 판: 판;
  let app: FastifyInstance;

  const q = async <T extends object>(sql: string, 값: unknown[] = []) => {
    const { pool } = await import('../db/index.js');
    return pool.query<T & Record<string, unknown>>(sql, 값);
  };
  const 보류넣기 = async (줄: [string, string][]) => {
    for (const [req, role] of 줄) await q('INSERT INTO req_hold (service_id, req_id, role) VALUES ($1, $2, $3)', [판.서비스, req, role]);
  };
  const 계정넣기 = (계정: object[], 운영 = false) =>
    q('UPDATE service_env SET role_accounts = $2, is_prod = $3 WHERE service_id = $1', [판.서비스, JSON.stringify(계정), 운영]);
  const 준비넣기 = async (줄: [string, string][]) => {
    for (const [req, need] of 줄) await q('INSERT INTO req_prep_need (service_id, req_id, need) VALUES ($1, $2, $3)', [판.서비스, req, need]);
  };
  const 가이드저장 = (version: number) =>
    q(`INSERT INTO service_guide_version (service_id, version, saved_by, saved_by_name) VALUES ($1, $2, 'xhc', '검사')`, [판.서비스, version]);
  const 치우기 = async () => {
    await q('DELETE FROM req_hold WHERE service_id = $1', [판.서비스]);
    await q('DELETE FROM req_prep_need WHERE service_id = $1', [판.서비스]);
    await q('DELETE FROM service_guide_version WHERE service_id = $1', [판.서비스]);
    await q('DELETE FROM req_case WHERE service_id = $1', [판.서비스]);
    await q("DELETE FROM test_case WHERE tc_id = 'XHC-FN-001'");
    await q('DELETE FROM authoring_asset WHERE request_id IN (SELECT id FROM authoring_request WHERE service_id = $1)', [판.서비스]);
    await q('DELETE FROM authoring_request WHERE service_id = $1', [판.서비스]);
  };

  beforeAll(async () => {
    판 = await 판차리기('XHC');
    await q(
      `INSERT INTO prd_version (service_id, version, items, last_no, source, saved_by, saved_by_name)
       VALUES ($1, 1, $2, 3, 'PERSON', 'xhc', '검사')`,
      [판.서비스, JSON.stringify(['XHC-REQ-001', 'XHC-REQ-002', 'XHC-REQ-003'].map((reqId) => ({ reqId, feature: 'f', text: reqId, basis: [], status: 'CONFIRMED' })))],
    );
    app = Fastify();
    await app.register(prdRoutes, { prefix: '/api' });
    await app.ready();
  });

  beforeEach(async () => {
    await 치우기();
    await 계정넣기([{ role: '관리자', loginId: 'admin', loginPassword: 관리자비밀번호 }, { role: '판매자', loginId: 'seller', loginPassword: '' }]);
  });

  afterAll(async () => {
    await app.close();
    await 치우기();
    await q('DELETE FROM prd_version WHERE service_id = $1', [판.서비스]);
    await 판.닫기();
  });

  it('현재 버전에 있는 보류 번호만 싣고 역할마다 건수와 계정을 넣었는지 알린다 — 판에 없는 번호는 안 든다', async () => {
    await 보류넣기([['XHC-REQ-001', '관리자'], ['XHC-REQ-002', '관리자'], ['XHC-REQ-002', '판매자'], ['XHC-REQ-003', '일반 회원'], ['XHC-REQ-009', '관리자']]);
    expect(await 보류읽기(판.서비스)).toEqual({
      reqs: { 'XHC-REQ-001': ['관리자'], 'XHC-REQ-002': ['관리자', '판매자'], 'XHC-REQ-003': ['일반 회원'] },
      roles: [
        { role: '관리자', count: 2, registered: true },
        { role: '일반 회원', count: 1, registered: true },
        { role: '판매자', count: 1, registered: false },
      ],
      continueFrom: null,
      prep: { reqs: {}, guideSaved: false },
    });
  });

  it('운영 서버 줄의 계정은 등록으로 안 센다', async () => {
    await 보류넣기([['XHC-REQ-001', '관리자'], ['XHC-REQ-003', '일반 회원']]);
    await 계정넣기([{ role: '관리자', loginId: 'admin', loginPassword: 관리자비밀번호 }], true);
    expect((await 보류읽기(판.서비스)).roles).toEqual([
      { role: '관리자', count: 1, registered: false },
      { role: '일반 회원', count: 1, registered: false },
    ]);
  });

  it('테스트가 생긴 번호는 빠진다 — 비활성 케이스는 테스트로 안 센다', async () => {
    await 보류넣기([['XHC-REQ-001', '관리자'], ['XHC-REQ-002', '관리자']]);
    await q(
      `INSERT INTO test_case (tc_id, name, file_path, param_schema, expected_schema, is_active)
       VALUES ('XHC-FN-001', '검사', 'tests/xhc/a.spec.ts', '{}', '{}', true)`,
    );
    await q("INSERT INTO req_case (service_id, req_id, tc_id, axis) VALUES ($1, 'XHC-REQ-001', 'XHC-FN-001', '정상')", [판.서비스]);
    expect((await 보류읽기(판.서비스)).reqs).toEqual({ 'XHC-REQ-002': ['관리자'] });
    await q("UPDATE test_case SET is_active = false WHERE tc_id = 'XHC-FN-001'");
    expect(Object.keys((await 보류읽기(판.서비스)).reqs)).toEqual(['XHC-REQ-001', 'XHC-REQ-002']);
  });

  it('continueFrom 은 이어 작성이 막지 않는 가장 최근 대조 뿌리다 — 계정을 넣은 역할의 번호가 없으면 null', async () => {
    const 옛 = await 판.원본({ coverage: 다덮은셈, compare: true });
    const 새 = await 판.원본({ coverage: 다덮은셈, compare: true });
    await 판.원본({ coverage: 다덮은셈, compare: true, params: { prdApply: true } });
    await 보류넣기([['XHC-REQ-002', '판매자']]);
    expect((await 보류읽기(판.서비스)).continueFrom).toBe(null);
    await 보류넣기([['XHC-REQ-001', '관리자']]);
    expect((await 보류읽기(판.서비스)).continueFrom).toBe(새.뿌리);
    expect(새.뿌리).toBeGreaterThan(옛.뿌리);
  });

  it('남은 것이 없는 셈이어도 계정을 넣은 보류가 있으면 이어 작성할 수 있다 — 없으면 NOTHING_LEFT', async () => {
    const { 뿌리 } = await 판.원본({ coverage: 다덮은셈, compare: true });
    expect((await 판.상세(뿌리)).canContinue).toBe(false);
    await 보류넣기([['XHC-REQ-002', '판매자']]);
    expect((await 판.상세(뿌리)).canContinue).toBe(false);
    await 보류넣기([['XHC-REQ-001', '관리자']]);
    expect((await 판.상세(뿌리)).canContinue).toBe(true);
  });

  it('계정을 넣은 줄이 뿌리의 대상 서버 줄이 아니면 이어 작성이 안 열린다 — 에이전트는 뿌리 줄 계정만 받는다', async () => {
    await 계정넣기([]);
    await q(
      `INSERT INTO service_env (service_id, env, base_url, login_id, login_password, role_accounts)
       VALUES ($1, 'dev', 'https://dev.xhc.test', 'u', 'pw-dev-4410', $2)`,
      [판.서비스, JSON.stringify([{ role: '관리자', loginId: 'admin', loginPassword: 관리자비밀번호 }])],
    );
    try {
      const { 뿌리 } = await 판.원본({ coverage: 다덮은셈, compare: true });
      await 보류넣기([['XHC-REQ-001', '관리자']]);
      const 응답 = await 보류읽기(판.서비스);
      expect(응답.roles).toEqual([{ role: '관리자', count: 1, registered: true }]);
      expect(응답.continueFrom).toBe(null);
      expect((await 판.상세(뿌리)).canContinue).toBe(false);
    } finally {
      await q(`DELETE FROM service_env WHERE service_id = $1 AND env = 'dev'`, [판.서비스]);
    }
  });

  it('웹 정방향 뿌리는 일반 회원 계정이 있는 첫 줄로, Android 앱은 앱 줄 계정으로 이어 작성이 열린다 — 앱 줄이 없으면 안 열린다', async () => {
    const { 뿌리 } = await 판.원본({ coverage: 다덮은셈 });
    await 보류넣기([['XHC-REQ-001', '관리자']]);
    expect((await 판.상세(뿌리)).canContinue).toBe(true);
    expect((await 보류읽기(판.서비스)).continueFrom).toBe(뿌리);
    await q(`UPDATE service SET kind = 'APP' WHERE id = $1`, [판.서비스]);
    try {
      expect((await 판.상세(뿌리)).canContinue).toBe(false);
      expect((await 보류읽기(판.서비스)).continueFrom).toBe(null);
      await q(`UPDATE service_env SET app_path = '/apk/xhc.apk' WHERE service_id = $1`, [판.서비스]);
      expect((await 판.상세(뿌리)).canContinue).toBe(true);
      expect((await 보류읽기(판.서비스)).continueFrom).toBe(뿌리);
    } finally {
      await q(`UPDATE service_env SET app_path = NULL WHERE service_id = $1`, [판.서비스]);
      await q(`UPDATE service SET kind = 'SCREEN' WHERE id = $1`, [판.서비스]);
    }
  });

  it('API 애플리케이션은 대조가 아닌 뿌리도 그 대상 서버 줄 계정으로 이어 작성이 열린다 — 일반 회원 계정이 없는 줄이어도', async () => {
    const { 뿌리 } = await 판.원본({ coverage: 다덮은셈 });
    await q(`UPDATE authoring_request SET env = 'qa' WHERE id = $1`, [뿌리]);
    await 보류넣기([['XHC-REQ-001', '관리자']]);
    await q(`UPDATE service_env SET login_id = NULL, login_password = NULL WHERE service_id = $1`, [판.서비스]);
    try {
      await q(`UPDATE service SET kind = 'API' WHERE id = $1`, [판.서비스]);
      expect((await 판.상세(뿌리)).canContinue).toBe(true);
      expect((await 보류읽기(판.서비스)).continueFrom).toBe(뿌리);
    } finally {
      await q(`UPDATE service_env SET login_id = 'tester', login_password = $2 WHERE service_id = $1`, [판.서비스, 일반비밀번호]);
      await q(`UPDATE service SET kind = 'SCREEN' WHERE id = $1`, [판.서비스]);
    }
  });

  it('「어드민 키」 보류는 뿌리 줄에 어드민 키를 넣으면 등록으로 센다 — 실서비스 서버 줄 키는 안 센다', async () => {
    await 계정넣기([]);
    const { 뿌리 } = await 판.원본({ coverage: 다덮은셈 });
    await q(`UPDATE authoring_request SET env = 'qa' WHERE id = $1`, [뿌리]);
    await q(`UPDATE service SET kind = 'API' WHERE id = $1`, [판.서비스]);
    await 보류넣기([['XHC-REQ-001', '어드민 키']]);
    try {
      expect((await 보류읽기(판.서비스)).roles).toEqual([{ role: '어드민 키', count: 1, registered: false }]);
      await q(`UPDATE service_env SET admin_key = jsonb_build_object('header', 'X-Admin-Key', 'value', 'xhc-admin-key-raw-0091'), is_prod = true WHERE service_id = $1`, [판.서비스]);
      expect((await 보류읽기(판.서비스)).roles).toEqual([{ role: '어드민 키', count: 1, registered: false }]);
      await q(`UPDATE service_env SET is_prod = false WHERE service_id = $1`, [판.서비스]);
      const 응답 = await 보류읽기(판.서비스);
      expect(응답.roles).toEqual([{ role: '어드민 키', count: 1, registered: true }]);
      expect(응답.continueFrom).toBe(뿌리);
      expect((await 판.상세(뿌리)).canContinue).toBe(true);
    } finally {
      await q(`UPDATE service_env SET admin_key = NULL, is_prod = false WHERE service_id = $1`, [판.서비스]);
      await q(`UPDATE service SET kind = 'SCREEN' WHERE id = $1`, [판.서비스]);
    }
  });

  it('"어드민 키"는 작성이 키를 가져가는 줄에 넣어야 등록으로 센다 · 웹 정방향 뿌리의 계정 줄이 아닌 다른 줄에만 넣으면 미등록', async () => {
    await 판.원본({ coverage: 다덮은셈 });
    await 보류넣기([['XHC-REQ-001', '어드민 키']]);
    await q(
      `INSERT INTO service_env (service_id, env, base_url, admin_key)
       VALUES ($1, 'zz-dev', 'https://dev.xhc.test', jsonb_build_object('header', 'X-Admin-Key', 'value', 'xhc-admin-key-raw-0092'))`,
      [판.서비스],
    );
    try {
      expect((await 보류읽기(판.서비스)).roles).toEqual([{ role: '어드민 키', count: 1, registered: false }]);
      await q(`UPDATE service_env SET admin_key = jsonb_build_object('header', 'X-Admin-Key', 'value', 'xhc-admin-key-raw-0093') WHERE service_id = $1 AND env = 'qa'`, [판.서비스]);
      expect((await 보류읽기(판.서비스)).roles).toEqual([{ role: '어드민 키', count: 1, registered: true }]);
    } finally {
      await q(`DELETE FROM service_env WHERE service_id = $1 AND env = 'zz-dev'`, [판.서비스]);
      await q(`UPDATE service_env SET admin_key = NULL WHERE service_id = $1`, [판.서비스]);
    }
  });

  it('준비 경로 없음 요구는 현재 버전에 있는 번호만 prep 에 싣고, 가이드를 뿌리 실행이 받은 버전보다 높게 저장해야 이어 작성이 열린다', async () => {
    const 상관없는 = await 판.원본({ coverage: 다덮은셈, compare: true });
    const { 뿌리 } = await 판.원본({ coverage: 준비셈, compare: true });
    await q('UPDATE authoring_request SET guide_version = 1 WHERE id = ANY($1)', [[뿌리, 상관없는.뿌리]]);
    await 가이드저장(1);
    await 준비넣기([['XHC-REQ-001', '일반 회원을 잠긴 계정으로 만들기'], ['XHC-REQ-009', '판에 없는 번호']]);
    expect(await 보류읽기(판.서비스)).toEqual({ reqs: {}, roles: [], continueFrom: null, prep: { reqs: { 'XHC-REQ-001': '일반 회원을 잠긴 계정으로 만들기' }, guideSaved: false } });
    expect((await 판.상세(뿌리)).canContinue).toBe(false);
    await 가이드저장(2);
    const 응답 = await 보류읽기(판.서비스);
    expect([응답.prep.guideSaved, 응답.continueFrom]).toEqual([true, 뿌리]);
    expect((await 판.상세(뿌리)).canContinue).toBe(true);
    // 마지막 반영 집계에 준비 경로 없음이 없는 뿌리는 가이드를 저장해도 안 열린다
    expect((await 판.상세(상관없는.뿌리)).canContinue).toBe(false);
  });

  const 케이스잇기 = async (req: string) => {
    await q(
      `INSERT INTO test_case (tc_id, name, file_path, param_schema, expected_schema, is_active)
       VALUES ('XHC-FN-001', '일반 회원이면 403', 'tests/xhc/a.spec.ts', '{}', '{}', true)`,
    );
    await q("INSERT INTO req_case (service_id, req_id, tc_id, axis) VALUES ($1, $2, 'XHC-FN-001', '예외')", [판.서비스, req]);
  };
  const 만든케이스싣기 = (id: number, reqs: string[]) =>
    q(`UPDATE authoring_request SET result = result || jsonb_build_object('cases', $2::jsonb) WHERE id = $1`, [
      id,
      JSON.stringify([{ tcId: 'XHC-FN-001', name: '일반 회원이면 403', file: 'tests/xhc/a.spec.ts', change: 'NEW', verifies: ['403 을 받는다'], reqs }]),
    ]);

  it('같은 번호에 활성 케이스가 있어도 준비 줄은 prep 에 싣는다 — 계정 보류는 지금처럼 뺀다', async () => {
    await 케이스잇기('XHC-REQ-001');
    await 준비넣기([['XHC-REQ-001', '관리자가 공지 3건 등록']]);
    await 보류넣기([['XHC-REQ-001', '관리자']]);
    const 응답 = await 보류읽기(판.서비스);
    expect([응답.reqs, 응답.prep.reqs]).toEqual([{}, { 'XHC-REQ-001': '관리자가 공지 3건 등록' }]);
  });

  it('집계에 준비 경로 없음이 없어도 그 뿌리가 만든 케이스가 준비 번호를 커버하면 가이드 저장 뒤 열린다', async () => {
    await 케이스잇기('XHC-REQ-001');
    const 상관없는 = await 판.원본({ coverage: 다덮은셈, compare: true });
    await 만든케이스싣기(상관없는.뿌리, ['XHC-REQ-002']);
    const { 뿌리 } = await 판.원본({ coverage: 다덮은셈, compare: true });
    await 만든케이스싣기(뿌리, ['XHC-REQ-001']);
    await q('UPDATE authoring_request SET guide_version = 1 WHERE id = ANY($1)', [[뿌리, 상관없는.뿌리]]);
    await 준비넣기([['XHC-REQ-001', '관리자가 공지 3건 등록']]);
    await 가이드저장(1);
    expect((await 판.상세(뿌리)).canContinue).toBe(false);
    await 가이드저장(2);
    expect((await 판.상세(뿌리)).canContinue).toBe(true);
    expect((await 판.상세(상관없는.뿌리)).canContinue).toBe(false);
    expect((await 보류읽기(판.서비스)).prep.guideSaved).toBe(true);
  });

  it('준비 줄을 남긴 뿌리를 가이드 저장 전에 이어 간 뿌리도 가이드 저장 뒤 열린다', async () => {
    await 케이스잇기('XHC-REQ-001');
    const 앞 = await 판.원본({ coverage: 다덮은셈, compare: true });
    await 만든케이스싣기(앞.뿌리, ['XHC-REQ-001']);
    const 뒤 = await 판.원본({ coverage: 다덮은셈, compare: true });
    await q('UPDATE authoring_request SET continue_from = $1 WHERE id = $2', [앞.뿌리, 뒤.뿌리]);
    await q('UPDATE authoring_request SET guide_version = 1 WHERE id = ANY($1)', [[앞.뿌리, 뒤.뿌리]]);
    await 준비넣기([['XHC-REQ-001', '관리자가 공지 3건 등록']]);
    await 가이드저장(1);
    expect((await 판.상세(뒤.뿌리)).canContinue).toBe(false);
    await 가이드저장(2);
    expect((await 판.상세(앞.뿌리)).canContinue).toBe(false);
    expect((await 판.상세(뒤.뿌리)).canContinue).toBe(true);
    expect((await 보류읽기(판.서비스)).continueFrom).toBe(뒤.뿌리);
  });

  it('앞 뿌리의 옛 집계만으로는 안 열린다 — 이어 간 뿌리가 준비 줄을 다 다룬 뒤 생긴 다른 준비 줄에는 그 뿌리가 닫혀 있다', async () => {
    const 앞 = await 판.원본({ coverage: 준비셈, compare: true });
    const 뒤 = await 판.원본({ coverage: 다덮은셈, compare: true });
    await q('UPDATE authoring_request SET continue_from = $1 WHERE id = $2', [앞.뿌리, 뒤.뿌리]);
    await q('UPDATE authoring_request SET guide_version = 1 WHERE id = ANY($1)', [[앞.뿌리, 뒤.뿌리]]);
    await 준비넣기([['XHC-REQ-003', '다른 작성이 남긴 준비']]);
    await 가이드저장(2);
    expect((await 판.상세(뒤.뿌리)).canContinue).toBe(false);
  });

  const 실행넣기 = async (kind: string, source: number, result: object | null) =>
    Number(
      (
        await q<{ id: string }>(
          `INSERT INTO authoring_request (service_id, requested_by, requested_by_name, kind, status, source_id, result, guide_version)
           VALUES ($1, 'xhc', '검사', $2, 'DONE', $3, $4, 1) RETURNING id`,
          [판.서비스, kind, source, result === null ? null : JSON.stringify(result)],
        )
      ).rows[0]!.id,
    );

  it('같은 뿌리를 다시 작성해 또 반영해도 앞 반영이 만든 케이스가 준비 번호를 커버하면 가이드 저장 뒤 열린다', async () => {
    await 케이스잇기('XHC-REQ-001');
    const { 뿌리 } = await 판.원본({ coverage: 다덮은셈, compare: true });
    await 만든케이스싣기(뿌리, ['XHC-REQ-001']);
    await 실행넣기('MERGE', await 실행넣기('RERUN', 뿌리, { coverage: 다덮은셈 }), null);
    await q('UPDATE authoring_request SET guide_version = 1 WHERE id = $1', [뿌리]);
    await 준비넣기([['XHC-REQ-001', '관리자가 공지 3건 등록']]);
    await 가이드저장(2);
    expect((await 판.상세(뿌리)).canContinue).toBe(true);
  });

  it('가이드를 그 뒤에 저장했으면 이어 작성 요청에 prepRetry 를 싣고, 아니면 안 싣는다 · 받은 버전이 비면(옛 실행) 0 으로 본다', async () => {
    const { 뿌리 } = await 판.원본({ coverage: { ...준비셈, later: ['XHC-REQ-002'] }, compare: true });
    await 준비넣기([['XHC-REQ-001', '서버 규칙 만들기']]);
    const 만들기 = async () => {
      const r = await 판.이어작성({ kind: 'AUTHOR', continueFrom: 뿌리 });
      expect(r.statusCode).toBe(201);
      const id = r.json<{ id: number }>().id;
      const params = (await q<{ params: Record<string, unknown> }>('SELECT params FROM authoring_request WHERE id = $1', [id])).rows[0]?.params;
      await q('UPDATE authoring_request SET discarded_at = now() WHERE id = $1', [id]);
      return params;
    };
    expect((await 만들기())?.prepRetry).toBeUndefined();
    await 가이드저장(1);
    expect((await 만들기())?.prepRetry).toBe(true);
  });

  it('응답에 비밀번호 원문이 없다', async () => {
    await 보류넣기([['XHC-REQ-001', '관리자'], ['XHC-REQ-003', '일반 회원']]);
    const r = await app.inject({ method: 'GET', url: '/api/prd?service=XHC' });
    expect(r.statusCode).toBe(200);
    expect(r.json().held.roles).toHaveLength(2);
    expect(r.body).not.toContain(관리자비밀번호);
    expect(r.body).not.toContain(일반비밀번호);
  });

  it('워드 · 엑셀에서 가릴 비밀번호에 역할 계정 비밀번호도 든다', async () => {
    const 목록 = await 테스트비밀번호들(판.서비스);
    expect(목록).toContain(관리자비밀번호);
    expect(목록).toContain(일반비밀번호);
    expect(목록).not.toContain('');
  });
});
