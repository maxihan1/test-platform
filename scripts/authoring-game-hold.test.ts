// 게임 할당 명령 — 주 디바이스부터 할당하고, 주가 10분 바쁘면 다음 디바이스로 (작성 §3.6 "★ 멀티 디바이스" "주 디바이스와 서브 디바이스")
import { existsSync, mkdtempSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { 게임할당, 할당차례 } from './authoring-game-hold.js';
import { 대기합ms } from './authoring-test-fix-budget.js';

describe('할당차례 — control-cli hold 에 줄 --udid 순서', () => {
  it('선택한 디바이스가 있으면 그 순서대로 — 첫째가 주 디바이스다', () => {
    expect(할당차례({ AUTHORING_DEVICES: 'R58N,R3CR, R58N' }, false)).toEqual(['R58N', 'R3CR']);
  });

  it('선택하지 않았거나 PC 면 --udid 없이 한 번 — VISION 이 빈 디바이스를 고른다', () => {
    expect(할당차례({}, false)).toEqual([undefined]);
    expect(할당차례({ AUTHORING_DEVICES: 'R58N' }, true)).toEqual([undefined]);
  });

  it('에이전트가 디바이스를 정해 줬으면(다시 켜기 전 에이전트) 그 디바이스만 — control-cli 의 open · release 가 그 값을 먼저 읽는다', () => {
    expect(할당차례({ AUTHORING_DEVICES: 'R58N,R3CR', PLATFORM_DEVICE_UDID: 'R58N' }, false)).toEqual([undefined]);
  });
});

describe('게임할당', () => {
  afterEach(() => vi.restoreAllMocks());

  const 할당 = (거절: string[], 코드 = 3) => vi.fn((인자: string[]) => (거절.includes(인자[인자.indexOf('--udid') + 1] ?? '') ? 코드 : 0));

  // 시계는 쉬는 만큼만 간다 — 할당 한 번은 시간이 안 든다
  const 기다림 = (시작 = 0) => {
    const 폴더 = mkdtempSync(join(tmpdir(), 'game-hold-'));
    const 결과폴더 = mkdtempSync(join(tmpdir(), 'game-hold-out-'));
    const 시계 = { t: 시작 };
    return { 폴더, 결과폴더, 지금: () => 시계.t, 쉬기: (ms: number) => void (시계.t += ms), 시계 };
  };
  const 기다림파일 = (폴더: string) => join(폴더, '.control-cli', 'main-wait');

  it('주 디바이스가 비어 있으면 주만 할당하고 0 — 서브는 부르지 않는다', () => {
    const 부름 = 할당([]);
    expect(게임할당({ AUTHORING_DEVICES: 'R58N,R3CR,PX7' }, [], 부름, 기다림())).toBe(0);
    expect(부름.mock.calls.map((c) => c[0])).toEqual([['hold', '--minutes', '30', '--udid', 'R58N']]);
  });

  it('주가 쓰이는 중이면 90초까지 다시 보고, 그래도 바쁘면 서브로 가지 않고 3 · 기다리는 중 줄 · 처음 거절 시각을 남긴다', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const w = 기다림(1_000);
    const 부름 = 할당(['R58N']);
    expect(게임할당({ AUTHORING_DEVICES: 'R58N,R3CR' }, [], 부름, w)).toBe(3);
    expect(부름.mock.calls.every((c) => c[0].includes('R58N'))).toBe(true);
    expect(w.시계.t - 1_000).toBeGreaterThanOrEqual(75_000);
    expect(w.시계.t - 1_000).toBeLessThanOrEqual(90_000);
    expect(console.error).toHaveBeenCalledWith(expect.stringMatching(/주 디바이스 R58N 를 기다리는 중/));
    expect(readFileSync(기다림파일(w.폴더), 'utf8')).toMatch(/^1000 \d+\n$/);
  });

  it('테스트 수정 예산 — 서브가 있으면 쉬는 만큼, 한 대뿐이면 앞 거절부터 다시 부를 때까지를 디바이스 대기로 적는다 (도메인/BTS "테스트 수정 묶음" 4)', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const w = 기다림(1_000);
    게임할당({ AUTHORING_DEVICES: 'R58N,R3CR', AUTHORING_GATE3_DIR: w.결과폴더 }, [], 할당(['R58N']), w);
    expect(대기합ms(w.결과폴더)).toBe(w.시계.t - 1_000);
    const 혼자 = 기다림(5_000);
    const env = { AUTHORING_DEVICES: 'R58N', AUTHORING_GATE3_DIR: 혼자.결과폴더 };
    expect(게임할당(env, [], 할당(['R58N']), 혼자)).toBe(3);
    expect(대기합ms(혼자.결과폴더)).toBe(0);
    혼자.시계.t += 40_000;
    expect(게임할당(env, [], 할당([]), 혼자)).toBe(0);
    expect(대기합ms(혼자.결과폴더)).toBe(40_000);
    혼자.시계.t += 10 * 60_000;
    expect(게임할당(env, [], 할당([]), 혼자)).toBe(0);
    expect(대기합ms(혼자.결과폴더)).toBe(40_000);
  });

  it('다음 부름에서 주가 비면 주를 할당하고 기다림 기록을 지운다', () => {
    const w = 기다림(100_000);
    mkdirSync(join(w.폴더, '.control-cli'), { recursive: true });
    writeFileSync(기다림파일(w.폴더), '1000 99000');
    expect(게임할당({ AUTHORING_DEVICES: 'R58N,R3CR' }, [], 할당([]), w)).toBe(0);
    expect(existsSync(기다림파일(w.폴더))).toBe(false);
  });

  it('처음 거절에서 10분이 지나도 주가 바쁘면 다음 빈 서브를 할당하고 주 디바이스 전환을 결과 폴더 사건으로 남긴다', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const w = 기다림(1_000 + 10 * 60_000);
    mkdirSync(join(w.폴더, '.control-cli'), { recursive: true });
    writeFileSync(기다림파일(w.폴더), `1000 ${10 * 60_000}`);
    const 부름 = 할당(['R58N', 'R3CR']);
    expect(게임할당({ AUTHORING_DEVICES: 'R58N,R3CR,PX7', AUTHORING_GATE3_DIR: w.결과폴더 }, [], 부름, w)).toBe(0);
    expect(부름.mock.calls.map((c) => c[0].at(-1))).toEqual(['R58N', 'R3CR', 'PX7']);
    expect(readFileSync(join(w.결과폴더, 'phone-plan-notes.txt'), 'utf8')).toBe('주전환\tR58N → PX7\n');
    expect(existsSync(기다림파일(w.폴더))).toBe(false);
  });

  it('3분 넘게 다시 부르지 않은 기다림 기록은 앞 단계 것이라 새로 센다', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const w = 기다림(1_000 + 20 * 60_000);
    mkdirSync(join(w.폴더, '.control-cli'), { recursive: true });
    writeFileSync(기다림파일(w.폴더), `1000 ${1_000 + 5 * 60_000}`);
    const 부름 = 할당(['R58N']);
    expect(게임할당({ AUTHORING_DEVICES: 'R58N,R3CR' }, [], 부름, w)).toBe(3);
    expect(부름.mock.calls.every((c) => c[0].includes('R58N'))).toBe(true);
  });

  it('10분 뒤 선택한 디바이스가 모두 거절하면 마지막 코드로 끝나고 알린다', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const w = 기다림(1_000 + 10 * 60_000);
    mkdirSync(join(w.폴더, '.control-cli'), { recursive: true });
    writeFileSync(기다림파일(w.폴더), `1000 ${10 * 60_000}`);
    expect(게임할당({ AUTHORING_DEVICES: 'R58N,R3CR' }, [], 할당(['R58N', 'R3CR']), w)).toBe(3);
    expect(console.error).toHaveBeenCalledWith(expect.stringMatching(/선택한 디바이스 2대/));
    // 기록이 남아 바로 다시 부르면 10분을 또 기다리지 않고 주를 한 번 본 뒤 서브로 간다
    const 부름 = 할당(['R58N']);
    expect(게임할당({ AUTHORING_DEVICES: 'R58N,R3CR' }, [], 부름, w)).toBe(0);
    expect(부름.mock.calls.map((c) => c[0].at(-1))).toEqual(['R58N', 'R3CR']);
  });

  it('사용 중 거절이 아닌 실패(종료 코드 1: 토큰 · 주소 · 닿지 못함)는 다음 디바이스도 같아 거기서 멈춘다', () => {
    const 부름 = 할당(['R58N'], 1);
    expect(게임할당({ AUTHORING_DEVICES: 'R58N,R3CR' }, [], 부름, 기다림())).toBe(1);
    expect(부름).toHaveBeenCalledTimes(1);
  });

  it('--pc 밖의 인자는 받지 않고 2 — --udid 를 조용히 버리고 다른 디바이스를 할당하지 않게', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const 부름 = 할당([]);
    expect(게임할당({ AUTHORING_DEVICES: 'R58N,R3CR' }, ['--udid', 'R3CR'], 부름)).toBe(2);
    expect(부름).not.toHaveBeenCalled();
    expect(console.error).toHaveBeenCalledWith(expect.stringMatching(/npx control-cli hold --udid/));
  });

  it('PC 는 --pc 를 넘기고 --udid 없이 한 번', () => {
    const 부름 = 할당([]);
    expect(게임할당({ AUTHORING_DEVICES: 'R58N' }, ['--pc'], 부름)).toBe(0);
    expect(부름.mock.calls.map((c) => c[0])).toEqual([['hold', '--minutes', '30', '--pc']]);
  });
});
