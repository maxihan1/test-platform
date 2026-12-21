// 대시보드 · 실행 요약이 쓰는 순수 계산 검사 — 날짜 글자 (dashboardView.ts)

import { describe, expect, it } from 'vitest';

import { 날짜글자 } from './dashboardView.js';

describe('글자 조각', () => {
  it('날짜는 월/일이다', () => {
    expect(날짜글자('2026-10-07')).toBe('10/7');
  });
});
