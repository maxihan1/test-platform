// walk — 부푼 격자 길 · 편 길 길이 · 못 가면 Infinity
import { describe, expect, it } from 'vitest';
import { 격자걷기, 부풀리기 } from './walk.js';

const 격자 = (줄: string[]) => ({ 최소i: 0, 최소j: 0, 너비: 줄[0]!.length, 높이: 줄.length, 칸: 줄.join('') });

describe('부풀리기', () => {
  it('막힌 칸 둘레 한 칸을 막는다', () => {
    expect(부풀리기(격자(['111', '121', '111'])).칸).toBe('222222222');
  });
});

describe('격자걷기', () => {
  it('막힌 벽을 돌아가는 길 길이는 직선보다 길고 길은 끝점을 뺀 거쳐 갈 점이다', () => {
    const g = 격자(['1111111', '1111111', '1112111', '1112111', '1111111', '1111111', '1111111']);
    const { 걷기 } = 격자걷기(g);
    const d = 걷기([1.5, 3.5], [5.5, 3.5]);
    expect(d).toBeGreaterThan(4);
    expect(Number.isFinite(d)).toBe(true);
    expect(걷기.길([1.5, 3.5], [5.5, 3.5])?.length).toBeGreaterThan(0);
  });
  it('막혀 못 가면 Infinity', () => {
    const { 걷기 } = 격자걷기(격자(['11211', '11211', '11211']));
    expect(걷기([0.5, 1.5], [4.5, 1.5])).toBe(Infinity);
  });
});
