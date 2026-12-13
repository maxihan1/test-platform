// montecarlo 맵정책 순수 함수 — 휴리스틱 결과의 맵 작전 고르기
import { describe, expect, it } from 'vitest';
import type { 규칙 } from '@platform/kit/gameplay';
import { 맵정책 } from './montecarlo.js';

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
