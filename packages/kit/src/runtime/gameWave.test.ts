// 웨이브 넘기기 — 게임은 get · setupCall 두 명령만 흉내 낸다. 출현기는 넘긴 뒤 몇 번 읽은 다음에야 웨이브 번호를 올린다
import { describe, expect, it } from 'vitest';

import { 웨이브넘기기 } from './gameWave.js';

/** 쉬는 만큼만 흐르는 시계. 번호가 오른 뒤 출현이 그치길 기다리는 시간이 실제로 흐르지 않게 한다 */
const 가짜시간 = () => {
  let 지금 = 0;
  return { 쉬기: async (ms: number) => void (지금 += ms), 시계: () => 지금 };
};

/** 넘길 때마다 출현이 끝나기까지 읽기 늦음번 동안 번호가 그대로고, 그동안 적 수는 한 마리씩 는다. 뛰기면 번호가 2 오른다(투표 웨이브 자동 건너뜀) */
function 가짜출현기(늦음: number, 뛰기: readonly number[] = []) {
  let 웨이브 = 2;
  let 남은 = -1;
  let 적 = 0;
  const 부름: string[] = [];
  return {
    부름,
    get 웨이브() {
      return 웨이브;
    },
    game: {
      get: async () => {
        if (남은 > 0) (남은 -= 1, (적 += 1));
        else if (남은 === 0) (남은 = -1, (웨이브 += 뛰기.includes(웨이브) ? 2 : 1));
        return 웨이브;
      },
      setupCall: async (주소: string, 메서드: string) => {
        부름.push(`${주소}|${메서드}`);
        if (메서드.endsWith('SkipWave') && 남은 < 0) 남은 = 늦음;
      },
    },
    적수: async () => 적,
  };
}

const 넘기기 = [
  { 주소: '/Pool/Spawner', 메서드: 'Spawner.ClearLive' },
  { 주소: '/Pool/Spawner', 메서드: 'Spawner.SkipWave' },
];
const 자리 = (적수: () => Promise<number> = async () => 0) => ({ 넘기기, 웨이브: { 주소: '/Pool/Spawner', 칸: 'Spawner.waveIndex' }, 적수 });

