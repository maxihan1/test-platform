// 요구사항 추적표 셈(prd/trace.ts)이 케이스 판정 · 종류 · 기법 · 결과를 규칙대로 세는지 본다
import type { ItemStatus, Platform } from '@platform/kit';
import type { UNREAD } from '@platform/kit/protocol';
import { describe, expect, it } from 'vitest';

import { 케이스판정, 요구판정, 추적하기, type 덮는케이스 } from './trace.js';

const 케이스 = (tcId: string, axis: string, techniques: string[] = [], platforms: Platform[] = ['desktop']): 덮는케이스 => ({
  tcId,
  axis,
  techniques,
  platforms,
});

const 결과표 = (표: Record<string, ItemStatus | typeof UNREAD>) => (tcId: string, platform: Platform) => 표[`${tcId}:${platform}`];

describe('케이스판정', () => {
  it('못 읽음은 미실행으로 본다', () => {
    expect(케이스판정(['PASS', 'UNREAD'])).toBe('NA');
    expect(케이스판정(['UNREAD'])).toBe('NA');
    expect(케이스판정(['FAIL', 'UNREAD'])).toBe('FAIL');
  });

  it('기기 한쪽만 깨져도 실패, 전부 통과여야 통과, 안 돈 기기가 있으면 미실행이다', () => {
    expect(케이스판정(['PASS', 'FAIL'])).toBe('FAIL');
    expect(케이스판정(['PASS', undefined])).toBe('NA');
    expect(케이스판정(['FAIL', undefined])).toBe('FAIL');
    expect(케이스판정(['PASS', 'PASS'])).toBe('PASS');
    expect(케이스판정([])).toBe('NA');
  });
});

describe('추적하기', () => {
  it('축마다 세고 케이스는 번호로 한 번만 센다 — 기능 · UI 는 번호 형태로 가른다', () => {
    const 추적 = 추적하기(
      [
        케이스('MKT-FN-001', '정상', ['동등 분할']),
        케이스('MKT-FN-001', '경계', ['동등 분할']),
        케이스('MKT-FN-002', '경계', ['경계값 분석', '동등 분할']),
        케이스('MKT-UI-001', 'UI'),
      ],
      null,
    );
    expect(추적.기능).toEqual(['MKT-FN-001', 'MKT-FN-002']);
    expect(추적.UI).toEqual(['MKT-UI-001']);
    expect(추적.종류).toEqual({ 정상: 1, 경계: 2, 예외: 0, UI: 1, 미션: 0 });
    expect(추적.기법).toEqual([
      ['경계값 분석', 1],
      ['동등 분할', 2],
    ]);
    expect(추적.결과).toBeNull();
  });

  it('결과는 케이스마다 기기 판정을 묶어 센다', () => {
    const 추적 = 추적하기(
      [
        케이스('MKT-001', '정상', [], ['desktop', 'mobile']),
        케이스('MKT-002', '예외', [], ['desktop', 'mobile']),
        케이스('MKT-003', '정상'),
        케이스('MKT-004', '정상'),
      ],
      결과표({ 'MKT-001:desktop': 'PASS', 'MKT-001:mobile': 'FAIL', 'MKT-002:desktop': 'PASS', 'MKT-003:desktop': 'PASS' }),
    );
    expect(추적.결과).toEqual({ 통과: 1, 실패: 1, 미실행: 2, 못읽음: 0 });
  });

  it('못 읽은 케이스는 통과 · 실패 · 미실행에 안 넣고 따로 센다 — 한 디바이스라도 FAIL 이면 실패가 먼저다', () => {
    const 추적 = 추적하기(
      [케이스('MKT-001', '정상', [], ['desktop', 'mobile']), 케이스('MKT-002', '정상', [], ['desktop', 'mobile']), 케이스('MKT-003', '정상'), 케이스('MKT-004', '정상')],
      결과표({ 'MKT-001:desktop': 'PASS', 'MKT-001:mobile': 'UNREAD', 'MKT-002:desktop': 'FAIL', 'MKT-002:mobile': 'UNREAD', 'MKT-003:desktop': 'UNREAD', 'MKT-004:desktop': 'PASS' }),
    );
    expect(추적.결과).toEqual({ 통과: 1, 실패: 1, 미실행: 0, 못읽음: 2 });
  });

  it('실패한 케이스가 기능 쪽인지 UI 쪽인지 따로 센다', () => {
    const 추적 = 추적하기(
      [케이스('MKT-FN-001', '정상'), 케이스('MKT-FN-002', '정상'), 케이스('MKT-UI-001', 'UI')],
      결과표({ 'MKT-FN-001:desktop': 'FAIL', 'MKT-FN-002:desktop': 'PASS', 'MKT-UI-001:desktop': 'FAIL' }),
    );
    expect(추적.실패갈래).toEqual({ 기능: 1, UI: 1 });
  });
});

describe('요구판정', () => {
  it('하나라도 실패면 실패, 다 통과면 통과, 그 밖은 미실행, 덮는 케이스가 없으면 null', () => {
    expect(요구판정({ 통과: 2, 실패: 1, 미실행: 1, 못읽음: 0 })).toBe('FAIL');
    expect(요구판정({ 통과: 3, 실패: 0, 미실행: 0, 못읽음: 0 })).toBe('PASS');
    expect(요구판정({ 통과: 2, 실패: 0, 미실행: 1, 못읽음: 0 })).toBe('NA');
    expect(요구판정({ 통과: 0, 실패: 0, 미실행: 0, 못읽음: 0 })).toBeNull();
  });

  it('못 읽은 케이스가 있으면 다른 케이스가 다 통과여도 통과가 아니고, 전부 못 읽었으면 안 덮임이다', () => {
    expect(요구판정({ 통과: 3, 실패: 0, 미실행: 0, 못읽음: 1 })).toBe('NA');
    expect(요구판정({ 통과: 1, 실패: 1, 미실행: 0, 못읽음: 1 })).toBe('FAIL');
    expect(요구판정({ 통과: 0, 실패: 0, 미실행: 0, 못읽음: 2 })).toBeNull();
  });
});
