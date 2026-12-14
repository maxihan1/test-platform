// 싱크 측정 순수 함수 — 휴리스틱 결과의 맵 작전 고르기 · 기록의 손을 행동 순서대로 뽑기
import { describe, expect, it } from 'vitest';
import type { 규칙 } from '@platform/kit/gameplay';
import type { 표본행동 } from './extract-hand.js';
import { 맵정책 } from './montecarlo.js';
import { 차례손 } from './sync.js';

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

describe('차례손', () => {
  it('종류마다 시도 순서대로 든초 · 됨 · 걷기속도를 넣고, 안 된 시도는 버린초에서 걸은 시간을 뺀다', () => {
    const 들: 표본행동[] = [
      { 초: 0, 행동: '놓기', 도착초: 5, 끝초: 9.8, 걸음: 15 },
      { 초: 10, 행동: '놓기', 됨: false, 도착초: 13, 끝초: 18, 버린초: 9 },
      { 초: 19, 행동: '키우기', 시작초: 19.5, 도착초: 21, 끝초: 23 },
      { 초: 24, 행동: '줍기', 끝초: 25 },
      { 초: 26, 행동: '놓기', 도착초: 28, 끝초: 31.7 },
    ];
    expect(차례손(들)).toEqual({ 놓기: [{ 초: 4.8, 됨: true, 걷기속도: 3 }, { 초: 6, 됨: false }, { 초: 3.7, 됨: true }], 키우기: [{ 초: 2.5, 됨: true }] });
  });
  it('안 된 키우기도 식물에 닿았으면 됨으로 넣어 시뮬 세계가 결과를 정하고, 못 닿았으면 안 됨이다', () => {
    const 들: 표본행동[] = [
      { 초: 0, 행동: '키우기', 됨: false, 도착초: 2, 끝초: 5, 버린초: 5 },
      { 초: 6, 행동: '키우기', 됨: false, 닿음: false, 도착초: 8, 끝초: 8, 버린초: 2 },
    ];
    expect(차례손(들).키우기?.map((x) => x.됨)).toEqual([true, false]);
  });
});
