// 보류 케이스의 건너뛰기 등록과 android 케이스의 폰 실행 분기를 검사한다. Playwright 와 Appium 연결은 가짜로 바꿔 끼운다

import { beforeEach, describe, expect, it, vi } from 'vitest';

type Body = (fixtures: unknown, testInfo: unknown) => Promise<void>;

type Use = (session: { open(): Promise<unknown> }) => Promise<void>;
type Fixture = (deps: object, use: Use, testInfo?: object) => Promise<void>;

const pw = vi.hoisted(() => ({
  registered: [] as Body[],
  appRegistered: [] as Body[],
  fixtures: {} as Record<string, Fixture>,
  skip: vi.fn((condition: boolean) => {
    if (condition) throw new Error('skipped');
  }),
}));

const app = vi.hoisted(() => ({ openApp: vi.fn(), captureApp: vi.fn(), closeApp: vi.fn() }));

vi.mock('@playwright/test', () => ({
  test: Object.assign(
    (_title: string, body: Body) => {
      pw.registered.push(body);
    },
    {
      skip: pw.skip,
      extend: (fixtures: Record<string, Fixture>) => {
        // 웹 케이스의 page fixture(test.ts 웹테스트 · 실패 영상)는 본문 등록만 본다. 녹화는 live.test.ts · web-video.test.ts 가 본다
        if ('page' in fixtures) {
          return Object.assign(
            (_title: string, body: Body) => {
              pw.registered.push(body);
            },
            { skip: pw.skip },
          );
        }
        // Playwright 는 fixture 에도 testInfo 를 늘 넘긴다. 한도 없는 항목으로 둔다
        pw.fixtures = { appSession: (deps, use, info) => fixtures.appSession!(deps, use, { timeout: 0, ...info }) };
        return Object.assign(
          (_title: string, body: Body) => {
            pw.appRegistered.push(body);
          },
          { skip: pw.skip },
        );
      },
    },
  ),
}));

vi.mock('./app.js', () => app);
const 웹화면 = vi.hoisted(() => ({ 남기기: vi.fn(async () => {}) }));
vi.mock('./webEvidence.js', () => ({ 웹화면글을한번: () => 웹화면.남기기 }));

const { defineCase } = await import('./defineCase.js');
const { defineProcedure } = await import('./defineProcedure.js');
const { test } = await import('./test.js');
const { verify } = await import('./verify.js');
const { scenarioCase } = await import('./scenario.js');

const driver = { id: 'fake-driver' };

beforeEach(() => {
  pw.registered.length = 0;
  pw.appRegistered.length = 0;
  pw.fixtures = {};
  pw.skip.mockClear();
  app.openApp.mockReset().mockResolvedValue(driver);
  app.captureApp.mockReset();
  app.closeApp.mockReset().mockResolvedValue(undefined);
});

function androidSpec(extra: { held?: string; keepAppData?: boolean } = {}) {
  return defineCase({
    tcId: 'DEMO-A01',
    name: '앱 케이스',
    precondition: [],
    params: null,
    expected: null,
    platforms: ['android'],
    ...extra,
  });
}

// Playwright 는 fixture 를 쓰는 순간 만든다. 본문과 정리 단계를 같은 손잡이로 이어 준다
async function runApp(project: string): Promise<void> {
  await pw.fixtures.appSession({}, (session) =>
    pw.appRegistered[0]({ request: {}, appSession: session }, { project: { name: project } }),
  );
}

