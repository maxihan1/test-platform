// 케이스 구간 안에서 깨진 뒤 이어 가기 · 프로시저 공통 준비 구간 · 가운데부터 돌기(PLATFORM_START_CASE) · 이어 도는 케이스의 기다림 상한을 검사한다. Playwright · Appium 연결은 가짜로 바꿔 끼운다
// 케이스 판정 표는 procedure.test.ts 에 있다

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import type { Body, Fixture } from './procedure-fake.js';

const pw = vi.hoisted(() => ({ appRegistered: [] as Body[], fixtures: {} as Record<string, Fixture> }));
const app = vi.hoisted(() => ({ openApp: vi.fn(), captureApp: vi.fn(), closeApp: vi.fn(), readDevice: vi.fn() }));

vi.mock('@playwright/test', () => ({
  test: Object.assign(() => {}, {
    skip: () => {},
    extend: (fixtures: Record<string, Fixture>) => {
      pw.fixtures = fixtures;
      return Object.assign((_title: string, body: Body) => pw.appRegistered.push(body), { skip: () => {} });
    },
  }),
}));
vi.mock('./app.js', () => app);

const { 깨짐, 낸판정들, 돌린다, 장부를비운다, 장부를잡는다, 절차들, 케이스, 판정들, 확인, 흐름 } = await import('./procedure-fake.js');
const { test } = await import('./test.js');
const { runScope, 기다림한도, 이어도는기다림상한 } = await import('./context.js');

