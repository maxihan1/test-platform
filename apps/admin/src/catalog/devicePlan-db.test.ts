// 스캔이 케이스 선언의 devices 와 폴더 device-plan.json 을 test_case 에 싣고, E2E 조립이 멀티 디바이스 케이스를 거절하는지 본다 (카탈로그 §3.1 "멀티 디바이스 · 나누기 계획" · 시나리오 §3.7)
// DB 검사는 DATABASE_URL 이 있을 때만 돈다

import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { 케이스재료 } from '../scenario/parts.js';
import { 조립검사 } from '../scenario/validate.js';
import { runScan } from './scanRun.js';
import { findCase } from './store.js';

const 연결 = process.env.DATABASE_URL;
const 번호들 = ['XMV-001', 'XMV-FN-101', 'XMV-FN-102'];
const 두대 = `import { defineCase, defineProcedure, test, verify } from '@platform/kit';
const 초대 = defineCase({ tcId: 'XMV-FN-101', name: '초대', platforms: ['android'], precondition: [], params: null, expected: null });
const 수락 = defineCase({ tcId: 'XMV-FN-102', name: '수락', platforms: ['android'], precondition: [], params: null, expected: null });
export const procedure = defineProcedure({ procId: 'XMV-TP-001', name: '파티', platforms: ['android'], precondition: [], devices: 2, cases: [초대, 수락] });
test(procedure, async () => {
  await test.case(초대, async () => { await test.step('초대한다', async () => { await verify('맞다', true, true); }); });
  await test.case(수락, async () => { await test.step('수락한다', async () => { await verify('맞다', true, true); }); });
});
`;
const 옛형태 = `import { defineCase, test, verify } from '@platform/kit';
export const spec = defineCase({ tcId: 'XMV-001', name: '옛 형태', platforms: ['android'], precondition: [], params: null, expected: null });
test(spec, async () => {
  await test.step('연다', async () => { await verify('맞다', true, true); });
});
`;

describe.skipIf(연결 === undefined)('멀티 디바이스 칸 스캔과 E2E 거절', () => {
  let 뿌리 = '';
  const 앞뿌리 = process.env.PLATFORM_TESTS_DIR;
  const 조용히 = { warn: () => undefined, error: () => undefined };

  const q = async <T extends object>(sql: string, 값: unknown[] = []) => {
    const { pool } = await import('../db/index.js');
    return pool.query<T & Record<string, unknown>>(sql, 값);
  };
  const 치우기 = async () => {
    await q('DELETE FROM case_screen WHERE tc_id = ANY($1)', [번호들]);
    await q('DELETE FROM test_case WHERE tc_id = ANY($1)', [번호들]);
    await q("DELETE FROM service WHERE prefix = 'XMV'");
  };
  const 훑기 = async (): Promise<string[]> => (await runScan(조용히, (s) => s.prefix === 'XMV')).서비스별.get('XMV')?.problems ?? [];
  const 줄들 = async () =>
    (await q<{ tc_id: string }>('SELECT tc_id, is_active, devices, plan_reads, plan_writes, plan_seed FROM test_case WHERE tc_id = ANY($1) ORDER BY tc_id', [번호들])).rows;
  const 계획쓰기 = (계획: unknown) => writeFile(join(뿌리, 'xmv', 'device-plan.json'), JSON.stringify(계획));

  beforeAll(async () => {
    await 치우기();
    await q(`INSERT INTO service (prefix, name, color, tests_repo, tests_dir, kind, procedure_mode) VALUES ('XMV', 'XMV 멀티 디바이스 검사용', '#3A5FCD', '', 'xmv', 'APP', true)`);
    // @platform/kit 을 찾도록 저장소 안에 둔다 — 스캔은 이 폴더를 하위 프로세스에서 읽는다
    뿌리 = await mkdtemp(join(import.meta.dirname, '.plan-db-'));
    process.env.PLATFORM_TESTS_DIR = 뿌리;
    await mkdir(join(뿌리, 'xmv'));
    await writeFile(join(뿌리, 'xmv', 'XMV-TP-001.spec.ts'), 두대);
    await writeFile(join(뿌리, 'xmv', 'XMV-001.spec.ts'), 옛형태);
  });

  afterAll(async () => {
    if (앞뿌리 === undefined) delete process.env.PLATFORM_TESTS_DIR;
    else process.env.PLATFORM_TESTS_DIR = 앞뿌리;
    await rm(뿌리, { recursive: true, force: true });
    await 치우기();
  });

  it('프로시저의 devices 와 계획 줄을 안 케이스마다 싣고, 계획에 줄이 없는 케이스는 세 칸이 다 NULL 이다', async () => {
    await 계획쓰기({ data: [{ name: '게임 방', note: '방이 하나다' }], units: [{ id: 'XMV-TP-001', reads: [], writes: ['게임 방'], seed: false }] });
    expect(await 훑기()).toEqual([]);
    expect(await 줄들()).toEqual([
      { tc_id: 'XMV-001', is_active: true, devices: null, plan_reads: null, plan_writes: null, plan_seed: null },
      { tc_id: 'XMV-FN-101', is_active: true, devices: 2, plan_reads: [], plan_writes: ['게임 방'], plan_seed: false },
      { tc_id: 'XMV-FN-102', is_active: true, devices: 2, plan_reads: [], plan_writes: ['게임 방'], plan_seed: false },
    ]);
    // 응답에는 멀티 디바이스 케이스만 devices 가 실린다
    expect((await findCase('XMV-FN-101'))?.devices).toBe(2);
    expect(await findCase('XMV-001')).not.toHaveProperty('devices');
  });

  it('계획 모양이 틀리면 그 폴더의 계획 칸을 다 비우고 문제 줄로 짚는다 — 케이스는 그대로 활성이다', async () => {
    await 계획쓰기({ data: [], units: [{ id: 'XMV-TP-999', reads: [], writes: [], seed: false }] });
    const 문제 = await 훑기();
    expect(문제).toHaveLength(1);
    expect(문제[0]).toMatch(/^xmv\/device-plan\.json의 모양이 틀려 나누기 계획을 비웠다: units 의 XMV-TP-999 는/);
    expect((await 줄들()).map((r) => [r.tc_id, r.is_active, r.devices, r.plan_writes])).toEqual([
      ['XMV-001', true, null, null],
      ['XMV-FN-101', true, 2, null],
      ['XMV-FN-102', true, 2, null],
    ]);
  });

  it('E2E 조립은 멀티 디바이스 케이스를 이유를 적어 거절하고 케이스 고르기 재료에서도 뺀다', async () => {
    const { 카탈로그, 부품재료 } = await 케이스재료(['XMV-FN-101'], 'XMV');
    expect(부품재료.has('XMV-FN-101')).toBe(false);
    expect(카탈로그.get('XMV-FN-101')).toMatchObject({ isActive: false, devices: 2 });
    const 부품 = { kind: 'case' as const, tcId: 'XMV-FN-101', params: {}, expected: {}, skipSteps: [] };
    expect(조립검사([부품], 'android', 'XMV', 카탈로그, ['XMV'], new Map([['XMV', 'APP']]))).toEqual([
      '1번 단계: XMV-FN-101 는 멀티 디바이스 케이스라 E2E 단계가 될 수 없다. 시나리오의 디바이스 연결은 하나다',
    ]);
  });
});
