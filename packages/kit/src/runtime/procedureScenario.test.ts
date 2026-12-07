// E2E 프로시저 단계 — 프로시저를 통째로 돌고 케이스마다의 판정 · 케이스마다의 한도 · 단계 오류를 검사한다. Appium 은 가짜로 바꿔 끼운다

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import type { ProcedureBody } from './bodyArgs.js';
import type { CaseSchema } from './defineCase.js';
import type { ScenarioCaseInput } from './scenario.js';

vi.mock('./app.js', () => ({ captureApp: vi.fn(async () => undefined), closeApp: vi.fn(), openApp: vi.fn(), readDevice: vi.fn() }));

const { defineCase } = await import('./defineCase.js');
const { defineProcedure } = await import('./defineProcedure.js');
const { 프로시저단계 } = await import('./procedureScenario.js');
const { test } = await import('./test.js');
const { verify } = await import('./verify.js');

let 번호 = 0;
const 케이스 = (params: CaseSchema = null) => {
  번호 += 1;
  return defineCase({ tcId: `DEMO-FN-${String(번호 + 700)}`, name: `케이스 ${String(번호)}`, platforms: ['android'], precondition: [], params, expected: null });
};
const 프로시저 = (cases: ReturnType<typeof 케이스>[]) =>
  defineProcedure({ procId: 'DEMO-TP-701', name: '흐름', platforms: ['android'], precondition: [], cases: cases as [ReturnType<typeof 케이스>] });

const 입력 = (extra: Partial<ScenarioCaseInput> = {}): ScenarioCaseInput => ({
  driver: { id: 'fake' } as unknown as NonNullable<ScenarioCaseInput['driver']>,
  request: {} as ScenarioCaseInput['request'],
  platform: 'android',
  params: {},
  expected: {},
  skipSteps: [],
  seq: 4,
  ...extra,
});

const 확인 = (제목: string, 실제: unknown, 기대: unknown) => () => test.step(제목, async () => { await verify('값이 같다', 실제, 기대); });

beforeEach(() => {
  번호 += 10;
});

