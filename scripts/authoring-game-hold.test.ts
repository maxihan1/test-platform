// 게임 할당 명령 — 선택한 디바이스를 차례로 할당해 보는 순서 (작성 §3.6 "★ 멀티 디바이스" "디바이스 고르기")
import { afterEach, describe, expect, it, vi } from 'vitest';

import { 게임할당, 할당차례 } from './authoring-game-hold.js';

describe('할당차례 — control-cli hold 에 줄 --udid 순서', () => {
  it('선택한 디바이스가 있으면 그 순서대로 하나씩 — 바쁜 디바이스가 거절하면 다음 디바이스로 간다', () => {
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

  it('사용 중 거절(종료 코드 3)이면 다음 선택 디바이스로 가고, 할당되면 멈추고 0', () => {
    const 부름 = 할당(['R58N']);
    expect(게임할당({ AUTHORING_DEVICES: 'R58N,R3CR,PX7' }, [], 부름)).toBe(0);
    expect(부름.mock.calls.map((c) => c[0])).toEqual([
      ['hold', '--minutes', '30', '--udid', 'R58N'],
      ['hold', '--minutes', '30', '--udid', 'R3CR'],
    ]);
  });

  it('선택한 디바이스가 모두 거절하면 마지막 코드로 끝나고 알린다', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(게임할당({ AUTHORING_DEVICES: 'R58N,R3CR' }, [], 할당(['R58N', 'R3CR']))).toBe(3);
    expect(console.error).toHaveBeenCalledWith(expect.stringMatching(/선택한 디바이스 2대/));
  });

  it('사용 중 거절이 아닌 실패(종료 코드 1: 토큰 · 주소 · 닿지 못함)는 다음 디바이스도 같아 거기서 멈춘다', () => {
    const 부름 = 할당(['R58N'], 1);
    expect(게임할당({ AUTHORING_DEVICES: 'R58N,R3CR' }, [], 부름)).toBe(1);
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
