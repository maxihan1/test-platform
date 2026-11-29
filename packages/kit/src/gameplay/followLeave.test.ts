// 판 나감 — 판에 들어간 뒤 상태가 판 밖(판안 false · 값 못 읽음 · 상태() 가 던짐)으로 이어지면 기다리지 않고 끝내고, 직전 상태로 이김 · 짐을 가른다
import { describe, expect, it, vi } from 'vitest';

import { type 판상태, 따라가기 } from './follow.js';
import { 새기록 } from './followEntry.js';
import { 가짜판, 기본, 모델로, 사이, 중 } from './followFake.js';
import { 순서대로 } from './play.js';

const m = 모델로(기본());
const 갈 = { 모델: m, 정책: m.정책들[0]!, 버금: [] };
const 메뉴 = 사이(0, { 판안: false, 지킬것: Number.NaN, 재화: Number.NaN });
const 한도 = { ...사이(0), 끝: '짐' as const };

const 시간판 = (때: (초: number) => 판상태 | Error, 덧: Parameters<typeof 가짜판>[1] = {}) => {
  const 판 = 가짜판([사이(0)], 덧);
  판.손.상태 = async () => {
    await 판.덧.쉼(100);
    const 초 = 판.덧.지금() / 1000;
    const s = 초 > 600 ? 한도 : 때(초);
    if (s instanceof Error) throw s;
    return s;
  };
  return 판;
};

describe('판 나감', () => {
  it('웨이브 중에 판안이 false 로 바뀌어 이어지면 한도까지 안 기다리고 끝낸다 — 16117 튜토리얼은 31초에 메인 메뉴로 가 300초를 기다렸다', async () => {
    const 판 = 시간판((초) => (초 < 20 ? 중(1, { 지킬것: 5 }) : 메뉴));
    const r = await 따라가기(판.손, 갈, 판.기록, 판.덧);
    expect(r).toMatchObject({ 이김: false });
    expect(판.기록.끝).toBeUndefined();
    expect(판.기록.나감).toMatchObject({ 왜: expect.stringContaining('판안'), 직전: { 웨이브: 1, 웨이브중: true, 지킬것: 5 } });
    expect(판.기록.나감!.초).toBeGreaterThanOrEqual(19);
    expect(판.기록.나감!.초).toBeLessThan(22);
    expect(판.덧.지금()).toBeLessThan(40_000);
  });

  it('마지막 웨이브 적을 다 잡고 나갔으면 이김이다 — 상태() 가 던져도 판 밖으로 본다(16117 둘째 판 196초 「Player(Clone) 이 없습니다」)', async () => {
    const 판 = 시간판((초) => (초 < 20 ? 중(2) : 초 < 25 ? 사이(2) : new Error('켜진 오브젝트 중에 /Player(Clone) 이 없습니다')));
    const r = await 따라가기(판.손, 갈, 판.기록, 판.덧);
    expect(r).toMatchObject({ 이김: true, 끝: '이김' });
    expect(판.기록.끝).toBe('이김');
    expect(판.기록.나감).toMatchObject({ 끝: '이김', 왜: expect.stringContaining('Player(Clone)'), 직전: { 웨이브: 2, 웨이브중: false } });
  });

  it('지킬것이 0 으로 읽힌 뒤 나갔으면 짐이다', async () => {
    const 판 = 시간판((초) => (초 < 20 ? 중(1) : 초 < 22 ? 중(1, { 지킬것: 0 }) : 메뉴));
    expect(await 따라가기(판.손, 갈, 판.기록, 판.덧)).toMatchObject({ 이김: false, 끝: '짐' });
    expect(판.기록.나감).toMatchObject({ 끝: '짐' });
  });

  it('잠깐 못 읽었다 돌아오면 판을 잇는다', async () => {
    const 판 = 시간판((초) => (초 < 10 ? 중(1) : 초 < 13 ? 메뉴 : 초 < 30 ? 중(1) : { ...중(1), 끝: '짐' }));
    expect(await 따라가기(판.손, 갈, 판.기록, 판.덧)).toMatchObject({ 끝: '짐' });
    expect(판.기록.나감).toBeUndefined();
  });

  it('손동작이 던졌을 때 판 밖이면 나감으로 끝내고, 판 안이면 원래 오류를 그대로 던진다', async () => {
    let 바뀜 = false;
    const 놓기 = async (): Promise<boolean> => {
      바뀜 = true;
      throw new Error('놓기 실패');
    };
    const 나간 = 시간판(() => (바뀜 ? 메뉴 : 중(1)), { 놓기 });
    expect(await 따라가기(나간.손, 갈, 나간.기록, 나간.덧)).toMatchObject({ 이김: false });
    expect(나간.기록.나감).toMatchObject({ 왜: expect.stringContaining('놓기 실패') });
    const 안 = 시간판(() => 중(1), { 놓기 });
    await expect(따라가기(안.손, 갈, 안.기록, 안.덧)).rejects.toThrow('놓기 실패');
    expect(안.기록.나감).toBeUndefined();
  });

  it('마지막 웨이브에서 남은 적이 0 이어도 웨이브중이면 이김으로 안 친다', async () => {
    const 판 = 시간판((초) => (초 < 20 ? 중(2, { 남은적: 0 }) : 메뉴));
    expect(await 따라가기(판.손, 갈, 판.기록, 판.덧)).toMatchObject({ 이김: false });
    expect(판.기록.나감!.끝).toBeUndefined();
  });

  it('케이스의 순서대로는 끝을 모른 채 나간 판을 나간 이유로 실패시킨다', async () => {
    vi.useFakeTimers();
    try {
      const 판 = 가짜판([중(1)]);
      let 부름 = 0;
      판.손.상태 = async () => {
        if ((부름 += 1) > 3) throw new Error('켜진 오브젝트 중에 /Player(Clone) 이 없습니다');
        return 중(1);
      };
      const 결과 = 순서대로(판.손, { 입력: 기본(), 정책: 기본().정책 as unknown[] }).catch((e: unknown) => e);
      await vi.advanceTimersByTimeAsync(30_000);
      expect(await 결과).toMatchObject({ message: expect.stringContaining('판을 나갔는데 끝을 모른다(상태() 가 던짐: 켜진 오브젝트 중에 /Player(Clone)') });
    } finally {
      vi.useRealTimers();
    }
  });

  it('나간 판은 다음 부르기가 이어 붙이지 않는다', () => {
    const 앞 = { 이름: '앞판', 따라감: { 행동기록: [{ 초: 0, 행동: '놓기', 끝초: 1, 됨: true }], 다시계산: [], 나감: { 초: 20, 왜: '판안 false', 직전: 중(1) } } };
    expect(새기록(앞)).toEqual({ 행동기록: [], 다시계산: [] });
  });
});
