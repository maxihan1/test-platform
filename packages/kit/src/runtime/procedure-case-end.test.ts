// 프로시저 케이스 구간이 닫힐 때의 정리를 본다. 눌러 둔 입력 거두기 · Pass 가 아닌 케이스의 오브젝트 목록 (공통/3 "게임 테스트 타입" · 도메인/게임 §3.10 "실행 결과").
// 게임은 kit 의 진짜 openGame 을 가짜 게임 연결에 붙여 쓴다. 입력 거두기가 실제로 보내는 명령까지 본다

import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Body, Fixture } from './procedure-fake.js';

const pw = vi.hoisted(() => ({ appRegistered: [] as Body[], fixtures: {} as Record<string, Fixture> }));
const 기록 = vi.hoisted(() => [] as string[]);
const 연결 = vi.hoisted(() => ({ 화면: '가방 창', 터치답: true }));

vi.mock('@playwright/test', () => ({
  test: Object.assign(() => {}, {
    skip: () => {},
    extend: (fixtures: Record<string, Fixture>) => {
      pw.fixtures = fixtures;
      return Object.assign((_t: string, body: Body) => pw.appRegistered.push(body), { skip: () => {} });
    },
  }),
}));
vi.mock('./app.js', () => ({ closeApp: vi.fn(async () => {}), captureApp: vi.fn(async () => undefined), openApp: vi.fn(), readDevice: vi.fn() }));
// 폰 연결만 가짜로 바꾼다. 게임은 진짜 openGame 을 가짜 게임 연결에 붙인 것을 준다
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
    폰을연다: async () => ({ driver: { sessionId: 'x' }, game: await openGame({ PLATFORM_ENGINE: 'GAME' }, 길 as never) }),
    두대를연다: async () => { throw new Error('안 씀'); },
    폰을찍는다: async () => undefined,
  };
});

const { 가짜정보, 돌린다, 장부를비운다, 케이스, 판정들, 확인, 흐름 } = await import('./procedure-fake.js');
const { test } = await import('./test.js');
const { verify } = await import('./verify.js');

beforeEach(() => {
  pw.appRegistered.length = 0;
  기록.length = 0;
  Object.assign(연결, { 화면: '가방 창', 터치답: true });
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
