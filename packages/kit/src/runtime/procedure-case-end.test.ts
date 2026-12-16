// 프로시저 케이스 구간이 닫힐 때의 정리를 본다. 눌러 둔 입력 거두기 · Pass 가 아닌 케이스의 오브젝트 목록 · 둘째 디바이스 함수 기록 (공통/3 "게임 테스트 타입" · 도메인/게임 §3.10 "실행 결과").
// 게임은 kit 의 진짜 openGame 을 가짜 게임 연결에 붙여 쓴다. 입력 거두기가 실제로 보내는 명령까지 본다

import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Body, Fixture } from './procedure-fake.js';

const pw = vi.hoisted(() => ({ appRegistered: [] as Body[], fixtures: {} as Record<string, Fixture> }));
const 기록 = vi.hoisted(() => [] as string[]);
const 연결 = vi.hoisted(() => ({ 화면: '가방 창', 터치답: true, 앱: undefined as object | undefined, 앱2: undefined as object | undefined, 게임폰: undefined as object | undefined, 작성폴더: undefined as string | undefined }));

vi.mock('@playwright/test', () => ({
  test: Object.assign(() => {}, {
    skip: () => {},
    // 작성 중 실행(테스트 실행기 없이)의 기록 폴더. 없으면 Playwright 테스트 밖처럼 던진다
    info: () => {
      if (연결.작성폴더 === undefined) throw new Error('테스트 밖');
      return { outputDir: 연결.작성폴더 };
    },
    extend: (fixtures: Record<string, Fixture>) => {
      pw.fixtures = fixtures;
      return Object.assign((_t: string, body: Body) => pw.appRegistered.push(body), { skip: () => {} });
    },
  }),
}));
vi.mock('./app.js', () => ({ closeApp: vi.fn(async () => {}), captureApp: vi.fn(async () => undefined), openApp: vi.fn(), readDevice: vi.fn() }));
// 폰 연결만 가짜로 바꾼다. 앱 항목은 받은 가짜 연결을, 게임 항목은 진짜 openGame 을 가짜 게임 연결에 붙인 것을 준다
vi.mock('./phone.js', async () => {
  const { openGame } = await import('./game.js');
  const 길 = async (cmd: Record<string, unknown>): Promise<Record<string, unknown>> => {
    if (cmd.cmd === 'ping') return { ok: true };
    if (cmd.cmd === 'errors') return { ok: true, errors: [], last: 0 };
    기록.push(`${String(cmd.cmd)}${cmd.key === undefined ? '' : ` ${String(cmd.key)}`}`);
    if (cmd.cmd === 'tree') return { ok: true, scene: 'Main', screen: [1, 1], tree: [{ name: 'Canvas', children: [{ name: 연결.화면, children: [] }] }] };
    if (cmd.cmd === 'find') return { ok: true, found: false };
    if (cmd.cmd === 'touch-down' && !연결.터치답) throw new Error('게임이 8초 안에 답하지 않았다');
    if (cmd.cmd === 'touch-down') return { ok: true, finger: 10 };
    return { ok: true };
  };
  return {
    폰을연다: async () => (연결.앱 !== undefined ? { driver: 연결.앱 } : { driver: 연결.게임폰 ?? { sessionId: 'x' }, game: await openGame({ PLATFORM_ENGINE: 'GAME' }, 길 as never) }),
    두대를연다: async () => [{ driver: 연결.앱 }, { driver: 연결.앱2 }],
    폰을찍는다: async () => undefined,
  };
});

const { 가짜정보, 돌린다, 장부를비운다, 케이스, 판정들, 확인, 흐름 } = await import('./procedure-fake.js');
const { defineCase } = await import('./defineCase.js');
const { 홈화면 } = await import('./fixtures/pages/home.page.js');
const { test } = await import('./test.js');
const { verify } = await import('./verify.js');

/** 찾기 · 누르기가 바로 되는 가짜 앱 연결. 화면 파일 함수가 부르는 $ 사슬만 받는다 */
const 가짜앱 = (): object => {
  const 요소 = { elementId: 'e1', click: async () => {} };
  return { $: () => Object.assign(Promise.resolve(요소), { click: async () => {} }) };
};

