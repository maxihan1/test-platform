// 게임에 묻는 도구가 같이 쓰는 느린 시간 · 모름 다시 묻기 — 배율 두기 · 물리 간격 · 복원 · 게임이 바꾼 배율 다시 두기 · 모름은 맨 뒤 · 연달아 모름이면 그만 · 셸 끊김 신호
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it, vi } from 'vitest';

import { 멈춤표시읽기, 멈춤표시쓰기 } from './authoring-game-freeze.js';
import { 끊김받기, 느리게, 모름그만, 차례로묻기 } from './authoring-game-slow.js';

const 가짜 = (덧: { 배율?: number; 간격?: number; 고정?: boolean; 못읽음?: boolean } = {}) => {
  let 배율 = 덧.배율 ?? 1;
  let 간격 = 덧.간격;
  const 정적 = (): number => {
    if (간격 === undefined) throw new Error('UnityEngine.Time 타입이 없습니다');
    return 간격;
  };
  const game = {
    timeScale: async () => (덧.못읽음 === true ? (undefined as unknown as number) : 배율),
    setTimeScale: async (s: number) => {
      if (덧.고정 !== true) 배율 = s;
    },
    getStatic: async () => 정적(),
    setStatic: async (_: string, v: string) => {
      정적();
      간격 = Number(v);
      return 간격;
    },
  };
  return { game, 배율: () => 배율, 간격: () => 간격, 게임이둠: (s: number) => void (배율 = s) };
};

describe('느린 시간', () => {
  it('묻는 동안 배율을 두고 물리 간격도 같은 비율로 줄였다가, 복원하면 부를 때 배율 · 간격으로 되돌린다', async () => {
    const g = 가짜({ 배율: 0, 간격: 0.02 });
    const 느림 = await 느리게(g.game, 0.01, { 물리: true, 이름: '시험' });
    if ('틀림' in 느림) throw new Error(느림.틀림);
    expect(g.배율()).toBe(0.01);
    expect(g.간격()).toBeCloseTo(0.0002);
    expect(느림.물리간격).toBeCloseTo(0.0002);
    await 느림.복원();
    expect(g.배율()).toBe(0);
    expect(g.간격()).toBe(0.02);
  });

  it('물리를 안 맞추는 도구는 간격을 건드리지 않고, 물리 간격이 없는 엔진이면 물리간격이 비어 도구가 더 기다린다', async () => {
    const 안맞춤 = 가짜({ 간격: 0.02 });
    const a = await 느리게(안맞춤.game, 0.01, { 물리: false, 이름: '시험' });
    expect(a).toMatchObject({ 앞배율: 1, 물리간격: null });
    expect(안맞춤.간격()).toBe(0.02);
    const 없음 = 가짜();
    const b = await 느리게(없음.game, 0.01, { 물리: true, 이름: '시험' });
    expect(b).toMatchObject({ 물리간격: null });
    expect(없음.배율()).toBe(0.01);
  });

  it('게임이 배율을 바꾸면 확인이 다시 두고 게임이 둔 값을 돌려주고, 그대로면 null 이다', async () => {
    const g = 가짜({ 간격: 0.02 });
    const 느림 = await 느리게(g.game, 0.01, { 물리: true, 이름: '시험' });
    if ('틀림' in 느림) throw new Error(느림.틀림);
    expect(await 느림.확인()).toBeNull();
    g.게임이둠(0);
    expect(await 느림.확인()).toBe(0);
    expect(g.배율()).toBe(0.01);
    expect(g.간격()).toBeCloseTo(0.0002);
    await 느림.복원();
    expect(g.배율()).toBe(1);
  });

  it('배율을 못 읽으면 건드리지 않고 틀림, 양수로 못 두면 부를 때 값으로 되돌리고 틀림이다', async () => {
    const 못읽음 = 가짜({ 못읽음: true, 간격: 0.02 });
    expect(await 느리게(못읽음.game, 0.01, { 물리: true, 이름: '시험' })).toMatchObject({ 틀림: expect.stringContaining('못 읽었다') });
    expect(못읽음.간격()).toBe(0.02);
    const 고정 = 가짜({ 배율: 0, 고정: true, 간격: 0.02 });
    expect(await 느리게(고정.game, 0.01, { 물리: true, 이름: '시험' })).toMatchObject({ 틀림: expect.stringContaining('못 두었다') });
    expect(고정.배율()).toBe(0);
    expect(고정.간격()).toBe(0.02);
  });

  it('부를 때 물리 간격이 아주 작으면(앞 묻기가 되돌리지 못하고 꺼짐) 그 값을 기준으로 또 줄이지 않고 아무것도 안 건드리고 틀림이다', async () => {
    const g = 가짜({ 배율: 0.01, 간격: 0.0002 });
    expect(await 느리게(g.game, 0.01, { 물리: true, 이름: '시험' })).toMatchObject({ 틀림: expect.stringContaining('아주 작다') });
    expect(g.간격()).toBe(0.0002);
    expect(await 느리게(g.game, 0.01, { 물리: false, 이름: '시험' })).toMatchObject({ 앞배율: 0.01 });
  });

  it('다시 두기가 안 먹히면 오류 줄을 찍고 게임이 둔 값은 돌려준다', async () => {
    const 오류 = vi.spyOn(console, 'error').mockImplementation(() => {});
    const g = 가짜({ 간격: 0.02 });
    const 느림 = await 느리게(g.game, 0.01, { 물리: true, 이름: '시험' });
    if ('틀림' in 느림) throw new Error(느림.틀림);
    g.game.setTimeScale = async () => {
      throw new Error('연결 끊김');
    };
    g.게임이둠(0);
    expect(await 느림.확인()).toBe(0);
    expect(오류.mock.calls.map((x) => String(x[0])).join('\n')).toContain('다시 못 두었다(연결 끊김)');
    vi.restoreAllMocks();
  });

  it('마칠 때 게임이 스스로 배율 0 으로 두었으면(일시정지 창 · 판 끝 화면) 배우는 중이어도 그대로 두고 멈춤 표시를 안 남긴다 · 물리 간격은 되돌린다', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const 자료 = mkdtempSync(join(tmpdir(), 'game-slow-'));
    try {
      writeFileSync(join(자료, 'game-learning.now'), '1');
      const g = 가짜({ 배율: 1, 간격: 0.02 });
      const 느림 = await 느리게(g.game, 0.01, { 물리: true, 이름: '시험', 자료 });
      if ('틀림' in 느림) throw new Error(느림.틀림);
      g.게임이둠(0);
      await 느림.복원();
      expect(g.배율()).toBe(0);
      expect(g.간격()).toBe(0.02);
      expect(멈춤표시읽기(자료)).toBeNull();
    } finally {
      rmSync(자료, { recursive: true, force: true });
      vi.restoreAllMocks();
    }
  });

  it('배우는 중이면 부를 때 흐르던 게임은 멈춘 채 돌려주고 표시에 부를 때 배율을 남기며, 부를 때 0 이었으면 표시를 건드리지 않는다', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const 자료 = mkdtempSync(join(tmpdir(), 'game-slow-'));
    try {
      writeFileSync(join(자료, 'game-learning.now'), '1');
      const 흐름 = 가짜({ 배율: 1.5, 간격: 0.02 });
      const a = await 느리게(흐름.game, 0.01, { 물리: true, 이름: '시험', 자료 });
      if ('틀림' in a) throw new Error(a.틀림);
      await a.복원();
      expect(흐름.배율()).toBe(0);
      expect(흐름.간격()).toBe(0.02);
      expect(멈춤표시읽기(자료)?.배율).toBe(1.5);
      멈춤표시쓰기(자료, 2);
      const 멈춤 = 가짜({ 배율: 0, 간격: 0.02 });
      const b = await 느리게(멈춤.game, 0.01, { 물리: true, 이름: '시험', 자료 });
      if ('틀림' in b) throw new Error(b.틀림);
      await b.복원();
      expect(멈춤.배율()).toBe(0);
      expect(멈춤표시읽기(자료)?.배율).toBe(2);
    } finally {
      rmSync(자료, { recursive: true, force: true });
      vi.restoreAllMocks();
    }
  });
});

