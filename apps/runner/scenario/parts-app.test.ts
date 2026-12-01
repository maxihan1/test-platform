// 부품 흐름 검사 — 앱 · 게임 단계는 창을 안 열고 폰 자리로 돌며, 웹 단계 창 · 로그인 상태는 그 사이에 그대로 이어진다 (SPEC 도메인/시나리오 §3.7 결정 16)

import type { ScenarioPhoneOpener } from '@platform/kit/scenario';
import type { ScenarioExecuteRequest } from '@platform/kit';
import { describe, expect, it, vi } from 'vitest';

import { runParts, type 단계창 } from './parts.js';
import { 쿠키, 창들 } from './parts-fake.js';
import { 새폰자리 } from './phone.js';

type Part = ScenarioExecuteRequest['parts'][number];

const 케이스 = (tcId: string, appStep = false): Part => ({
  kind: 'case', tcId, params: {}, expected: {}, skipSteps: [], filePath: `/tests/${tcId}.spec.ts`, ...(appStep && { appStep: true }),
});

function 앱자리들(runCase?: 단계창['runCase']) {
  const 연: 단계창[] = [];
  const appWindow = vi.fn(async () => {
    const 하나: 단계창 = {
      runCase: runCase ?? vi.fn(async (_part, seq: number) => ({
        seq: seq + 1, steps: [{ seq: seq + 1, title: '앱', status: 'PASS' as const, durationMs: 1, assertions: [] }], failed: false,
      })),
      state: vi.fn(async () => ({ cookies: [], origins: [] })),
      close: vi.fn(async () => {}),
    };
    연.push(하나);
    return 하나;
  });
  return { appWindow, 연 };
}

describe('앱 · 게임 단계', () => {
  it('웹 단계를 안 열고 폰 자리로 돈다 — 다음 웹 단계는 같은 창에서 이어 돌고 순번은 이어진다', async () => {
    const parts = [케이스('XWB-001'), 케이스('XAP-001', true), 케이스('XAP-002', true), 케이스('XWB-002')];
    const { deps, 창, 받은, 줄 } = 창들(parts);
    const { appWindow, 연 } = 앱자리들();

    await runParts(parts, { ...deps, appWindow, appPartTimeoutMs: 120_000 });

    expect(줄.map((r) => [r.seq, r.status])).toEqual([[1, 'PASS'], [2, 'PASS'], [3, 'PASS'], [4, 'PASS']]);
    expect(줄.map((r) => r.steps[0]?.seq)).toEqual([1, 2, 3, 4]);
    // 웹 1 · 웹 2 — 앱 단계는 웹 단계를 안 연다. 창은 하나다
    expect(받은.map((w) => [w.부품.seq, w.넘겨받기])).toEqual([[1, true], [4, true]]);
    expect(deps.newWindow).toHaveBeenCalledTimes(1);
    expect(appWindow).toHaveBeenCalledTimes(2);
    // 앱 단계의 request 도 웹 창의 로그인으로 부른다
    expect(appWindow).toHaveBeenNthCalledWith(1, expect.anything(), { cookies: [쿠키('창')], origins: [] });
    expect(연.map((자리) => vi.mocked(자리.close).mock.calls.length)).toEqual([1, 1]);
    expect(받은[0]!.단계.close).toHaveBeenCalledTimes(1);
    expect(창.close).toHaveBeenCalledTimes(1);
  });

  it('앱 단계 한도는 android project 한도다 — 넘으면 그 값으로 실패를 적는다', async () => {
    vi.useFakeTimers();
    try {
      const parts = [케이스('XAP-001', true)];
      const { deps, 줄 } = 창들(parts, { partTimeoutMs: 1000 });
      const { appWindow } = 앱자리들(vi.fn(() => new Promise<never>(() => {})));

      const 끝 = runParts(parts, { ...deps, appWindow, appPartTimeoutMs: 2000 });
      await vi.advanceTimersByTimeAsync(1500);
      expect(줄).toHaveLength(0);
      await vi.advanceTimersByTimeAsync(20_000);
      await 끝;

      expect(줄[0]).toMatchObject({ status: 'FAIL', error: { message: '단계 제한 시간 2000ms 를 넘었다' } });
    } finally {
      vi.useRealTimers();
    }
  });

  it('폰 자리를 못 주는 실행에서는 그 단계가 실패로 멈춘다', async () => {
    const parts = [케이스('XAP-001', true), 케이스('XWB-001')];
    const { deps, 줄 } = 창들(parts);

    await runParts(parts, deps);

    expect(줄).toHaveLength(1);
    expect(줄[0]).toMatchObject({ status: 'FAIL', error: { message: '이 실행은 앱 · 게임 단계를 실행할 수 없다' } });
  });
});