beforeEach(() => {
  pw.appRegistered.length = 0;
  장부를비운다();
  app.openApp.mockReset().mockResolvedValue({ id: 'fake-driver' });
  app.closeApp.mockReset().mockResolvedValue(undefined);
  app.captureApp.mockReset().mockResolvedValue(undefined);
  app.readDevice.mockReset().mockResolvedValue({ model: null, osVersion: null, appVersion: null });
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('공통 준비 구간', () => {
  it('여기서 깨지면 처음 도는 케이스의 실패이고 흐름이 멈춘다 — 남은 케이스는 Blocked 다', async () => {
    const [a, b] = [케이스(), 케이스()];
    흐름([a, b], async () => {
      await 깨짐('로그인한다', '로그인 화면이 안 뜬다')();
      await test.case(a, 확인('안 도는 확인', 1, 1));
      await test.case(b, 확인('안 도는 확인 2', 1, 1));
    });

    await 돌린다(pw);

    expect(판정들()).toEqual([[a.tcId, 'FAIL', '로그인 화면이 안 뜬다'], [b.tcId, 'NA', 'BLOCKED', a.tcId]]);
  });
});

describe('케이스 구간 안에서 깨진 뒤', () => {
  it('앞 케이스가 다 통과면 케이스 구간 안에서 깨져도 그 케이스의 실패이고 다음 케이스는 돈다', async () => {
    const [a, b, c] = [케이스(), 케이스(), 케이스()];
    흐름([a, b, c], async () => {
      await test.case(a, 확인('맞는 확인', 1, 1));
      await test.case(b, 깨짐('화면을 연다', '요소를 찾지 못했다'));
      await test.case(c, 확인('셋째 확인', 1, 1));
    });

    await 돌린다(pw);

    expect(판정들()).toEqual([[a.tcId, 'PASS'], [b.tcId, 'FAIL', '요소를 찾지 못했다'], [c.tcId, 'PASS']]);
  });

  it('첫 판정 확인 뒤의 blocker 가 틀리면 앞에 실패가 있어도 그 케이스의 실패다', async () => {
    const [a, b, c] = [케이스(), 케이스(), 케이스()];
    흐름([a, b, c], async () => {
      await test.case(a, 확인('틀린 확인', 1, 2));
      await test.case(b, async () => {
        await 확인('맞는 확인', 1, 1)();
        await 확인('저장됐나', 1, 2, { blocker: true })();
        await 확인('안 도는 확인', 1, 1)();
      });
      await test.case(c, 확인('셋째 확인', 1, 1));
    });

    const { testInfo } = await 돌린다(pw);

    expect(판정들()).toEqual([[a.tcId, 'FAIL'], [b.tcId, 'FAIL'], [c.tcId, 'PASS']]);
    expect(절차들(testInfo).map((s) => s[1])).not.toContain('안 도는 확인');
  });

  it('판정 확인만 틀린 실패 뒤에는 기다림을 줄이지 않는다 — 화면 상태는 맞을 수 있다', async () => {
    const waitUntil = vi.fn(async () => true);
    app.openApp.mockResolvedValue({ id: 'fake-driver', waitUntil });
    const [a, b] = [케이스(), 케이스()];
    흐름([a, b], async ({ driver }) => {
      await test.case(a, 확인('틀린 확인', 1, 2));
      await test.case(b, async () => {
        await test.step('기다린다', async () => {
          await driver.waitUntil(async () => true, { timeout: 120_000 });
        });
        await 확인('둘째 확인', 1, 1)();
      });
    });

    await 돌린다(pw);

    expect(waitUntil.mock.calls.map((c) => (c as unknown[])[1])).toEqual([{ timeout: 120_000 }]);
  });
});

describe('가운데부터 돌기 — PLATFORM_START_CASE', () => {
  it('정리와 공통 준비 구간을 돈 뒤 시작 케이스 앞은 SKIPPED 로 남기고 구간도 그 사이 절차도 돌지 않는다 — 앞 절차는 시작 케이스에 붙는다', async () => {
    const 계정 = 케이스({ params: z.object({ loginId: z.string().default('qa') }) });
    const [b, c, d] = [케이스(), 케이스(), 케이스()];
    vi.stubEnv('PLATFORM_START_CASE', c.tcId);
    const 안돈다 = vi.fn();
    let 로그인값: unknown;
    흐름([계정, b, c, d], async ({ params }) => {
      await test.cleanup('지난 글을 지운다', async () => {});
      await test.step('로그인한다', async () => {
        로그인값 = params;
      });
      await test.case(계정, 안돈다);
      await test.step('둘째 화면을 연다', 안돈다);
      await test.case(b, 안돈다);
      await test.step('셋째 화면을 연다', async () => {});
      await test.case(c, 확인('셋째 확인', 1, 1));
      await test.case(d, 확인('넷째 확인', 1, 1));
    });

    const { testInfo, 던짐 } = await 돌린다(pw);

    expect(판정들()).toEqual([[계정.tcId, 'NA', 'SKIPPED'], [b.tcId, 'NA', 'SKIPPED'], [c.tcId, 'PASS'], [d.tcId, 'PASS']]);
    expect(낸판정들(testInfo).slice(0, 2)).toEqual([[계정.tcId, 'NA', 'SKIPPED'], [b.tcId, 'NA', 'SKIPPED']]);
    expect(안돈다).not.toHaveBeenCalled();
    // 첫 케이스를 건너뛰어도 본문은 그 케이스의 입력값으로 로그인한다
    expect(로그인값).toEqual({ loginId: 'qa' });
    expect(절차들(testInfo).filter((s) => s[2] === c.tcId).map((s) => s[1])).toEqual(['시작 정리 — 지난 글을 지운다', '로그인한다', '셋째 화면을 연다', '셋째 확인']);
    // 건너뛴 케이스는 실패로 치지 않는다
    expect(던짐).toBeUndefined();
  });

  it('건너뛴 케이스는 막은 케이스가 아니다 — 시작 케이스의 시작 상태 확인이 틀리면 Blocked 가 아니라 실패다', async () => {
    const [a, b] = [케이스(), 케이스()];
    vi.stubEnv('PLATFORM_START_CASE', b.tcId);
    흐름([a, b], async () => {
      await test.step('로그인한다', async () => {});
      await test.case(a, 확인('틀린 확인', 1, 2));
      await test.case(b, 확인('사진이 붙어 있나', 1, 2, { blocker: true }));
    });

    await 돌린다(pw);

    expect(판정들()).toEqual([[a.tcId, 'NA', 'SKIPPED'], [b.tcId, 'FAIL']]);
  });

  it('공통 준비 구간에 절차가 없는 옛 파일은 처음부터 돈다 — 시작 정리는 첫 케이스로 옮긴다', async () => {
    const [a, b] = [케이스(), 케이스()];
    vi.stubEnv('PLATFORM_START_CASE', b.tcId);
    흐름([a, b], async () => {
      await test.cleanup('지난 글을 지운다', async () => {});
      await test.case(a, 확인('첫 확인', 1, 1));
      await test.case(b, 확인('둘째 확인', 1, 1));
    });

    await 돌린다(pw);

    expect(판정들()).toEqual([[a.tcId, 'PASS'], [b.tcId, 'PASS']]);
    const 장부 = (await import('./procedure-fake.js')).장부();
    expect(장부?.results[0]?.steps.map((s) => [s.title, s.tcId])).toEqual([['시작 정리 — 지난 글을 지운다', a.tcId], ['첫 확인', a.tcId]]);
  });

  it('공통 준비 구간에 절차가 없는 옛 파일이 시작 전에 깨지면 첫 케이스의 실패다 — 앞 케이스를 건너뛰지 않는다', async () => {
    const [a, b] = [케이스(), 케이스()];
    vi.stubEnv('PLATFORM_START_CASE', b.tcId);
    흐름([a, b], vi.fn());
    app.openApp.mockImplementation(async () => {
      장부를잡는다();
      throw new Error('PLATFORM_APP 이 필요하다');
    });

    await 돌린다(pw);

    expect(판정들()).toEqual([[a.tcId, 'FAIL', 'PLATFORM_APP 이 필요하다'], [b.tcId, 'NA', 'BLOCKED', a.tcId]]);
  });

  it('번호가 프로시저에 없거나 보류 케이스면 돌기 전에 던진다 — 다 건너뛰어 Pass 가 되지 않게', async () => {
    const [a, h] = [케이스(), 케이스({ held: '보류 — 값이 없다' })];
    const 본문 = vi.fn();
    흐름([a, h], 본문);

    vi.stubEnv('PLATFORM_START_CASE', 'DEMO-FN-999');
    expect(String((await 돌린다(pw)).던짐)).toContain('PLATFORM_START_CASE=DEMO-FN-999 는 이 프로시저에 없거나 입력이 필요한 케이스다');
    vi.stubEnv('PLATFORM_START_CASE', h.tcId);
    expect(String((await 돌린다(pw)).던짐)).toContain(`PLATFORM_START_CASE=${h.tcId}`);
    expect(본문).not.toHaveBeenCalled();
    expect(app.openApp).not.toHaveBeenCalled();
  });
});

describe('이어 도는 케이스의 기다림 상한', () => {
  const 런 = (proc: object, judged = false) => ({ seq: 0, failed: false, stopped: false, phase: { started: true, inStep: 0, judged }, proc, capture: async () => undefined, emit: async () => {} }) as never;

  it('앞 케이스가 깨진 뒤 test.case 안 준비 구간에서만 30초로 줄인다 — 짧은 한도는 그대로다', () => {
    const 잴 = (proc: object, judged?: boolean): number => runScope.run(런(proc, judged), () => 기다림한도(120_000));
    expect(잴({ 구간안: true, 이어돎: true })).toBe(이어도는기다림상한);
    expect(runScope.run(런({ 구간안: true, 이어돎: true }), () => 기다림한도(5_000))).toBe(5_000);
    // 앞이 다 괜찮다 · 케이스 사이 절차 · 첫 판정 확인 뒤 · 프로시저 밖은 그대로다
    expect(잴({ 구간안: true })).toBe(120_000);
    expect(잴({ 구간안: false, 이어돎: true })).toBe(120_000);
    expect(잴({ 구간안: true, 이어돎: true }, true)).toBe(120_000);
    expect(기다림한도(120_000)).toBe(120_000);
  });

  it('앱 연결의 driver.waitUntil 도 그 자리에서 30초로 줄인다', async () => {
    const waitUntil = vi.fn(async () => true);
    app.openApp.mockResolvedValue({ id: 'fake-driver', waitUntil });
    const [a, b, c] = [케이스(), 케이스(), 케이스()];
    흐름([a, b, c], async ({ driver }) => {
      await test.case(a, async () => {
        await test.step('기다린다', async () => {
          await driver.waitUntil(async () => true, { timeout: 120_000 });
        });
        await 확인('첫 확인', 1, 1)();
      });
      await test.case(b, 깨짐('화면을 연다', '요소를 찾지 못했다'));
      await test.case(c, async () => {
        await test.step('기다린다 2', async () => {
          await driver.waitUntil(async () => true, { timeout: 120_000 });
        });
        await 확인('셋째 확인', 1, 1)();
      });
    });

    await 돌린다(pw);

    expect(waitUntil.mock.calls.map((c) => (c as unknown[])[1])).toEqual([{ timeout: 120_000 }, { timeout: 30_000 }]);
  });
});
