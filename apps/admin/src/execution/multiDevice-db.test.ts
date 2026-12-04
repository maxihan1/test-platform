// 정식 실행 멀티 디바이스의 실행 만들기 · 통로 — 대수 박제와 거절 · 묶음마다 계정 · 멀티 디바이스 케이스 표시와 미리 닫을 까닭 · 대수 범위 · 실행 상세의 대수와 둘째 디바이스
// (도메인/실행 §3.2 "멀티 디바이스 실행" · §7 · DATABASE_URL 이 있을 때만)

import Fastify from 'fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import executionRoutes from './routes.js';
import { createRun, RunInputError, type CreateRunInput } from './store.js';

// 실행을 만들어도 분배까지 걸지 않는다 — 러너 · 팜에 닿지 않는다 (procedure-db.test.ts 와 같은 까닭)
vi.mock('./dispatcher.js', () => ({ dispatch: vi.fn(async () => undefined), markAborted: vi.fn() }));
// 라우트 등록이 띄우는 재기동 복구가 이 파일이 만든 RUNNING 실행을 닫지 않게 한다
vi.mock('./store.js', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./store.js')>()),
  recoverRunning: vi.fn(async () => 0),
}));

const 연결 = process.env.DATABASE_URL;
const 케이스들 = ['XME-FN-001', 'XME-FN-002', 'XME-FN-003', 'XME-FN-004', 'XME-FN-005'];
const 서비스 = "(SELECT id FROM service WHERE prefix = 'XME')";

const 칸 = (account?: string) => ({ type: 'string', secret: true, ...(account !== undefined && { account }) });
const 회원 = { loginId: 칸(), password: 칸() };
const 스키마 = (더: object = {}) => ({ type: 'object', properties: { ...회원, ...더 } });