describe('프로시저 단계', () => {
  it('멀티 디바이스 프로시저는 본문을 돌지 않고 단계 실패로 돌려준다 — 시나리오의 디바이스 연결은 하나다', async () => {
    const a = 케이스();
    const 본문 = vi.fn();
    const 두대 = defineProcedure({ procId: 'DEMO-TP-702', name: '두 대', platforms: ['android'], precondition: [], devices: 2, cases: [a] });

    const 결과 = await 프로시저단계(두대, 본문, a.tcId)(입력());

    expect(결과).toEqual({ seq: 4, steps: [], failed: true, error: { message: 'DEMO-TP-702은 멀티 디바이스 케이스라 E2E 시나리오 단계로 실행하지 못한다' } });
    expect(본문).not.toHaveBeenCalled();
  });

  it('케이스를 차례로 다 돌고 판정을 케이스마다 낸다 — 절차는 든 케이스가 붙고 번호는 앞 부품에서 이어진다', async () => {
    const [a, b] = [케이스(), 케이스()];
    const 본문: ProcedureBody = async () => {
      await test.step('준비', async () => {});
      await test.case(a, 확인('a 확인', 1, 1));
      await test.case(b, 확인('b 확인', 1, 1));
    };

    const 결과 = await 프로시저단계(프로시저([a, b]), 본문, b.tcId)(입력());

    expect(결과.failed).toBe(false);
    expect(결과.error).toBeUndefined();
    expect(결과.cases?.map((c) => [c.tcId, c.status])).toEqual([[a.tcId, 'PASS'], [b.tcId, 'PASS']]);
    expect(결과.steps.map((s) => [s.seq, s.title, s.tcId])).toEqual([[5, '준비', a.tcId], [6, 'a 확인', a.tcId], [7, 'b 확인', b.tcId]]);
    expect(결과.seq).toBe(7);
  });

  it('고른 케이스는 부품 값, 다른 케이스는 admin 이 채운 값을 받는다', async () => {
    const [a, b] = [케이스(z.object({ 글: z.string() })), 케이스(z.object({ 글: z.string() }))];
    const 받은: string[] = [];
    const 본문: ProcedureBody = async () => {
      await test.case(a, ({ params }) => { 받은.push((params as { 글: string }).글); });
      await test.case(b, ({ params }) => { 받은.push((params as { 글: string }).글); });
    };

    await 프로시저단계(프로시저([a, b]), 본문, b.tcId)(
      입력({ params: { 글: '꽂은 값' }, cases: [{ tcId: a.tcId, params: { 글: '저장값' }, expected: {} }, { tcId: b.tcId, params: { 글: '옛 값' }, expected: {} }] }),
    );

    expect(받은).toEqual(['저장값', '꽂은 값']);
  });

  it('판정 확인만 틀리면 흐름은 이어지고 단계는 실패지만 오류 글은 없다', async () => {
    const [a, b] = [케이스(), 케이스()];
    const 본문: ProcedureBody = async () => {
      await test.case(a, 확인('틀린 확인', 1, 2));
      await test.case(b, 확인('b 확인', 1, 1));
    };

    const 결과 = await 프로시저단계(프로시저([a, b]), 본문, a.tcId)(입력());

    expect(결과.failed).toBe(true);
    expect(결과.error).toBeUndefined();
    expect(결과.cases?.map((c) => [c.tcId, c.status])).toEqual([[a.tcId, 'FAIL'], [b.tcId, 'PASS']]);
  });

  it('준비 구간에서 깨져 Blocked 로 남아도 단계 오류는 난 예외다 — 막은 케이스는 kit 이 고른다', async () => {
    const [a, b, c] = [케이스(), 케이스(), 케이스()];
    const 본문: ProcedureBody = async () => {
      await test.case(a, 확인('틀린 확인', 1, 2));
      await test.step('b 준비', async () => { throw new Error('요소를 못 찾았다'); });
      await test.case(b, 확인('b 확인', 1, 1));
      await test.case(c, 확인('c 확인', 1, 1));
    };

    const 결과 = await 프로시저단계(프로시저([a, b, c]), 본문, a.tcId)(입력());

    expect(결과.failed).toBe(true);
    expect(결과.error?.message).toContain('요소를 못 찾았다');
    expect(결과.cases?.map((x) => [x.tcId, x.status, x.error?.message, x.blockedBy])).toEqual([
      [a.tcId, 'FAIL', undefined, undefined],
      [b.tcId, 'NA', 'BLOCKED', a.tcId],
      [c.tcId, 'NA', 'BLOCKED', a.tcId],
    ]);
  });

  it('케이스 구간 안에서 깨지면 흐름은 이어 가고 단계 오류는 처음 깨진 케이스의 예외다 — Blocked 로 닫혀도 그 예외 글이다', async () => {
    const [a, b, c, d] = [케이스(), 케이스(), 케이스(), 케이스()];
    const waitUntil = vi.fn(async () => true);
    const 본문: ProcedureBody = async ({ driver }) => {
      await test.case(a, async () => {
        await test.step('a 화면', async () => { throw new Error('a 버튼이 없다'); });
      });
      await test.case(b, async () => {
        await test.step('b 기다림', async () => { await driver.waitUntil(async () => true, { timeout: 120_000 }); });
        await test.step('b 준비', async () => { throw new Error('b 화면이 안 뜬다'); });
      });
      await test.case(c, 확인('c 확인', 1, 1));
      await test.case(d, 확인('d 틀린 확인', 1, 2));
    };

    const 결과 = await 프로시저단계(프로시저([a, b, c, d]), 본문, a.tcId)(입력({ driver: { id: 'fake', waitUntil } as unknown as NonNullable<ScenarioCaseInput['driver']> }));

    expect(결과.cases?.map((x) => [x.tcId, x.status, x.error?.message, x.blockedBy])).toEqual([
      [a.tcId, 'FAIL', 'a 버튼이 없다', undefined],
      [b.tcId, 'NA', 'BLOCKED', a.tcId],
      [c.tcId, 'PASS', undefined, undefined],
      [d.tcId, 'FAIL', undefined, undefined],
    ]);
    expect(결과.failed).toBe(true);
    expect(결과.error?.message).toBe('a 버튼이 없다');
    // 앞 케이스가 깨진 뒤 준비 구간의 driver.waitUntil 은 30초를 넘지 않는다 — 단독 실행과 같다
    expect(waitUntil.mock.calls.map((x) => (x as unknown[])[1])).toEqual([{ timeout: 30_000 }]);
  });

  it('케이스 한도는 케이스마다 다시 건다 — 넘은 케이스는 제한 시간 초과, 뒤는 Blocked 이고 본문을 기다리지 않는다', async () => {
    const [a, b, c] = [케이스(), 케이스(), 케이스()];
    const 본문: ProcedureBody = async () => {
      // a 와 b 를 합치면 한도를 넘지만 케이스마다 다시 걸어 a 는 안 끊긴다
      await test.case(a, async () => { await new Promise((done) => setTimeout(done, 60)); });
      await test.case(b, async () => { await new Promise(() => {}); });
      await test.case(c, 확인('c 확인', 1, 1));
    };

    const 결과 = await 프로시저단계(프로시저([a, b, c]), 본문, a.tcId)(입력({ caseTimeoutMs: 100 }));

    expect(결과.error?.message).toBe('단계 제한 시간 100ms 를 넘었다');
    expect(결과.cases?.map((x) => [x.tcId, x.status, x.error?.message, x.blockedBy])).toEqual([
      [a.tcId, 'PASS', undefined, undefined],
      [b.tcId, 'NA', '단계 제한 시간 100ms 를 넘었다', undefined],
      [c.tcId, 'NA', 'BLOCKED', b.tcId],
    ]);
  });

  it('실행을 만든 뒤 프로시저가 바뀌었으면 돌지 않고 케이스마다 알린다', async () => {
    const [a, b] = [케이스(), 케이스()];
    const 본문 = vi.fn();

    const 결과 = await 프로시저단계(프로시저([a, b]), 본문, a.tcId)(입력({ cases: [{ tcId: a.tcId, params: {}, expected: {} }] }));

    expect(본문).not.toHaveBeenCalled();
    expect(결과.failed).toBe(true);
    expect(결과.cases).toEqual([{ tcId: a.tcId, status: 'NA', durationMs: 0, error: { message: 'PROCEDURE_CHANGED' } }]);
  });

  it('케이스가 모두 보류면 돌린 것이 없어 단계를 통과로 두지 않는다', async () => {
    번호 += 1;
    const 보류 = defineCase({ tcId: `DEMO-FN-${String(번호 + 700)}`, name: '보류', platforms: ['android'], precondition: [], params: null, expected: null, held: '값이 비었다' });
    const 본문 = vi.fn();

    const 결과 = await 프로시저단계(프로시저([보류]), 본문, 보류.tcId)(입력());

    expect(본문).not.toHaveBeenCalled();
    expect(결과).toMatchObject({ failed: true, error: { message: 'DEMO-TP-701의 케이스가 모두 보류다' } });
    expect(결과.cases).toEqual([{ tcId: 보류.tcId, status: 'NA', durationMs: 0, error: { message: '값이 비었다' } }]);
  });

  it('게임 단계는 케이스 구간이 닫힐 때마다 눌러 둔 입력을 거둔다. 오브젝트 목록은 처음 Pass 가 아닌 케이스에서 거두기 전에 한 번만 남긴다', async () => {
    const 폴더 = mkdtempSync(join(tmpdir(), 'kit-proc-step-'));
    vi.stubEnv('PLATFORM_RUN_ID', '5');
    vi.stubEnv('PLATFORM_HISTORY_ID', 'scenario');
    vi.stubEnv('PLATFORM_ARTIFACTS_DIR', 폴더);
    const 차례: string[] = [];
    const game = {
      입력을거둔다: vi.fn(async () => { 차례.push('거둠'); }),
      tree: async () => { 차례.push('목록'); return { scene: 'Main', screen: [1, 1], tree: [] }; },
      다시켜기전오류를꺼낸다: () => [],
      errors: async () => ({ last: 0, errors: [] }),
    };
    const [a, b, c] = [케이스(), 케이스(), 케이스()];
    const 본문: ProcedureBody = async () => {
      await test.case(a, () => { 차례.push('a'); throw new Error('목적지에 닿지 않았다'); });
      await test.case(b, async () => { 차례.push('b'); await 확인('b 확인', 1, 1)(); });
      await test.case(c, async () => { 차례.push('c'); await 확인('c 확인', 1, 2)(); });
    };

    try {
      const 결과 = await 프로시저단계(프로시저([a, b, c]), 본문, a.tcId)(입력({ game: game as unknown as ScenarioCaseInput['game'] }));

      expect(결과.cases?.map((r) => r.status)).toEqual(['FAIL', 'PASS', 'FAIL']);
      expect(차례).toEqual(['a', '목록', '거둠', 'b', '거둠', 'c', '거둠', '거둠']);
    } finally {
      vi.unstubAllEnvs();
      rmSync(폴더, { recursive: true, force: true });
    }
  });

  // 앞 케이스의 뒤로 가기가 앱을 닫으면 뒤 케이스가 다 홈 화면에서 시작했다 (MDA 작성 #16183) — 단독 실행과 같다
  it('앱 단계는 케이스 구간이 닫힐 때 시험 대상 앱이 앞에 없으면 앞으로 가져온다', async () => {
    const [a, b] = [케이스(), 케이스()];
    const 앞 = { 꾸러미: 'com.qa.app' };
    const 가져옴: string[] = [];
    const driver = {
      id: 'fake',
      capabilities: { appPackage: 'com.qa.app' },
      getCurrentPackage: async () => 앞.꾸러미,
      activateApp: async (꾸러미: string) => {
        가져옴.push(꾸러미);
        앞.꾸러미 = 꾸러미;
      },
    } as unknown as NonNullable<ScenarioCaseInput['driver']>;
    let b시작앞 = '';
    const 본문: ProcedureBody = async () => {
      await test.case(a, async () => {
        await test.step('뒤로 가기', async () => {
          앞.꾸러미 = 'com.sec.android.app.launcher';
          await verify('눌렀다', 1, 1);
        });
      });
      await test.case(b, async () => {
        await test.step('홈', async () => {
          b시작앞 = 앞.꾸러미;
          await verify('홈이 보인다', 1, 1);
        });
      });
    };

    await 프로시저단계(프로시저([a, b]), 본문, a.tcId)(입력({ driver }));

    expect(가져옴).toEqual(['com.qa.app']);
    expect(b시작앞).toBe('com.qa.app');
  });

  it('폰 연결이 없으면 케이스를 안 돌아 판정 줄이 없다', async () => {
    const a = 케이스();

    const 결과 = await 프로시저단계(프로시저([a]), vi.fn(), a.tcId)(입력({ driver: undefined }));

    expect(결과).toMatchObject({ failed: true, error: { message: 'DEMO-TP-701에 디바이스 연결이 없다' } });
    expect(결과.cases).toBeUndefined();
  });
});