describe('웨이브넘기기', () => {
  it('출현이 끝나야 번호가 오르는 출현기도 번호가 앞+1 이상이 될 때까지 기다렸다가 다음을 넘긴다 · 투표 웨이브로 2 올라도 된다', async () => {
    const 출현 = 가짜출현기(40, [3]);
    const 나왔나 = async () => 출현.웨이브 >= 7;
    await expect(웨이브넘기기(출현.game, 자리(출현.적수), 나왔나, 가짜시간())).resolves.toBe(true);
    expect(출현.웨이브).toBe(7);
    expect(출현.부름).toHaveLength(8);
  });

  it('원하는 종류가 보이면 번호가 오르길 기다리지 않고 바로 그친다 · 처음부터 보이면 안 넘긴다', async () => {
    const 출현 = 가짜출현기(1000);
    let 읽음 = 0;
    await expect(웨이브넘기기(출현.game, 자리(), async () => (읽음 += 1) > 3, 가짜시간())).resolves.toBe(true);
    expect(출현.부름).toHaveLength(2);
    const 다시 = 가짜출현기(5);
    await expect(웨이브넘기기(다시.game, 자리(), async () => true, 가짜시간())).resolves.toBe(true);
    expect(다시.부름).toEqual([]);
  });

  it('번호가 오른 뒤 늦게 나오는 적도 출현이 그칠 때까지 기다려 찾는다 · 그 사이 다음 넘기기(남은 적 치우기)를 부르지 않는다', async () => {
    const 시간 = 가짜시간();
    let 웨이브 = 2;
    let 시작 = 0;
    let 치움 = false;
    const 부름: string[] = [];
    // 넘기면 번호가 바로 오르고, 넷째 웨이브의 찾는 적은 그 뒤 500ms 에 나온다. 마지막(여섯째)에서는 더 안 넘어간다
    const 켜짐 = () => 웨이브 === 4 && !치움 && 시간.시계() - 시작 >= 500;
    const game = {
      get: async () => 웨이브,
      setupCall: async (_주소: string, 메서드: string) => {
        부름.push(메서드);
        if (메서드.endsWith('ClearLive')) 치움 = true;
        if (메서드.endsWith('SkipWave') && 웨이브 < 6) [웨이브, 시작, 치움] = [웨이브 + 1, 시간.시계(), false];
      },
    };
    await expect(웨이브넘기기(game, 자리(async () => (켜짐() ? 1 : 0)), async () => 켜짐(), 시간)).resolves.toBe(true);
    expect(웨이브).toBe(4);
    expect(부름).toEqual(['Spawner.ClearLive', 'Spawner.SkipWave', 'Spawner.ClearLive', 'Spawner.SkipWave']);
  });

  it('번호가 오른 뒤 처치로 적 수만 줄면 10초에 다음을 넘기고 · 적 수가 오르내리길 그치지 않아도 120초에서 넘긴다', async () => {
    const 넘김 = (적수: () => number) => {
      let 웨이브 = 2;
      return { get: async () => 웨이브, setupCall: async (_주소: string, 메서드: string) => void (메서드.endsWith('SkipWave') && (웨이브 += 1)), 적수: async () => 적수() };
    };
    const 줄기 = 가짜시간();
    let 남은 = 50;
    const 잡힘 = 넘김(() => (남은 = Math.max(0, 남은 - 1)));
    await expect(웨이브넘기기(잡힘, 자리(잡힘.적수), async () => false, { ...줄기, 최대넘김: 1 })).resolves.toBe(false);
    expect(줄기.시계()).toBeGreaterThanOrEqual(10_000);
    expect(줄기.시계()).toBeLessThan(11_000);
    const 출렁 = 가짜시간();
    let 읽음 = 0;
    const 오르내림 = 넘김(() => ((읽음 += 1) % 2) + 1);
    await expect(웨이브넘기기(오르내림, 자리(오르내림.적수), async () => false, { ...출렁, 최대넘김: 1 })).resolves.toBe(false);
    expect(출렁.시계()).toBeGreaterThanOrEqual(120_000);
    expect(출렁.시계()).toBeLessThan(121_000);
  });

  it('최대 넘김까지 안 보이면 거짓을 돌려준다', async () => {
    const 출현 = 가짜출현기(2);
    await expect(웨이브넘기기(출현.game, 자리(), async () => false, { 최대넘김: 3, ...가짜시간() })).resolves.toBe(false);
    expect(출현.웨이브).toBe(5);
  });

  it('게임이 넘기기를 한 번 안 받아 번호 · 적 수가 그대로면 같은 넘기기 call 들을 다시 불러 넘긴다', async () => {
    const 시간 = 가짜시간();
    let 웨이브 = 2;
    let 받은넘기기 = 0;
    const 부름: string[] = [];
    // 첫 SkipWave 는 무시하고 두 번째부터 번호를 올린다
    const game = {
      get: async () => 웨이브,
      setupCall: async (_주소: string, 메서드: string) => {
        부름.push(메서드);
        if (메서드.endsWith('SkipWave') && (받은넘기기 += 1) >= 2) 웨이브 += 1;
      },
    };
    await expect(웨이브넘기기(game, 자리(), async () => 웨이브 >= 3, 시간)).resolves.toBe(true);
    expect(부름).toEqual(['Spawner.ClearLive', 'Spawner.SkipWave', 'Spawner.ClearLive', 'Spawner.SkipWave']);
  });

  it('다시 불러도 번호 · 적 수가 상한 동안 그대로면 던진다 · 다시 부른 횟수가 달라도 같은 글이다(작성의 같은 Fail 비교는 글자 그대로 본다)', async () => {
    const 글 = async (적수: (시계: () => number) => number): Promise<{ 글: string; 부름: number }> => {
      const 시간 = 가짜시간();
      let 부름 = 0;
      const 멈춘 = { get: async () => 2, setupCall: async () => void (부름 += 1) };
      const 오류 = await 웨이브넘기기(멈춘, 자리(async () => 적수(시간.시계)), async () => false, 시간).catch((e: unknown) => e);
      return { 글: 오류 instanceof Error ? 오류.message : String(오류), 부름 };
    };
    const 늘그대로 = await 글(() => 0);
    // 다시 부른 뒤에 적 수가 한 번 움직이면 그만큼 늦게 끊겨 한 번 더 부른다
    const 한번움직임 = await 글((시계) => (시계() >= 15_000 ? 1 : 0));
    expect(한번움직임.부름).toBeGreaterThan(늘그대로.부름);
    expect(한번움직임.글).toBe(늘그대로.글);
    expect(늘그대로.글).toMatch(/^웨이브 2 이 30초 안에 넘어가지 않았습니다 \(10초마다 다시 부름 · /);
  });

  it('번호 · 적 수가 상한 동안 그대로면 시간 초과로 던진다 · 바뀌는 동안은 상한을 넘겨도 기다린다', async () => {
    let 지금 = 0;
    const 쉬기 = async (ms: number) => void (지금 += ms);
    const 시계 = () => 지금;
    // 적이 한 마리씩 느는 동안은 진행 중이라 1분이 넘어도 기다린다
    const 느린 = 가짜출현기(300);
    await expect(웨이브넘기기(느린.game, 자리(느린.적수), async () => 느린.웨이브 >= 3, { 쉬기, 시계, 변화없음ms: 1_000 })).resolves.toBe(true);
    expect(지금).toBeGreaterThan(60_000);
    // 적 수를 못 읽는 출현기가 번호도 안 올리면 상한에 끊긴다
    지금 = 0;
    const 멈춘 = { get: async () => 2, setupCall: async () => undefined };
    await expect(웨이브넘기기(멈춘, 자리(), async () => false, { 쉬기, 시계, 변화없음ms: 1_000 })).rejects.toThrow('웨이브 2 이 1초 안에 넘어가지 않았습니다');
  });

  it('웨이브 번호를 수로 못 읽으면(글자 · null · 빈 글자) 칸 이름을 달아 던진다', async () => {
    for (const 값 of ['abc', null, '']) {
      const 이상 = { get: async () => 값, setupCall: async () => undefined };
      await expect(웨이브넘기기(이상, 자리(), async () => false, 가짜시간())).rejects.toThrow('/Pool/Spawner Spawner.waveIndex 를 수로 못 읽었습니다');
    }
  });

  it('넘긴 직후 적 수를 잠깐 못 읽어도 기다린다 · 상한까지 못 읽으면 마지막 오류를 단다', async () => {
    const 출현 = 가짜출현기(5);
    let 번째 = 0;
    const 흔들림 = async () => {
      번째 += 1;
      if (번째 <= 2) throw new Error('/Pool/Enemies 가 없습니다');
      return 출현.적수();
    };
    await expect(웨이브넘기기(출현.game, 자리(흔들림), async () => 출현.웨이브 >= 3, 가짜시간())).resolves.toBe(true);
    let 지금 = 0;
    const 멈춘 = { get: async () => 2, setupCall: async () => undefined };
    const 늘없음 = async (): Promise<number> => {
      throw new Error('/Pool/Enemies 가 없습니다');
    };
    await expect(
      웨이브넘기기(멈춘, 자리(늘없음), async () => false, { 쉬기: async (ms) => void (지금 += ms), 시계: () => 지금, 변화없음ms: 1_000 }),
    ).rejects.toThrow('마지막 읽기 오류: /Pool/Enemies 가 없습니다');
    // 못 읽는 동안은 다시 부르지 않으니 다시 부른다고 적지 않는다
    await expect(웨이브넘기기(멈춘, 자리(늘없음), async () => false, 가짜시간())).rejects.toThrow(
      '웨이브 2 이 30초 안에 넘어가지 않았습니다 (그동안 웨이브 번호 · 적 수가 그대로 · 마지막 읽기 오류: /Pool/Enemies 가 없습니다)',
    );
  });

  it('넘긴 뒤 웨이브 번호가 내려가면 시간 초과가 아니라 내려갔다고 던진다', async () => {
    let 읽음 = 0;
    const 처음으로 = { get: async () => ((읽음 += 1) === 1 ? 5 : 1), setupCall: async () => undefined };
    await expect(웨이브넘기기(처음으로, 자리(), async () => false, 가짜시간())).rejects.toThrow('웨이브 번호가 5 에서 1 으로 내려갔습니다');
  });
});
