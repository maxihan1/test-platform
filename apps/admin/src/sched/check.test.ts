// 정기 실행 세트 줄 판정 — 「프로시저 작성」을 켠 애플리케이션은 기능 줄 하나로 담는다 (도메인/정기실행 §3.16 「테스트 프로시저」)
import { describe, expect, it } from 'vitest';

import { 기준앱, 디바이스줄인가, 빠진셈, 빠진이유, 저장문제, type 재료, type 줄, type 앱 } from './check.js';

const 앱하나 = (id: number, prefix: string, procedureMode: boolean): 앱 => ({ id, prefix, name: prefix, kind: 'APP', isActive: true, projectId: 1, procedureMode });
const 재료 = (살아있는: string[] = []): 재료 => ({
  projectId: 1,
  앱들: new Map([
    [1, 앱하나(1, 'MTA', true)],
    [2, 앱하나(2, 'MKA', false)],
  ]),
  서버들: new Map([
    [1, new Map([['qa', false]])],
    [2, new Map([['qa', false]])],
  ]),
  시나리오: new Map(),
  호환성: new Map(),
  살아있는케이스: new Set(살아있는),
});
const 줄하나 = (kind: 'FN' | 'UI', serviceId: number, tcIds: string[] | null = null): 줄 => ({ kind, serviceId, tcIds, scenarioId: null, compatSetId: null });
const 고름 = new Map([
  [1, 'qa'],
  [2, 'qa'],
]);

describe('프로시저 작성을 켠 애플리케이션의 세트 줄', () => {
  it('UI 줄은 돌 때 PROCEDURE_ONE_KIND 로 빠지고 카드의 빠진 테스트로 센다 — 꺼진 애플리케이션의 UI 줄은 그대로 돈다', () => {
    const 재 = 재료();
    expect(빠진이유(줄하나('UI', 1), 고름, 재)).toBe('PROCEDURE_ONE_KIND');
    expect(빠진이유(줄하나('UI', 2), 고름, 재)).toBeNull();
    expect(빠진셈([줄하나('FN', 1), 줄하나('UI', 1)], 고름, 재)).toEqual({ skipped: [{ seq: 2, reason: 'PROCEDURE_ONE_KIND' }], missing: { cases: 0, tests: 1 } });
  });

  it('UI 줄을 새로 담으면 거절하고 이미 있던 UI 줄은 받는다', () => {
    const 재 = 재료();
    expect(저장문제([줄하나('UI', 1)], 고름, null, 재)).toBe('items.1: 「프로시저 작성」을 켠 애플리케이션은 기능 테스트 줄 하나로 담습니다');
    expect(저장문제([줄하나('UI', 1)], 고름, { 줄들: [줄하나('UI', 1)], 고름 }, 재)).toBeNull();
    expect(저장문제([줄하나('UI', 2)], 고름, null, 재)).toBeNull();
  });

  it('기능 줄이 UI 번호 케이스를 받는다 — 꺼진 애플리케이션의 기능 줄은 UI 번호를 거절한다', () => {
    const 재 = 재료(['MTA-UI-001', 'MTA-FN-002', 'MKA-UI-001']);
    expect(저장문제([줄하나('FN', 1, ['MTA-UI-001', 'MTA-FN-002'])], 고름, null, 재)).toBeNull();
    expect(저장문제([줄하나('FN', 2, ['MKA-UI-001'])], 고름, null, 재)).toBe('items.1: 선택할 수 없는 케이스입니다 (MKA-UI-001)');
  });

  it('기준 세트 형태는 켠 애플리케이션의 UI 줄을 빼고 본다', () => {
    const { 앱들 } = 재료();
    expect(기준앱([줄하나('FN', 1), 줄하나('UI', 1)], [1, 2], 앱들)).toBe(1);
    expect(기준앱([줄하나('UI', 1)], [1, 2], 앱들)).toBeNull();
    expect(기준앱([줄하나('UI', 2)], [1, 2], 앱들)).toBe(2);
  });
});

describe('디바이스를 쓰는 줄', () => {
  it('Android 앱 · 모바일 게임의 기능 · UI 줄, 앱 케이스 단계가 든 E2E, 호환성 줄만 디바이스를 쓴다 — 웹 · API · PC 게임 줄은 아니다', () => {
    const 앱들 = new Map<number, 앱>([
      [1, { ...앱하나(1, 'MKA', false), kind: 'APP' }],
      [2, { ...앱하나(2, 'MKW', false), kind: 'SCREEN' }],
      [3, { ...앱하나(3, 'MKG', false), kind: 'GAME', gamePlatform: 'android' }],
      [4, { ...앱하나(4, 'MKP', false), kind: 'GAME', gamePlatform: 'windows' }],
      [5, { ...앱하나(5, 'MKI', false), kind: 'API' }],
    ]);
    const 시나리오 = (tcId: string) => ({ serviceId: 2, isActive: true, name: 's', runnable: true, parts: [{ kind: 'case' as const, tcId, params: {}, expected: {}, skipSteps: [] }] });
    const 재: 재료 = { ...재료(), 앱들, 시나리오: new Map([[10, 시나리오('MKA-FN-001')], [11, 시나리오('MKW-FN-001')]]) };
    expect([1, 2, 3, 4, 5].map((id) => 디바이스줄인가(줄하나('FN', id), 재))).toEqual([true, false, true, false, false]);
    const e2e = (scenarioId: number): 줄 => ({ kind: 'E2E', serviceId: 2, tcIds: null, scenarioId, compatSetId: null });
    expect(디바이스줄인가(e2e(10), 재)).toBe(true);
    expect(디바이스줄인가(e2e(11), 재)).toBe(false);
    expect(디바이스줄인가({ kind: 'COMPAT', serviceId: 2, tcIds: null, scenarioId: null, compatSetId: 1 }, 재)).toBe(true);
  });

  it('PC 게임(Windows) 애플리케이션의 호환성 줄은 디바이스를 예약하지 않는다 — 웹 · Android 애플리케이션의 호환성 줄은 예약한다', () => {
    const 앱들 = new Map<number, 앱>([
      [2, { ...앱하나(2, 'MKW', false), kind: 'SCREEN' }],
      [4, { ...앱하나(4, 'MKP', false), kind: 'GAME', gamePlatform: 'windows' }],
    ]);
    const 호환성 = new Map([
      [1, { serviceId: 2, isActive: true, name: 'web' }],
      [2, { serviceId: 4, isActive: true, name: 'pc' }],
    ]);
    const 재: 재료 = { ...재료(), 앱들, 호환성 };
    const 줄 = (compatSetId: number, serviceId: number): 줄 => ({ kind: 'COMPAT', serviceId, tcIds: null, scenarioId: null, compatSetId });
    expect(디바이스줄인가(줄(1, 2), 재)).toBe(true);
    expect(디바이스줄인가(줄(2, 4), 재)).toBe(false);
  });
});