describe('test', () => {
  it('보류 케이스는 사유를 달고 본문을 돌리지 않는다', async () => {
    const spec = defineCase({
      tcId: 'DEMO-H01',
      name: '보류 케이스',
      precondition: [],
      params: null,
      expected: null,
      held: '보류 — 값이 없다',
    });
    const body = vi.fn();
    test(spec, body);

    await expect(pw.registered[0]({ page: {}, request: {} }, { project: { name: 'desktop' } })).rejects.toThrow('skipped');
    expect(pw.skip).toHaveBeenCalledWith(true, '보류 — 값이 없다');
    expect(body).not.toHaveBeenCalled();
  });

  it('verify.unread 를 부르면 남은 절차 없이 사유 UNREAD 로 건너뛴다(NA) · 앞 절차가 틀렸으면 Fail 이다', async () => {
    const 남은 = vi.fn();
    const 정보 = () => ({ project: { name: 'desktop' }, attach: vi.fn(async () => {}), setTimeout: vi.fn() });
    test(defineCase({ tcId: 'DEMO-U01', name: '못 읽음', precondition: [], params: null, expected: null }), async () => {
      await test.step('값을 읽는다', async () => {
        await verify.unread('값 비교', '값 오브젝트를 못 찾았다');
      });
      await test.step('남은 절차', 남은);
    });
    await expect(pw.registered.at(-1)!({ page: {}, request: {} }, 정보())).rejects.toThrow('skipped');
    expect(pw.skip).toHaveBeenLastCalledWith(true, 'UNREAD');
    expect(남은).not.toHaveBeenCalled();

    test(defineCase({ tcId: 'DEMO-U02', name: '틀린 뒤 못 읽음', precondition: [], params: null, expected: null }), async () => {
      await test.step('틀린 확인', async () => {
        await verify('값이 같다', 1, 2);
      });
      await test.step('값을 읽는다', async () => {
        await verify.unread('값 비교', '값 오브젝트를 못 찾았다');
      });
    });
    await expect(pw.registered.at(-1)!({ page: { isClosed: () => true }, request: {} }, 정보())).rejects.toThrow('검증 실패');
  });

  it('웹 케이스는 Fail 한 단계에서만 사진을 찍은 뒤 화면 글을 남긴다', async () => {
    웹화면.남기기.mockClear();
    test(defineCase({ tcId: 'DEMO-W01', name: '웹 Fail', precondition: [], params: null, expected: null }), async () => {
      await test.step('Pass 한 단계', async () => {});
      await test.step('틀린 확인', async () => {
        await verify('값이 같다', 1, 2);
      });
    });
    const 정보 = { project: { name: 'desktop' }, attach: vi.fn(async () => {}), setTimeout: vi.fn() };
    await expect(pw.registered.at(-1)!({ page: { isClosed: () => true }, request: {} }, 정보)).rejects.toThrow('검증 실패');
    expect(웹화면.남기기).toHaveBeenCalledTimes(1);
  });

  it('동작마다 쉬는 테스트 모드는 웹 케이스의 시험 한도를 다섯 배로 늘린다 — 정식 실행은 그대로다', async () => {
    const spec = defineCase({ tcId: 'DEMO-H02', name: '보류 케이스', precondition: [], params: null, expected: null, held: '보류' });
    test(spec, vi.fn());
    try {
      for (const [늦춤, 불림] of [['1000', [[150_000]]], ['', []]] as const) {
        vi.stubEnv('PLATFORM_SLOW_MO', 늦춤);
        const setTimeout = vi.fn();
        await expect(pw.registered[0]({ page: {}, request: {} }, { project: { name: 'desktop' }, timeout: 30_000, setTimeout })).rejects.toThrow('skipped');
        expect(setTimeout.mock.calls).toEqual(불림);
      }
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it('android 케이스는 extend 로 만든 test 에 page 없이 등록된다', () => {
    test(androidSpec(), vi.fn());

    expect(pw.registered).toHaveLength(0);
    expect(pw.appRegistered).toHaveLength(1);
    const asked = /^(?:async\s*)?\(?\s*\{([^}]*)\}/.exec(pw.appRegistered[0].toString())?.[1];
    expect(asked?.split(',').map((n) => n.trim())).toEqual(['request', 'appSession']);
  });

  it('android 가 아닌 프로젝트에서는 건너뛰고 Appium 에 붙지 않는다', async () => {
    test(androidSpec(), vi.fn());

    await expect(runApp('desktop')).rejects.toThrow('skipped');
    expect(pw.skip).toHaveBeenCalledWith(true, 'DEMO-A01은 PC 환경을 선언하지 않았다');
    expect(app.openApp).not.toHaveBeenCalled();
  });

  it('보류 android 케이스도 Appium 에 붙지 않는다', async () => {
    test(androidSpec({ held: '보류 — 값이 없다' }), vi.fn());

    await expect(runApp('android')).rejects.toThrow('skipped');
    expect(app.openApp).not.toHaveBeenCalled();
  });

  it('android 프로젝트면 본문이 driver 를 받고 page 를 꺼내면 던진다', async () => {
    const body = vi.fn();
    test(androidSpec(), body);

    await runApp('android');

    expect(app.openApp).toHaveBeenCalledTimes(1);
    const args = body.mock.calls[0][0] as { driver: unknown; page: unknown; driver2: unknown; game2: unknown };
    expect(args.driver).toBe(driver);
    expect(() => args.page).toThrow('DEMO-A01은 Android 앱 케이스라 page 가 없다 — driver 를 쓴다');
    expect(() => args.driver2).toThrow('DEMO-A01은 멀티 디바이스 케이스가 아니라 driver2 가 없다 — devices: 2 를 선언한다');
    expect(() => args.game2).toThrow('DEMO-A01은 멀티 디바이스 게임 항목이 아니라 game2 가 없다');
  });

  it('멀티 디바이스 케이스는 둘째 폰도 열어 본문에 driver2 로 주고 정리 단계가 둘 다 닫는다', async () => {
    vi.stubEnv('PLATFORM_DEVICE_UDID', 'R58M');
    vi.stubEnv('PLATFORM_DEVICE_UDID2', 'R3CW');
    const 둘째 = { id: 'fake-driver-2' };
    app.openApp.mockImplementation(async (env: Record<string, string | undefined>) => (env.PLATFORM_DEVICE_UDID === 'R3CW' ? 둘째 : driver));
    const body = vi.fn();
    test(defineCase({ tcId: 'DEMO-A02', name: '두 대 케이스', precondition: [], params: null, expected: null, platforms: ['android'], devices: 2 }), body);

    try {
      await runApp('android');
    } finally {
      vi.unstubAllEnvs();
    }

    const args = body.mock.calls[0][0] as { driver: unknown; driver2: unknown };
    expect(args.driver).toBe(driver);
    expect(args.driver2).toBe(둘째);
    expect(app.closeApp.mock.calls.map((c) => c[0])).toEqual([driver, 둘째]);
  });

  it('데이터 남기기를 고른 케이스만 그 설정으로 연결을 연다', async () => {
    test(androidSpec({ keepAppData: true }), vi.fn());
    await runApp('android');
    expect(app.openApp.mock.calls.at(-1)?.[1]).toEqual({ keepData: true });

    pw.appRegistered.length = 0;
    test(androidSpec(), vi.fn());
    await runApp('android');
    expect(app.openApp.mock.calls.at(-1)?.[1]).toEqual({ keepData: false });
  });

  it('게임 시나리오는 한도 · 연결 유지 한도를 끄고 끝 정리를 연결을 닫기 전에 돌린다', async () => {
    const 차례: string[] = [];
    app.closeApp.mockImplementation(async () => { 차례.push('닫기'); });
    const 정리 = vi.fn(async () => { 차례.push('정리'); });
    const spec = defineCase({ tcId: 'DEMO-GS-001', name: '임프 3마리 처치', precondition: [], params: null, expected: null, platforms: ['android'] });
    test(spec, async () => {
      await test.cleanup('부른 임프 치우기', 정리);
      차례.push('몸통');
    });
    const setTimeout = vi.fn();
    const attach = vi.fn(async () => {});
    await pw.fixtures.appSession({}, (session) =>
      pw.appRegistered[0]({ request: {}, appSession: session }, { project: { name: 'android' }, setTimeout, attach }),
    );
    expect(setTimeout).toHaveBeenCalledWith(0);
    expect(app.openApp.mock.calls.at(-1)?.[1]).toEqual({ keepData: false, noCommandTimeout: true });
    expect(차례).toEqual(['정리', '몸통', '정리', '닫기']);
    const 제목들 = attach.mock.calls.map((c) => (JSON.parse((c as unknown as [string, { body: string }])[1].body) as { title: string }).title);
    expect(제목들).toEqual(['시작 정리 — 부른 임프 치우기', '끝 정리 — 부른 임프 치우기']);
  });

  it('fixture 정리가 열린 연결을 닫고 안 열렸으면 건드리지 않는다', async () => {
    test(androidSpec(), vi.fn());

    await pw.fixtures.appSession({}, async (session) => {
      await session.open();
    });
    expect(app.closeApp).toHaveBeenCalledTimes(1);
    expect(app.closeApp).toHaveBeenCalledWith(driver);

    app.closeApp.mockClear();
    await pw.fixtures.appSession({}, async () => {});
    expect(app.closeApp).not.toHaveBeenCalled();
  });

  it('여는 중에 제한 시간이 끝나도 열린 뒤에 닫는다', async () => {
    test(androidSpec(), vi.fn());
    let opened: (d: typeof driver) => void = () => {};
    app.openApp.mockReturnValue(new Promise((resolve) => (opened = resolve)));

    let finished = false;
    const cleanup = pw.fixtures
      .appSession({}, async (session) => {
        void session.open();
      })
      .then(() => {
        finished = true;
      });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(finished).toBe(false);
    expect(app.closeApp).not.toHaveBeenCalled();

    opened(driver);
    await cleanup;
    expect(app.closeApp).toHaveBeenCalledTimes(1);
    expect(app.closeApp).toHaveBeenCalledWith(driver);
  });

  it('여는 것이 실패했으면 닫기를 시도하지 않고 닫지 못했다고도 알리지 않는다', async () => {
    test(androidSpec(), vi.fn());
    app.openApp.mockRejectedValue(new Error('PLATFORM_APP 이 필요하다'));
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});

    await pw.fixtures.appSession(
      {},
      async (session) => {
        await session.open().catch(() => {});
      },
      { status: 'failed' },
    );

    expect(app.closeApp).not.toHaveBeenCalled();
    expect(log).not.toHaveBeenCalled();
    log.mockRestore();
  });

  it('여는 도중 제한 시간이 끝나고 여는 것마저 실패하면 그 이유를 알린다', async () => {
    test(androidSpec(), vi.fn());
    app.openApp.mockRejectedValue(new Error('도우미 앱 설치 실패'));
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});

    await pw.fixtures.appSession(
      {},
      async (session) => {
        void session.open().catch(() => {});
      },
      { status: 'timedOut' },
    );

    expect(app.closeApp).not.toHaveBeenCalled();
    expect(log).toHaveBeenCalledWith(expect.stringContaining('[kit] Appium 연결을 열지 못했다: 도우미 앱 설치 실패'));
    log.mockRestore();
  });

  it('연결을 못 닫아도 판정을 덮지 않고 이유를 알린다', async () => {
    test(androidSpec(), vi.fn());
    app.closeApp.mockRejectedValue(new Error('세션 없음'));
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});

    await pw.fixtures.appSession({}, async (session) => {
      await session.open();
    });

    expect(log).toHaveBeenCalledWith(expect.stringContaining('[kit] Appium 연결을 닫지 못했다: 세션 없음'));
    log.mockRestore();
  });

  it('브라우저 케이스 본문이 driver 를 꺼내면 던진다', async () => {
    const body = vi.fn();
    test(defineCase({ tcId: 'DEMO-B01', name: '브라우저', precondition: [], params: null, expected: null }), body);

    await pw.registered[0]({ page: {}, request: {} }, { project: { name: 'desktop' } });

    const args = body.mock.calls[0][0] as { driver: unknown };
    expect(() => args.driver).toThrow('DEMO-B01은 브라우저 케이스라 driver 가 없다');
  });

  it('브라우저 케이스 인자는 펼쳐도 던지지 않고 driver 가 열거되지 않는다', async () => {
    const body = vi.fn();
    test(defineCase({ tcId: 'DEMO-B03', name: '브라우저', precondition: [], params: null, expected: null }), body);

    await pw.registered[0]({ page: {}, request: {} }, { project: { name: 'desktop' } });

    const args = body.mock.calls[0][0] as object;
    expect(() => ({ ...args })).not.toThrow();
    const { page: _page, ...rest } = args as { page: unknown };
    expect(Object.keys(rest)).not.toContain('driver');
    expect(Object.keys(args)).not.toContain('driver');
  });

  it('앱 케이스 인자도 펼쳐도 던지지 않고 page 가 열거되지 않는다', async () => {
    const body = vi.fn();
    test(androidSpec(), body);

    await runApp('android');

    const args = body.mock.calls[0][0] as object;
    expect(() => ({ ...args })).not.toThrow();
    expect(Object.keys(args)).not.toContain('page');
  });

  it('게임 시나리오 단계는 시작할 때 앞 단계가 restart 로 모아 둔 앞 게임 오류를 비운 뒤 오류 시작 번호를 받는다', async () => {
    const 차례: string[] = [];
    process.env.PLATFORM_SCENARIO_MODE = '1';
    try {
      test(defineCase({ tcId: 'DEMO-B03', name: '게임 부품', precondition: [], params: null, expected: null, platforms: ['android'] }), vi.fn());
    } finally {
      delete process.env.PLATFORM_SCENARIO_MODE;
    }
    const 게임 = {
      다시켜기전오류를꺼낸다: () => void 차례.push('비우기'),
      errors: async () => {
        차례.push('시작 번호');
        return { last: 0, errors: [] };
      },
      입력을거둔다: async () => {},
    };
    await scenarioCase('DEMO-B03')?.({
      driver: driver as never,
      game: 게임 as never,
      request: {} as never,
      platform: 'android',
      params: null,
      expected: null,
      skipSteps: [],
      seq: 0,
    });
    expect(차례).toEqual(['비우기', '시작 번호']);
  });

  it('멀티 디바이스 케이스는 시나리오 부품으로 본문을 돌지 않고 실패로 돌려준다 — 시나리오의 디바이스 연결은 하나다', async () => {
    const body = vi.fn();
    process.env.PLATFORM_SCENARIO_MODE = '1';
    try {
      test(defineCase({ tcId: 'DEMO-A03', name: '두 대 부품', precondition: [], params: null, expected: null, platforms: ['android'], devices: 2 }), body);
    } finally {
      delete process.env.PLATFORM_SCENARIO_MODE;
    }

    const 결과 = await scenarioCase('DEMO-A03')?.({ driver: driver as never, request: {} as never, platform: 'android', params: null, expected: null, skipSteps: [], seq: 0 });

    expect(결과?.error?.message).toBe('DEMO-A03은 멀티 디바이스 케이스라 E2E 시나리오 단계로 실행하지 못한다');
    expect(body).not.toHaveBeenCalled();
  });

  it('시나리오 부품 본문이 driver 를 꺼내면 던진다', async () => {
    const body = vi.fn();
    process.env.PLATFORM_SCENARIO_MODE = '1';
    try {
      test(defineCase({ tcId: 'DEMO-B02', name: '부품', precondition: [], params: null, expected: null }), body);
    } finally {
      delete process.env.PLATFORM_SCENARIO_MODE;
    }

    await scenarioCase('DEMO-B02')?.({
      page: {} as never,
      request: {} as never,
      platform: 'desktop',
      params: null,
      expected: null,
      skipSteps: [],
      seq: 0,
    });

    const args = body.mock.calls[0][0] as { driver: unknown };
    expect(() => args.driver).toThrow('DEMO-B02은 브라우저 케이스라 driver 가 없다');
  });

  it('스캔 때는 프로시저 파일도 Playwright 에 등록하지 않고 본문을 돌리지 않는다', () => {
    const body = vi.fn();
    vi.stubEnv('PLATFORM_SCAN', '1');
    try {
      test(defineProcedure({ procId: 'DEMO-TP-901', name: '흐름', platforms: ['android'], precondition: [], cases: [androidSpec()] }), body);
      test(androidSpec(), vi.fn());
    } finally {
      vi.unstubAllEnvs();
    }

    expect(pw.registered).toHaveLength(0);
    expect(pw.appRegistered).toHaveLength(0);
    expect(body).not.toHaveBeenCalled();
  });

  it('프로시저는 폰 테스트 하나로 등록되고, 시나리오 모드에서는 케이스 번호마다 부품으로 오른다', () => {
    const 흐름 = () => defineProcedure({ procId: 'DEMO-TP-902', name: '흐름', platforms: ['android'], precondition: [], cases: [androidSpec()] });

    test(흐름(), vi.fn());
    expect(pw.registered).toHaveLength(0);
    expect(pw.appRegistered).toHaveLength(1);

    vi.stubEnv('PLATFORM_SCENARIO_MODE', '1');
    try {
      test(흐름(), vi.fn());
    } finally {
      vi.unstubAllEnvs();
    }
    expect(pw.appRegistered).toHaveLength(1);
    expect(scenarioCase(androidSpec().tcId)).toBeTypeOf('function');
  });
});
