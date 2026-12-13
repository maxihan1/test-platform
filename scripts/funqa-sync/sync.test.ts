// sync · montecarlo 맵정책 순수 함수 — 휴리스틱 결과의 맵 작전 고르기 · HP 줄 비교
import { describe, expect, it } from 'vitest';
import type { 규칙 } from '@platform/kit/gameplay';
import { 맵정책 } from './montecarlo.js';
import { HP싱크 } from './sync.js';

describe('맵정책', () => {
  const 눈: 규칙[] = [{ 조건: [], 행동: { 무엇: '줍기' } }];
  it('휴리스틱 결과면 모델 파일 이름의 맵 작전을 쓴다', () => {
    expect(맵정책({ 맵작전: { winter: { 정책: 눈 }, fall: { 정책: [] } } }, 'data/stages/winter_lumi.json')).toBe(눈);
  });
  it('맵작전이 없으면 작전 파일의 정책 그대로다', () => {
    expect(맵정책({ 정책: 눈 }, 'data/rules_code2_lumi.json')).toBe(눈);
  });
  it('그 맵 작전이 없으면 있는 맵을 알리며 멈춘다', () => {
    expect(() => 맵정책({ 맵작전: { fall: { 정책: [] } } }, 'data/stages/winter2_lumi.json')).toThrow(/winter2 작전이 없습니다.*fall/);
  });
});

describe('HP싱크', () => {
  it('첫 출현부터 5초마다 비교해 최대 체력 5% 를 넘게 다르면 틀린 점이다', () => {
    const r = HP싱크([[12, 45]], [[12, 47], [22, 40]], 50, 10, 30);
    expect(r).toEqual({ 싱크: 0.75, 틀린초: [25] });
  });
  it('시뮬이 먼저 지면 그 뒤도 0 으로 비교하고 끝 시각은 넣지 않는다', () => {
    expect(HP싱크([], [[5, 0]], 50, 0, 10)).toEqual({ 싱크: 0.5, 틀린초: [5] });
  });
  it('첫 출현 전에 끝났으면 비교할 점이 없다', () => {
    expect(HP싱크([], [], 50, 20, 20)).toBeNull();
  });
});
