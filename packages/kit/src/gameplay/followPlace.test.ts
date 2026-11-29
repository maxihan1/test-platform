// 놓기가 받은 자리에 놓였나 — 놓인 자리 · 어긋남을 행동기록에 남기고, 한도를 넘으면 판을 멈추고 이어 붙이지 않는다(16116 둘째 맵)
import { describe, expect, it } from 'vitest';

import { 따라가기 } from './follow.js';
import { 새기록 } from './followEntry.js';
import { 가짜판, 기본, 모델로, 사이 } from './followFake.js';
import { 놓기멈춤글, 놓인자리재기 } from './followPlace.js';
import { type 점 } from './simInput.js';

/** 손이 받은 자리에서 비켜 놓는 가짜 판 — 놓은 설치물은 설치물() 로 읽힌다 */
const 비켜놓는판 = (비킴: 점) => {
  const 놓인: { 종류: string; 레벨: number; 자리: 점 }[] = [];
  return 가짜판([사이(0), 사이(0), 사이(0), 사이(0), { ...사이(0), 끝: '짐' }], {
    놓기: async (종류, 자리) => (놓인.push({ 종류, 레벨: 1, 자리: [자리[0] + 비킴[0], 자리[1] + 비킴[1]] }), true),
    설치물: async () => [...놓인],
  });
};

describe('놓기가 받은 자리에 놓였나', () => {
  it('그 종류 설치물 가운데 받은 자리에 가장 가까운 것이 놓인 자리다 · 못 읽으면 null 이라 막지 않는다', async () => {
    const 들 = [{ 종류: '탑', 자리: [9, 9] as 점 }, { 종류: '탑', 자리: [5.4, 1.3] as 점 }, { 종류: '벽', 자리: [5, 1] as 점 }];
    expect(await 놓인자리재기(async () => 들, '탑', [5, 1])).toEqual({ 놓인자리: [5.4, 1.3], 어긋남: 0.5 });
    expect(await 놓인자리재기(async () => [], '탑', [5, 1])).toBeNull();
    expect(놓기멈춤글('탑', [5, 1], { 놓인자리: [5.4, 1.3], 어긋남: 0.5 })).toBeNull();
    expect(놓기멈춤글('탑', [5, 1], null)).toBeNull();
    expect(놓기멈춤글('탑', [5, 1], { 놓인자리: [6.5, 1], 어긋남: 1.5 })).toContain('판을 멈춘다');
  });

  it('놓인 자리가 한도 넘게 벗어나면 판을 멈추고 까닭을 남기며, 다음 부르기는 이어 붙이지 않는다 — 한도 안이면 그대로 간다', async () => {
    const m = 모델로(기본());
    const 벗어남 = 비켜놓는판([1.5, 0]);
    expect(await 따라가기(벗어남.손, { 모델: m, 정책: m.정책들[0]!, 버금: [] }, 벗어남.기록, 벗어남.덧)).toEqual({ 이김: false });
    expect(벗어남.기록.행동기록.find((x) => x.행동 === '놓기')).toMatchObject({ 자리: [5, 1], 됨: true, 놓인자리: [6.5, 1], 어긋남: 1.5 });
    expect(벗어남.기록.멈춤).toContain('1.5 떨어진 (6.5,1)');
    expect(벗어남.기록.끝).toBeUndefined();
    expect(벗어남.알림들.at(-1)).toContain('멈춤:');
    expect(새기록({ 이름: '앞', 따라감: 벗어남.기록 }).이어).toBeUndefined();

    const 맞음 = 비켜놓는판([0.2, 0.1]);
    expect(await 따라가기(맞음.손, { 모델: m, 정책: m.정책들[0]!, 버금: [] }, 맞음.기록, 맞음.덧)).toEqual({ 이김: false, 끝: '짐' });
    expect(맞음.기록.멈춤).toBeUndefined();
    expect(맞음.기록.행동기록.find((x) => x.행동 === '놓기')).toMatchObject({ 어긋남: 0.22 });
  });
});
