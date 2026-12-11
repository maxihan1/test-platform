// montecarlo · extract-hand 순수 함수 — 난수 · 복원 추출 · 결과 모으기 · 위치 · 표본 행동
import { describe, expect, it } from 'vitest';
import { 그때자리, 다시잰걸음, 표본행동 } from './extract-hand.js';
import { 난수만들기, 모으기, 복원추출, 양의정수 } from './montecarlo.js';

describe('난수만들기', () => {
  it('같은 씨앗이면 같은 수열이고 0 이상 1 미만이다', () => {
    const a = 난수만들기(7), b = 난수만들기(7);
    const 열 = Array.from({ length: 5 }, () => a());
    expect(Array.from({ length: 5 }, () => b())).toEqual(열);
    expect(열.every((x) => x >= 0 && x < 1)).toBe(true);
  });
});

describe('복원추출', () => {
  it('판 하나를 골라 그 판의 행동 수만큼 그 판 안에서 뽑는다', () => {
    const 판들 = [[{ 초: 1, 행동: '놓기' }, { 초: 2, 행동: '놓기' }], [{ 초: 3, 행동: '먹이' }, { 초: 4, 행동: '먹이' }, { 초: 5, 행동: '먹이' }]];
    const r = 복원추출(판들, 난수만들기(3));
    expect([2, 3]).toContain(r.length);
    expect(new Set(r.map((x) => x.행동)).size).toBe(1);
  });
});

describe('모으기', () => {
  it('클리어율 · 웨이브별 짐 · 진 회차는 세계수 0 으로 본 분포', () => {
    const s = 모으기([
      { 이김: true, 끝지킬것: 40, 웨이브끝지킬것: [50, 40] },
      { 이김: true, 끝지킬것: 50, 웨이브끝지킬것: [50, 50] },
      { 이김: false, 짐웨이브: '2웨이브', 짐초: 150, 끝지킬것: 50, 웨이브끝지킬것: [50] },
      { 이김: false, 짐웨이브: '2웨이브', 짐초: 140, 끝지킬것: 50, 웨이브끝지킬것: [50] },
    ]);
    expect(s.클리어율).toBe(0.5);
    expect(s.웨이브별짐).toEqual({ '2웨이브': 2 });
    expect(s.세계수.평균).toBe(22.5);
    expect(s.세계수.p50).toBe(40);
  });
});

describe('그때자리 · 표본행동', () => {
  it('그 시각 이전 마지막 위치를 돌려주고 없으면 null', () => {
    const 나 = [[1, 0, 0], [2, 5, 5], [3, 9, 9]];
    expect(그때자리(나, 2.5)).toEqual([5, 5]);
    expect(그때자리(나, 0.5)).toBeNull();
  });
  it('손 계산에 쓰는 칸만 남기고 걸음은 다시 잰 값으로', () => {
    const x = 표본행동({ 초: 1, 행동: '놓기', 시작초: 1, 도착초: 3, 끝초: 4, 됨: true, 걸음: 5, 왜: '안 남김', 자리: [1, 2] }, 6.234);
    expect(x).toEqual({ 초: 1, 행동: '놓기', 시작초: 1, 도착초: 3, 끝초: 4, 됨: true, 걸음: 6.23 });
  });
  it('걸음을 못 재면 원래 걸음도 남기지 않는다', () => {
    expect(표본행동({ 초: 1, 행동: '놓기', 걸음: 5 }, undefined)).toEqual({ 초: 1, 행동: '놓기' });
  });
});

describe('다시잰걸음', () => {
  const 직선 = (a: readonly [number, number], c: readonly [number, number]): number => Math.hypot(c[0] - a[0], c[1] - a[1]);
  it('여러 자리 줍기는 출발에서 자리들을 차례로 지난 구간의 합', () => {
    expect(다시잰걸음({ 초: 1, 행동: '줍기', 걸음: 1, 자리: [3, 4], 자리들: [[0, 4], [3, 4]] }, [0, 0], 직선)).toBe(7);
  });
  it('격자 길이 없거나 출발을 모르거나 원래 걸음이 없으면 undefined', () => {
    expect(다시잰걸음({ 초: 1, 행동: '놓기', 걸음: 3, 자리: [3, 4] }, [0, 0], () => Infinity)).toBeUndefined();
    expect(다시잰걸음({ 초: 1, 행동: '놓기', 걸음: 3, 자리: [3, 4] }, null, 직선)).toBeUndefined();
    expect(다시잰걸음({ 초: 1, 행동: '놓기', 자리: [3, 4] }, [0, 0], 직선)).toBeUndefined();
  });
});

describe('양의정수', () => {
  it('양의 정수만 받고 나머지는 오류', () => {
    expect(양의정수('runs', '1000')).toBe(1000);
    for (const 글 of ['0', '-3', '1.5', 'abc']) expect(() => 양의정수('runs', 글)).toThrow('--runs');
  });
});