describe.skipIf(연결 === undefined)('정식 실행 멀티 디바이스 — 실행 만들기', () => {
  const q = async <T extends object>(sql: string, 값: unknown[] = []) => {
    const { pool } = await import('../db/index.js');
    return pool.query<T & Record<string, unknown>>(sql, 값);
  };

  async function 실행을치운다(): Promise<void> {
    await q(`DELETE FROM run_item WHERE run_id IN (SELECT run_id FROM test_run WHERE service_id IN ${서비스})`);
    await q(`DELETE FROM run_exec WHERE run_id IN (SELECT run_id FROM test_run WHERE service_id IN ${서비스})`);
    await q(`DELETE FROM test_run WHERE service_id IN ${서비스}`);
  }

  async function 치운다(): Promise<void> {
    await 실행을치운다();
    await q('DELETE FROM test_case WHERE tc_id = ANY($1::text[])', [케이스들]);
    await q(`DELETE FROM service_env WHERE service_id IN ${서비스}`);
    await q("DELETE FROM service WHERE prefix = 'XME'");
  }

  const 케이스 = (tcId: string, schema: object, 더: { devices?: 2; reads?: string[]; writes?: string[] } = {}) =>
    q(
      `INSERT INTO test_case (tc_id, name, platforms, precondition, file_path, param_schema, expected_schema, devices, plan_reads, plan_writes, plan_seed)
       VALUES ($1, $1, '["android"]', '[]', $2, $3, '{"type":"object","properties":{}}', $4, $5, $6, $7)`,
      [tcId, `xme/${tcId}.spec.ts`, JSON.stringify(schema), 더.devices ?? null, 더.writes === undefined ? null : (더.reads ?? []), 더.writes ?? null, 더.writes === undefined ? null : false],
    );

  const 요청 = (tcIds: string[], 더?: Partial<CreateRunInput>): CreateRunInput => ({
    origin: 'MANUAL',
    triggeredBy: 'xme',
    env: 'qa',
    items: tcIds.map((tcId) => ({ tcId, platforms: ['android'], params: {}, expected: {} })),
    ...더,
  });
  const 박제 = async (runId: number) =>
    Object.fromEntries(
      (await q<{ tc_id: string; params: Record<string, unknown> }>('SELECT tc_id, params FROM run_item WHERE run_id = $1', [runId])).rows.map((r) => [r.tc_id, r.params]),
    );
  const 대수 = async (runId: number) => (await q<{ device_count: number }>('SELECT device_count FROM test_run WHERE run_id = $1', [runId])).rows[0]!.device_count;
  const 고른것 = async (runId: number) => (await q<{ device_serials: string[] }>('SELECT device_serials FROM test_run WHERE run_id = $1', [runId])).rows[0]!.device_serials;
  const 두대 = ['R3CR10TCVCD', 'RF9R408GKRR'];

  beforeAll(async () => {
    await 치운다();
    await q("INSERT INTO service (prefix, name, color, tests_repo, tests_dir, kind) VALUES ('XME', 'XME 앱', '#445566', '', 'xme', 'APP')");
    await q(
      `INSERT INTO service_env (service_id, env, base_url, login_id, login_password, role_accounts) SELECT id, 'qa', 'https://qa.example.com', 'kim', 'pw-kim', $1 FROM service WHERE prefix = 'XME'`,
      [JSON.stringify([{ role: '일반 회원 2', loginId: 'lee', loginPassword: 'pw-lee' }, { role: '관리자', loginId: 'root', loginPassword: 'pw-root' }])],
    );
    await 케이스('XME-FN-001', 스키마(), { writes: ['글'] });
    await 케이스('XME-FN-002', 스키마(), { writes: ['북마크'] });
    await 케이스('XME-FN-003', 스키마({ id2: 칸('일반 회원 2'), pw2: 칸('일반 회원 2') }), { devices: 2 });
    await 케이스('XME-FN-004', 스키마({ id2: 칸('일반 회원 9'), pw2: 칸('일반 회원 9') }), { devices: 2 });
    await 케이스('XME-FN-005', { type: 'object', properties: { adminId: 칸('관리자'), adminPw: 칸('관리자') } });
  });

  beforeEach(실행을치운다);

  afterAll(async () => {
    await 치운다();
    const { pool } = await import('../db/index.js');
    await pool.end();
  });

  it('디바이스를 선택하지 않으면 1 대로 박제하고 나누지 않는다 — 선택 목록은 비고 계정은 모두 원래 일반 회원이다', async () => {
    const { runId, items } = await createRun(요청(['XME-FN-001', 'XME-FN-002']));
    expect([await 대수(runId), await 고른것(runId)]).toEqual([1, []]);
    expect(items.every((i) => i.나눔 === undefined && i.고른 === undefined)).toBe(true);
    const 값 = await 박제(runId);
    expect([값['XME-FN-001']!.loginId, 값['XME-FN-002']!.loginId]).toEqual(['kim', 'kim']);
  });

  it('2대를 선택하면 데이터가 안 겹치는 줄을 다른 묶음으로 나누고 묶음마다 다른 계정을 박제한다 — 선택한 serial 을 실행에 저장하고 항목에 싣는다', async () => {
    const { runId, items } = await createRun(요청(['XME-FN-001', 'XME-FN-002'], { devices: 두대 }));
    expect([await 대수(runId), await 고른것(runId)]).toEqual([2, 두대]);
    expect(items.every((i) => i.고른?.join(',') === 두대.join(','))).toBe(true);
    const 값 = await 박제(runId);
    expect([값['XME-FN-001'], 값['XME-FN-002']]).toEqual([
      { loginId: 'kim', password: 'pw-kim' },
      { loginId: 'lee', password: 'pw-lee' },
    ]);
    const 표 = Object.fromEntries(items.map((i) => [i.tcId, i.나눔]));
    expect(표['XME-FN-001']).toMatchObject({ 대수: 2, 묶음: 0 });
    expect(표['XME-FN-002']).toMatchObject({ 대수: 2, 묶음: 1 });
    expect(items.every((i) => typeof i.나눔?.시간 === 'number')).toBe(true);
  });

  it('묶음 시간은 그 케이스가 가장 최근에 판정까지 간 항목의 duration_ms 다 — 기다린 시간이 든 finished_at - started_at 이 아니다', async () => {
    const 앞 = await createRun(요청(['XME-FN-001']));
    await q(
      `UPDATE run_item SET status = 'PASS', duration_ms = 1000, started_at = now() - interval '1 hour', finished_at = now() WHERE run_id = $1`,
      [앞.runId],
    );
    const { items } = await createRun(요청(['XME-FN-001', 'XME-FN-002'], { devices: 두대, repeat: 2 }));
    const 표 = Object.fromEntries(items.map((i) => [i.tcId, i.나눔]));
    // 회차 2 를 곱한다. 지난 시간이 없는 XME-FN-002 는 아는 줄의 케이스 하나당 시간으로 어림한다
    expect([표['XME-FN-001']?.시간, 표['XME-FN-002']?.시간]).toEqual([2000, 2000]);
  });

  it('디바이스 목록이 틀렸거나 멀티 디바이스 케이스가 들었는데 1대면 BAD_DEVICES 로 거절한다 — 실행을 만들지 않는다', async () => {
    for (const devices of [[], ['R1', 'R1'], ['a b'], 2]) {
      await expect(createRun(요청(['XME-FN-001'], { devices }))).rejects.toMatchObject({ code: 'BAD_DEVICES', detail: undefined });
    }
    const 거절 = await createRun(요청(['XME-FN-003'], { devices: ['R3CR10TCVCD'] })).catch((e: unknown) => e);
    expect(거절).toBeInstanceOf(RunInputError);
    expect(거절).toMatchObject({ code: 'BAD_DEVICES', detail: { detail: 'MIN_2' } });
    expect((await q(`SELECT 1 FROM test_run WHERE service_id IN ${서비스}`)).rowCount).toBe(0);
  });

  it('자동 실행은 1대면 멀티 디바이스 케이스만 빼고 실행을 만들고 뺀 수를 돌려준다. 다 빠지면 NO_ITEMS 에 뺀 수를 싣는다', async () => {
    const 정기 = { origin: 'SCHEDULED' as const, devices: ['R3CR10TCVCD'] };
    const { runId, multiSkipped } = await createRun(요청(['XME-FN-001', 'XME-FN-003'], 정기));
    expect([Object.keys(await 박제(runId)), multiSkipped]).toEqual([['XME-FN-001'], 1]);
    const 거절 = await createRun(요청(['XME-FN-003', 'XME-FN-004'], 정기)).catch((e: unknown) => e);
    expect(거절).toMatchObject({ code: 'NO_ITEMS', detail: { procSkipped: 0, multiSkipped: 2 } });
  });

  it('멀티 디바이스 케이스가 들면 안 줘도 2대이고 선언한 두 역할의 계정을 그대로 넣는다 — 혼자 도는 줄도 표시한다', async () => {
    const { runId, items } = await createRun(요청(['XME-FN-003', 'XME-FN-005']));
    expect(await 대수(runId)).toBe(2);
    expect((await 박제(runId))['XME-FN-003']).toEqual({ loginId: 'kim', password: 'pw-kim', id2: 'lee', pw2: 'pw-lee' });
    const 표 = Object.fromEntries(items.map((i) => [i.tcId, i.나눔]));
    expect(표['XME-FN-003']).toEqual({ 대수: 2, 멀티: true });
    expect(표['XME-FN-005']).toEqual({ 대수: 2, 혼자: true });
  });

  it('멀티 디바이스 케이스의 둘째 역할이 대상 서버에 없으면 그 케이스만 닫을 까닭을 단다', async () => {
    const { items } = await createRun(요청(['XME-FN-003', 'XME-FN-004']));
    const 표 = Object.fromEntries(items.map((i) => [i.tcId, i.나눔]));
    expect(표['XME-FN-003']?.닫을까닭).toBeUndefined();
    expect(표['XME-FN-004']?.닫을까닭).toBe('멀티 디바이스 케이스의 일반 회원 9 계정이 대상 서버에 등록되어 있지 않습니다');
  });

  it('멀티 디바이스 케이스의 두 계정 아이디가 같으면 그 까닭을 단다', async () => {
    await q(`UPDATE service_env SET role_accounts = $1 WHERE service_id IN ${서비스}`, [JSON.stringify([{ role: '일반 회원 2', loginId: 'kim', loginPassword: 'pw-x' }])]);
    try {
      const { items } = await createRun(요청(['XME-FN-003']));
      expect(items[0]!.나눔?.닫을까닭).toBe('멀티 디바이스 케이스의 두 계정 아이디가 같습니다');
    } finally {
      await q(`UPDATE service_env SET role_accounts = $1 WHERE service_id IN ${서비스}`, [
        JSON.stringify([{ role: '일반 회원 2', loginId: 'lee', loginPassword: 'pw-lee' }, { role: '관리자', loginId: 'root', loginPassword: 'pw-root' }]),
      ]);
    }
  });

  describe('통로', () => {
    const app = Fastify();
    beforeAll(async () => {
      await app.register(executionRoutes, { prefix: '/api' });
      await app.ready();
    });
    afterAll(() => app.close());

    it('POST /api/runs 는 디바이스 목록 거절을 BAD_DEVICES 로 내고 멀티 디바이스 최소만 detail MIN_2 를 싣는다', async () => {
      // 팜이 없으면 그 앞의 FARM_OFF 로 거절된다 — 분배는 막아 두어 팜에 닿지 않는다
      vi.stubEnv('DEVICE_FARM_URL', 'http://farm.test');
      try {
        const 보낸다 = (tcId: string, devices: unknown) =>
          app.inject({ method: 'POST', url: '/api/runs', payload: { env: 'qa', devices, items: [{ tcId, platforms: ['android'] }] } });
        const 틀림 = await 보낸다('XME-FN-001', 'x');
        expect([틀림.statusCode, 틀림.json()]).toEqual([400, { error: 'BAD_DEVICES' }]);
        const 최소 = await 보낸다('XME-FN-003', ['R3CR10TCVCD']);
        expect([최소.statusCode, 최소.json()]).toEqual([400, { error: 'BAD_DEVICES', detail: 'MIN_2' }]);
        const 받음 = await 보낸다('XME-FN-001', [...두대, 'R5CT30ABCDE']);
        expect(받음.statusCode).toBe(200);
        expect(await 대수(받음.json<{ runId: number }>().runId)).toBe(3);
      } finally {
        vi.unstubAllEnvs();
      }
    });

    it('POST /api/runs/device-range 는 묶음 수 · 멀티 디바이스 여부로 범위를 준다 — 팜을 못 읽으면 묶음 수가 최대다', async () => {
      const 묻는다 = async (tcIds: string[]) => (await app.inject({ method: 'POST', url: '/api/runs/device-range', payload: { env: 'qa', items: tcIds.map((tcId) => ({ tcId })) } })).json();
      expect(await 묻는다(['XME-FN-001', 'XME-FN-002'])).toEqual({ min: 1, max: 2, groups: 2, multiDevice: false });
      expect(await 묻는다(['XME-FN-001', 'XME-FN-003'])).toEqual({ min: 2, max: 2, groups: 1, multiDevice: true });
      const 없는 = await app.inject({ method: 'POST', url: '/api/runs/device-range', payload: { env: 'qa', items: [{ tcId: 'XME-FN-999' }] } });
      expect(없는.statusCode).toBe(404);
      const 없는줄 = await app.inject({ method: 'POST', url: '/api/runs/device-range', payload: { env: 'stage', items: [{ tcId: 'XME-FN-001' }] } });
      expect([없는줄.statusCode, 없는줄.json<{ error: string }>().error]).toEqual([400, 'ENV_NOT_FOUND']);
    });

    it('GET /api/runs/:runId 는 대수와 항목의 둘째 디바이스를 싣는다', async () => {
      const { runId } = await createRun(요청(['XME-FN-003']));
      await q(`UPDATE run_item SET device2 = '{"model":"Galaxy S24","osVersion":"14"}' WHERE run_id = $1`, [runId]);
      const 상세 = (await app.inject({ method: 'GET', url: `/api/runs/${String(runId)}` })).json<{ deviceCount: number; items: { tcId: string; device2: unknown }[] }>();
      expect(상세.deviceCount).toBe(2);
      expect(상세.items.map((i) => [i.tcId, i.device2])).toEqual([['XME-FN-003', { model: 'Galaxy S24', osVersion: '14' }]]);
    });
  });
});