/** 리포터로 흘린 절차마다 [제목, 지난 함수] */
function 절차함수(testInfo: ReturnType<typeof 가짜정보>): unknown[][] {
  return testInfo.attach.mock.calls
    .filter(([이름]) => 이름 === 'platform-step')
    .map(([, 첨부]) => JSON.parse((첨부 as { body: string }).body) as { title: string; gameFns?: string[] })
    .map((s) => [s.title, s.gameFns]);
}

beforeEach(() => {
  pw.appRegistered.length = 0;
  기록.length = 0;
  Object.assign(연결, { 화면: '가방 창', 터치답: true, 앱: undefined, 앱2: undefined, 게임폰: undefined, 작성폴더: undefined });
  장부를비운다();
  vi.stubEnv('PLATFORM_ENGINE', 'GAME');
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('케이스 사이 입력 정리', () => {
  it('케이스가 키를 눌러 둔 채 예외로 중단돼도 다음 케이스 전에 그 키를 뗀다', async () => {
    const [a, b] = [케이스(), 케이스()];
    흐름([a, b], async ({ game }) => {
      await test.case(a, async () => {
        await test.step('W 를 누른 채 목적지까지 걷는다', async () => {
          await game.keyDown('W');
          throw new Error('목적지에 3초 안에 닿지 않았다');
        });
      });
      await test.case(b, async () => {
        await test.step('상점 버튼을 누른다', async () => {
          기록.push('케이스 B');
          await verify('제자리에 서 있다', 1, 1);
        });
      });
    });

    await 돌린다(pw);

    expect(판정들().map((r) => r[1])).toEqual(['FAIL', 'PASS']);
    expect(기록).toEqual(['key-down W', 'key-up W', '케이스 B']);
  });

  it('누르기 답을 못 받은 손가락은 번호를 몰라 다음 케이스 전에 입력 거두기로 거둔다', async () => {
    연결.터치답 = false;
    const [a, b] = [케이스(), 케이스()];
    흐름([a, b], async ({ game }) => {
      await test.case(a, async () => {
        await test.step('공격 버튼을 누른 채 말풍선을 본다', async () => {
          await game.touchDown('/Canvas/공격');
        });
      });
      await test.case(b, async () => {
        await test.step('상점 버튼을 누른다', async () => {
          기록.push('케이스 B');
          await verify('제자리에 서 있다', 1, 1);
        });
      });
    });

    await 돌린다(pw);

    expect(기록).toEqual(['touch-down', 'input-reset', '케이스 B']);
  });
});

describe('Pass 가 아닌 케이스의 오브젝트 목록', () => {
  it('케이스 구간이 닫힌 순간의 목록을 그 케이스 이름의 파일로 남긴다. 뒤 케이스가 화면을 바꿔도 그대로다', async () => {
    const 폴더 = mkdtempSync(join(tmpdir(), 'kit-case-tree-'));
    vi.stubEnv('PLATFORM_RUN_ID', '5');
    vi.stubEnv('PLATFORM_HISTORY_ID', '7');
    vi.stubEnv('PLATFORM_ARTIFACTS_DIR', 폴더);
    const [a, b, c] = [케이스(), 케이스(), 케이스()];
    흐름([a, b, c], async ({ game }) => {
      await test.case(a, 확인('가방이 열렸다', 1, 1));
      await test.case(b, async () => {
        await test.step('가방에서 물약 칸을 누른다', async () => {
          if ((await game.find('/Canvas/가방 창/물약 칸')) === null) throw new Error('물약 칸을 찾지 못했다');
        });
      });
      await test.case(c, async () => {
        await test.step('가방을 닫고 상점을 연다', async () => {
          연결.화면 = '상점 창';
          await verify('상점 칸이 3개다', 2, 3);
        });
      });
    });

    try {
      await 돌린다(pw, 가짜정보({ status: 'failed', expectedStatus: 'passed' }));

      expect(판정들().map((r) => r[1])).toEqual(['PASS', 'FAIL', 'FAIL']);
      const farm = join(폴더, 'runs', '5', '7', 'farm');
      expect(readdirSync(farm).sort()).toEqual([`game-tree-${b.tcId}.txt`, `game-tree-${c.tcId}.txt`, 'game-tree.txt'].sort());
      const b목록 = readFileSync(join(farm, `game-tree-${b.tcId}.txt`), 'utf8');
      expect(b목록).toContain('/Canvas/가방 창');
      expect(b목록).not.toContain('상점 창');
      expect(readFileSync(join(farm, `game-tree-${c.tcId}.txt`), 'utf8')).toContain('/Canvas/상점 창');
    } finally {
      rmSync(폴더, { recursive: true, force: true });
    }
  });
});

describe('앱 Fail 화면 구조', () => {
  beforeEach(() => {
    vi.stubEnv('PLATFORM_ENGINE', '');
  });

  it('Fail 난 단계의 화면 구조를 그 케이스 파일로 남긴다. 케이스 끝(다음 단계의 뒤로 가기 뒤) 화면으로 덮어쓰지 않는다(MDA 작성 #16262 TP-220)', async () => {
    const 폴더 = mkdtempSync(join(tmpdir(), 'kit-app-screen-'));
    연결.작성폴더 = 폴더;
    const 화면 = { 지금: '필터 팝업' };
    연결.앱 = { capabilities: { appPackage: 'com.qa.app' }, getCurrentPackage: async () => 'com.qa.app', getPageSource: async () => `<hierarchy>${화면.지금}</hierarchy>` };
    const [a, b] = [케이스(), 케이스()];
    흐름([a, b], async () => {
      await test.case(a, async () => {
        await test.step('필터를 연다', async () => {
          await verify('답글 보기가 켜져 있다', false, true);
        });
        await test.step('뒤로 간다', async () => {
          화면.지금 = '프로필';
        });
      });
      await test.case(b, 확인('프로필이 보인다', 1, 1));
    });

    try {
      await 돌린다(pw, 가짜정보({ status: 'failed', expectedStatus: 'passed' }));

      expect(판정들().map((r) => r[1])).toEqual(['FAIL', 'PASS']);
      expect(readFileSync(join(폴더, `app-screen-${a.tcId}.xml`), 'utf8')).toContain('필터 팝업');
      expect(readdirSync(폴더)).not.toContain(`app-screen-${b.tcId}.xml`);
    } finally {
      rmSync(폴더, { recursive: true, force: true });
    }
  });
});

// 앞 케이스의 뒤로 가기가 앱을 닫으면 뒤 케이스들이 홈 화면에서 시작해 줄줄이 깨졌다 (MDA 작성 #16183 COMPOSE-081 · 083 · THREAD-011 · 012 등)
describe('케이스 사이 앱 앞에 두기', () => {
  function 앞을아는앱(앞: { 꾸러미: string }) {
    const 가져옴: string[] = [];
    const 앱 = {
      capabilities: { appPackage: 'com.qa.app' },
      getCurrentPackage: async () => 앞.꾸러미,
      activateApp: async (꾸러미: string) => {
        가져옴.push(꾸러미);
        기록.push('앱을 앞으로');
        앞.꾸러미 = 꾸러미;
      },
    };
    return { 앱, 가져옴 };
  }

  beforeEach(() => {
    vi.stubEnv('PLATFORM_ENGINE', '');
  });

  it('케이스가 앱을 닫고 완료되면 다음 케이스 전에 시험 대상 앱을 앞으로 가져온다', async () => {
    const 앞 = { 꾸러미: 'com.qa.app' };
    const { 앱, 가져옴 } = 앞을아는앱(앞);
    연결.앱 = 앱;
    const [a, b] = [케이스(), 케이스()];
    흐름([a, b], async () => {
      await test.case(a, async () => {
        await test.step('뒤로 가기를 누른다', async () => {
          앞.꾸러미 = 'com.sec.android.app.launcher';
          await verify('뒤로 가기를 눌렀다', 1, 1);
        });
      });
      await test.case(b, async () => {
        await test.step('홈 탭을 누른다', async () => {
          기록.push(`케이스 B 시작 앞 화면 ${앞.꾸러미}`);
          await verify('홈이 보인다', 1, 1);
        });
      });
    });

    await 돌린다(pw);

    expect(가져옴).toEqual(['com.qa.app']);
    expect(기록).toEqual(['앱을 앞으로', '케이스 B 시작 앞 화면 com.qa.app']);
  });

  it('앱이 앞에 있으면 아무것도 하지 않는다', async () => {
    const { 앱, 가져옴 } = 앞을아는앱({ 꾸러미: 'com.qa.app' });
    연결.앱 = 앱;
    const [a, b] = [케이스(), 케이스()];
    흐름([a, b], async () => {
      await test.case(a, 확인('홈이 보인다', 1, 1));
      await test.case(b, 확인('홈이 보인다', 1, 1));
    });

    await 돌린다(pw);

    expect(가져옴).toEqual([]);
    expect(판정들().map((r) => r[1])).toEqual(['PASS', 'PASS']);
  });

  it('앱을 앞으로 가져오다 던져도 흐름을 중단하지 않고 다음 케이스로 간다', async () => {
    const { 앱 } = 앞을아는앱({ 꾸러미: 'com.sec.android.app.launcher' });
    연결.앱 = { ...앱, activateApp: async () => Promise.reject(new Error('instrumentation 이 죽었다')) };
    const [a, b] = [케이스(), 케이스()];
    흐름([a, b], async () => {
      await test.case(a, 확인('홈이 보인다', 1, 1));
      await test.case(b, 확인('홈이 보인다', 1, 1));
    });

    await 돌린다(pw);

    expect(판정들().map((r) => r[1])).toEqual(['PASS', 'PASS']);
  });

  it('게임은 앞 화면을 묻지 않는다 — 끄고 켜기는 게임 준비 절차가 맡는다', async () => {
    vi.stubEnv('PLATFORM_ENGINE', 'GAME');
    const 물음 = vi.fn(async () => 'com.sec.android.app.launcher');
    연결.게임폰 = { sessionId: 'x', capabilities: { appPackage: 'com.qa.game' }, getCurrentPackage: 물음, activateApp: vi.fn() };
    const [a, b] = [케이스(), 케이스()];
    흐름([a, b], async () => {
      await test.case(a, 확인('가방이 열렸다', 1, 1));
      await test.case(b, 확인('가방이 열렸다', 1, 1));
    });

    await 돌린다(pw);

    expect(물음).not.toHaveBeenCalled();
  });
});

describe('둘째 디바이스 함수 기록', () => {
  beforeEach(() => {
    vi.stubEnv('PLATFORM_ENGINE', '');
    연결.앱 = 가짜앱();
    연결.앱2 = 가짜앱();
  });

  it('멀티 디바이스 앱 프로시저는 driver2 로 부른 화면 파일 함수도 절차 기록에 남긴다', async () => {
    const a = 케이스();
    흐름(
      [a],
      async ({ driver2 }) => {
        await test.case(a, async () => {
          await test.step('상대 디바이스에서 홈을 연다', async () => {
            await 홈화면.열기(driver2);
          });
        });
      },
      { devices: 2 },
    );

    const { testInfo } = await 돌린다(pw);

    expect(절차함수(testInfo)).toEqual([['상대 디바이스에서 홈을 연다', ['홈화면.열기']]]);
  });

  it('멀티 디바이스 단일 케이스도 driver2 로 부른 화면 파일 함수를 남긴다', async () => {
    test(defineCase({ tcId: 'DEMO-A90', name: '두 대 케이스', precondition: [], params: null, expected: null, platforms: ['android'], devices: 2 }), async ({ driver2 }) => {
      await test.step('상대 디바이스에서 홈을 연다', async () => {
        await 홈화면.열기(driver2);
      });
    });

    const { testInfo } = await 돌린다(pw);

    expect(절차함수(testInfo)).toEqual([['상대 디바이스에서 홈을 연다', ['홈화면.열기']]]);
  });
});
