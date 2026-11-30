// 케이스 영역 목록 — 끝 보고의 result.caseAreas 검사 (도메인/작성 §3.6 「★ 원장」 「영역 번호」)

import { describe, expect, it } from 'vitest';

import { 끝내기영역맞나 } from './caseAreasMerge.js';

const 식물 = { code: 'PLANT', name: '식물' };
const 상점 = { code: 'SHOP', name: '상점' };

describe('끝 보고의 케이스 영역 검사', () => {
  it('작성 DONE 의 올바른 목록만 받는다', () => {
    expect(끝내기영역맞나('AUTHOR', 'DONE', {}, undefined)).toBe(true);
    expect(끝내기영역맞나('AUTHOR', 'DONE', {}, [식물, 상점])).toBe(true);
    expect(끝내기영역맞나('RERUN', 'DONE', {}, [식물])).toBe(true);
    expect(끝내기영역맞나('AUTHOR', 'DONE', {}, Array.from({ length: 50 }, (_, i) => ({ code: `A${String(i).padStart(2, '0')}`, name: '영역' })))).toBe(true);
  });

  it('형식이 틀리면 거절한다', () => {
    const 틀린것 = [
      [{ code: 'UI', name: '화면' }],
      [{ code: 'TP', name: '프로시저' }],
      [{ code: 'P', name: '한 글자' }],
      [{ code: 'ABCDEFGHI', name: '아홉 글자' }],
      [{ code: 'plant', name: '소문자' }],
      [식물, 식물],
      [{ code: 'PLANT', name: '' }],
      [{ code: 'PLANT', name: '가'.repeat(41) }],
      [{ code: 'PLANT' }],
      ['PLANT'],
      { code: 'PLANT', name: '식물' },
      Array.from({ length: 51 }, (_, i) => ({ code: `A${String(i).padStart(2, '0')}`, name: '영역' })),
    ];
    for (const v of 틀린것) expect(끝내기영역맞나('AUTHOR', 'DONE', {}, v)).toBe(false);
  });

  it('작성 DONE 이 아닌 끝내기 · 반영 · 고치기 · 화면이 맞음은 못 싣는다', () => {
    expect(끝내기영역맞나('AUTHOR', 'FAILED', {}, [식물])).toBe(false);
    expect(끝내기영역맞나('AUTHOR', 'STOPPED', {}, [식물])).toBe(false);
    expect(끝내기영역맞나('MERGE', 'DONE', {}, [식물])).toBe(false);
    expect(끝내기영역맞나('EDIT', 'DONE', {}, [식물])).toBe(false);
    expect(끝내기영역맞나('AUTHOR', 'DONE', { prdApply: true, screenRight: [] }, [식물])).toBe(false);
    expect(끝내기영역맞나('AUTHOR', 'DONE', { testFix: { issue: 1 } }, [식물])).toBe(false);
    expect(끝내기영역맞나('RERUN', 'DONE', { testFix: {} }, [식물])).toBe(false);
    expect(끝내기영역맞나('AUTHOR', 'DONE', { testFix: {} }, undefined)).toBe(true);
  });
});