describe('프로시저 단계', () => {
  const 프로시저 = (tcId: string): Part => ({
    ...케이스(tcId, true),
    procId: 'XAP-TP-001',
    cases: [{ tcId: 'XAP-001', params: {}, expected: {} }, { tcId, params: {}, expected: {} }, { tcId: 'XAP-003', params: {}, expected: {} }],
  } as Part);

  it('케이스 한도를 kit 에 넘기고 kit 이 낸 케이스 판정을 그대로 싣는다', async () => {
    const parts = [프로시저('XAP-002')];
    const { deps, 줄 } = 창들(parts);
    const cases = [{ tcId: 'XAP-001', status: 'PASS' as const, durationMs: 3 }, { tcId: 'XAP-002', status: 'FAIL' as const, durationMs: 4 }, { tcId: 'XAP-003', status: 'PASS' as const, durationMs: 5 }];
    const runCase = vi.fn<단계창['runCase']>(async (_part, seq) => ({ seq, steps: [], failed: true, cases }));
    const { appWindow } = 앱자리들(runCase);

    await runParts(parts, { ...deps, appWindow, appPartTimeoutMs: 2000 });

    expect(runCase).toHaveBeenCalledWith(expect.objectContaining({ procId: 'XAP-TP-001' }), 0, expect.anything(), {}, 2000);
    expect(줄[0]).toMatchObject({ status: 'FAIL', cases });
  });

  it('kit 이 안 돌아오면 한도 × (케이스 수 + 1) 뒤에 단계를 끊는다', async () => {
    vi.useFakeTimers();
    try {
      const parts = [프로시저('XAP-002')];
      const { deps, 줄 } = 창들(parts);
      const { appWindow } = 앱자리들(vi.fn(() => new Promise<never>(() => {})));

      const 끝 = runParts(parts, { ...deps, appWindow, appPartTimeoutMs: 2000 });
      await vi.advanceTimersByTimeAsync(7000);
      expect(줄).toHaveLength(0);
      await vi.advanceTimersByTimeAsync(20_000);
      await 끝;

      expect(줄[0]).toMatchObject({ status: 'FAIL', error: { message: '단계 제한 시간 8000ms 를 넘었다' } });
      expect(줄[0]?.cases).toBeUndefined();
    } finally {
      vi.useRealTimers();
    }
  });

  it('옛 꼴 케이스 단계에는 케이스 한도를 안 넘긴다', async () => {
    const parts = [케이스('XAP-001', true)];
    const { deps } = 창들(parts);
    const runCase = vi.fn<단계창['runCase']>(async (_part, seq) => ({ seq, steps: [], failed: false }));
    const { appWindow } = 앱자리들(runCase);

    await runParts(parts, { ...deps, appWindow, appPartTimeoutMs: 2000 });

    expect(runCase.mock.calls[0]).toHaveLength(4);
  });
});

describe('폰 자리', () => {
  const 폰 = { driver: {} as never, device: { model: 'SM-S918N', osVersion: '14', appVersion: null, appBuild: null } };

  it('처음 부를 때 한 번만 열고 기기 줄을 한 번 흘린다 · 끝에 한 번 닫는다', async () => {
    const 여는것: ScenarioPhoneOpener = { open: vi.fn(async () => 폰), close: vi.fn(async () => {}) };
    const 적은 = vi.fn();
    const 자리 = 새폰자리(() => 여는것, { PLATFORM_APP: '/a.apk' }, 적은);

    expect(await 자리.얻기()).toBe(폰);
    expect(await 자리.얻기()).toBe(폰);
    await 자리.닫기();

    expect(여는것.open).toHaveBeenCalledTimes(1);
    expect(여는것.open).toHaveBeenCalledWith({ PLATFORM_APP: '/a.apk' });
    expect(적은).toHaveBeenCalledWith(폰.device);
    expect(여는것.close).toHaveBeenCalledWith(폰);
  });

  it('안 열었거나 못 열었으면 닫지 않는다 · 여는 함수가 안 올랐으면 그 까닭으로 실패한다', async () => {
    const 여는것: ScenarioPhoneOpener = { open: vi.fn(async () => Promise.reject(new Error('팜 폰 없음'))), close: vi.fn(async () => {}) };
    const 안연자리 = 새폰자리(() => 여는것, {}, vi.fn());
    await 안연자리.닫기();
    const 못연자리 = 새폰자리(() => 여는것, {}, vi.fn());
    await expect(못연자리.얻기()).rejects.toThrow('팜 폰 없음');
    await 못연자리.닫기();

    expect(여는것.close).not.toHaveBeenCalled();
    await expect(새폰자리(() => undefined, {}, vi.fn()).얻기()).rejects.toThrow('디바이스 연결을 띄우지 않았다');
  });
});
