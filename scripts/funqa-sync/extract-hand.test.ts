// 실제 플레이 기록 시계 맞추기 순수 함수 — 측정 서버와 게임 PC 의 시계 차이 재기 · 변화 시각 옮기기
import { describe, expect, it } from 'vitest';
import { 서버시계로, 시계차 } from './extract-hand.js';

const 때 = (초: number): string => new Date(초 * 1000).toISOString();
const 고기 = (초: number, 값: number) => ({ prop: 'PlayerStatus.MeatNum.Value', value: 값, occurredAt: 때(초) });
const 기록 = {
  기록: {
    시작때: 0,
    행동기록: [
      { 초: 1, 행동: '놓기', 됨: true, 끝초: 5 },
      { 초: 10, 행동: '놓기', 됨: true, 끝초: 14 },
      { 초: 20, 행동: '놓기', 됨: true, 끝초: 26 },
      { 초: 30, 행동: '놓기', 됨: false, 끝초: 40 },
    ],
  },
  변화: [고기(0.5, 20), 고기(3, 15), 고기(11.8, 10), 고기(12, 11), 고기(23.6, 6), 고기(35, 1), { prop: 'Lumikantle.LumikantleHP.Value', value: 49, occurredAt: 때(30) }],
};

describe('시계차', () => {
  it('된 놓기마다 끝초 − 그 놓기 동안 고기가 마지막으로 준 시각의 가운데 값이다. 안 된 놓기와 고기가 늘어난 변화는 안 본다 (FQS-F4-02 PC 가 2.0~2.4초 늦음)', () => {
    expect(시계차(기록)).toBe(2.2);
  });

  it('잴 놓기가 없으면 0 이다', () => {
    expect(시계차({ 기록: { 시작때: 0, 행동기록: [] }, 변화: [고기(1, 5)] })).toBe(0);
  });
});

describe('서버시계로', () => {
  it('변화 시각을 시계차만큼 늦춰 행동 시각과 같은 시계로 옮긴다', () => {
    expect(서버시계로(기록).변화!.map((c) => Date.parse(c.occurredAt) / 1000)).toEqual([2.7, 5.2, 14, 14.2, 25.8, 37.2, 32.2]);
  });

  it('차이가 0 이면 받은 기록을 그대로 돌려준다', () => {
    const r = { 기록: { 시작때: 0, 행동기록: [] }, 변화: [고기(1, 5)] };
    expect(서버시계로(r)).toBe(r);
  });
});