describe('모름 다시 묻기', () => {
  it('모름은 맨 뒤에 한 번 더 묻고, 그래도 모르면 모름에 남기고 끊김이다', async () => {
    const 물음: string[] = [];
    const r = await 차례로묻기(['가', '나', '다'], (x) => x, async (x) => {
      물음.push(x);
      if (x === '나') return 물음.filter((y) => y === '나').length === 1 ? null : true;
      return x === '다' ? null : false;
    });
    expect(물음).toEqual(['가', '나', '다', '나', '다']);
    expect(r).toEqual({ 모름: ['다'], 끊김: true });
    expect(await 차례로묻기(['가'], (x) => x, async () => true)).toEqual({ 모름: [], 끊김: false });
  });

  it(`모름이 ${모름그만}번 연달아 나오면 게임이 멈춘 것으로 보고 남은 것을 안 묻고 끊김이다 · 묻는 중에 줄에 더한 것도 묻는다`, async () => {
    let 물음 = 0;
    const 줄 = Array.from({ length: 50 }, (_, k) => k);
    expect(await 차례로묻기(줄, String, async () => ((물음 += 1), null))).toMatchObject({ 끊김: true });
    expect(물음).toBe(모름그만);
    const 번짐 = [0];
    const 본: number[] = [];
    await 차례로묻기(번짐, String, async (x) => (본.push(x), x < 3 && 번짐.push(x + 1), true));
    expect(본).toEqual([0, 1, 2, 3]);
  });

  it('그만이 참이면 거기서 끊김이다 · 다시 물으려던 것은 안 물은 것이라 모름에 안 넣는다', async () => {
    let 물음 = 0;
    expect(await 차례로묻기([1, 2, 3], String, async () => ((물음 += 1), true), () => 물음 >= 1)).toEqual({ 모름: [], 끊김: true });
    expect(물음).toBe(1);
    물음 = 0;
    expect(await 차례로묻기([1, 2, 3], String, async (x) => ((물음 += 1), x === 1 ? null : true), () => 물음 >= 3)).toEqual({ 모름: [], 끊김: true });
  });
});

describe('셸 끊김 신호', () => {
  it('SIGTERM 을 받으면 신호를 켜고, 마치면 건 받기를 뗀다', async () => {
    const 앞 = process.listenerCount('SIGTERM');
    expect(await 끊김받기(async (s) => (process.emit('SIGTERM'), s.aborted))).toBe(true);
    expect(process.listenerCount('SIGTERM')).toBe(앞);
  });
});
