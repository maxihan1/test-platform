// 요구사항 하나 = 대상 하나 검사 — 여러 대상 틀림 · 두 표 묶음 경고 (tpx-cases references/requirement-granularity.md)
import { describe, expect, it } from 'vitest';

import { 두표묶음, 여러대상 } from './authoring-learn-prd-row.js';

describe('여러대상', () => {
  it('값 파일 종류가 둘 이상이면 짚고, 하나이거나 값 파일 대봄이 아니면 안 짚는다 · 다섯 넘으면 줄여 보인다', () => {
    const 통째 = (종류: string) => ({ 대봄: { 값파일: 종류 } });
    expect(여러대상('X-1', [통째('A_L1'), { 대봄: { 값: { 값파일: 'B_L1', 칸: 'Hp' }, 기대: [{ 값: 3 }] } }])).toContain('서로 다른 대상 2개(A_L1 · B_L1)');
    expect(여러대상('X-1', [통째('A_L1'), 통째('A_L1'), { 대봄: { 값: { 주소: 'HpText' }, 기대: [{ 값: 3 }] } }])).toBeNull();
    expect(여러대상('X-1', ['A', 'B', 'C', 'D', 'E', 'F', 'G'].map(통째))).toContain('(A · B · C · D · E 외 2개)');
  });
});

describe('두표묶음', () => {
  it('표 둘을 한 요구사항에 묶으면 경고하고, 두 표가 맞는지 말하는 행 사이 규칙 · 표 하나는 안 짚는다', () => {
    expect(두표묶음('X-1', '맵 2 의 출현 표와 적 표의 값대로 나온다')).toContain('표 둘을 한 요구사항에 묶었다');
    expect(두표묶음('X-1', '출현 표 및 웨이브 표대로 적이 나온다')).toContain('표 둘을');
    expect(두표묶음('X-1', '출현 표와 웨이브 표의 웨이브 수가 같다')).toBeNull();
    expect(두표묶음('X-1', '출현 표가 가리키는 적 종류가 적 표에 모두 있다')).toBeNull();
    expect(두표묶음('X-1', '적 A 레벨 1 의 체력은 30 이다')).toBeNull();
  });
});
