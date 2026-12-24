// 맵 걷기를 가짜 게임으로 실행한다. 이상한 자리 다섯 가지가 각각 나오고 문제없는 맵에서는 나오지 않는지, 끊겨도 이어 걷는지 본다 (도메인/탐색적테스트 §3.18 "맵 점검")
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { type 맵걷기끝, 맵걷기 } from './mapWalk.js';
import { 가짜맵 } from './mapWalkFake.js';
import { type 맵상태, type 이상한자리, 맵상태만들기, 맵칸셈, 이상묶기 } from './mapWalkGrid.js';
import { 지켜보기 } from './mapWalkWatch.js';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

async function 기다리기<T>(일: Promise<T>): Promise<T> {
  let 끝 = false;
  const 답 = 일.finally(() => (끝 = true));
  답.catch(() => undefined);
  while (!끝) await vi.advanceTimersByTimeAsync(50);
  return 답;
}
const 걷기 = (g: ReturnType<typeof 가짜맵>, s: 맵상태, 그만 = () => false) => 기다리기(맵걷기(g.손, s, 그만, async () => g.것.멈춤));
/** 맵에 다시 들어가며 완료될 때까지 부른다 */
async function 끝까지(g: ReturnType<typeof 가짜맵>, s: 맵상태): Promise<맵걷기끝[]> {
  const 답: 맵걷기끝[] = [];
  while (답.at(-1)?.끝 !== '완료' && 답.length < 20) {
    if (답.at(-1)?.끝 === '다시 입장') g.다시입장();
    답.push(await 걷기(g, s));
  }
  return 답;
}
const 종류들 = (s: 맵상태) => s.이상들.map((x) => x.종류);
const 빈방 = ['##########', '#........#', '#...##...#', '#...##...#', '#........#', '#........#', '##########'];

describe('맵걷기', () => {
  it('문제없는 맵은 모두 걷고 이상한 자리가 하나도 없다. 칸마다 멈추지 않는다', async () => {
    const g = 가짜맵(빈방, { 원점: [-3, 5] });
    const s = g.상태();
    expect(await 걷기(g, s)).toEqual({ 끝: '완료', 왜: expect.any(String), 알림: [] });
    expect(맵칸셈(s.칸)).toEqual({ 갈수있는: 36, 걸음: 36, 남음: 0, 못닿음: 0 });
    expect(s.이상들).toEqual([]);
    expect(s.민곳.length).toBeGreaterThan(8);
    // 걸은 것으로 적은 칸은 캐릭터가 정말 밟은 칸이다
    expect(g.것.밟은.size).toBe(36);
    expect(g.것.걷기수).toBeLessThan(36);
  });

  it('끼임. 네 방향으로 움직이지 못하면 그 자리를 적고 다시 입장하라고 한다. 다음에는 그 칸을 피해 나머지를 걷는다', async () => {
    const g = 가짜맵(['#######', '#.....#', '#..s..#', '#.....#', '#######']);
    const s = g.상태();
    const 답 = await 끝까지(g, s);
    expect(답.map((x) => x.끝)).toEqual(['다시 입장', '완료']);
    expect(답[0]!.왜).toContain('끼어서');
    expect(이상묶기(s).들).toEqual([expect.objectContaining({ 종류: '끼임', 칸수: 1, 칸: 2 * 7 + 3 })]);
    expect(맵칸셈(s.칸).남음).toBe(0);
  });

  it('닿지 못하는 칸. 세 번 걸어도 닿지 못한 칸은 4 로 적고, 이웃한 것은 한 자리로 묶는다', async () => {
    const g = 가짜맵(['########', '#......#', '#..xx..#', '#......#', '########']);
    const s = g.상태();
    expect(await 걷기(g, s)).toMatchObject({ 끝: '완료' });
    expect(맵칸셈(s.칸)).toMatchObject({ 못닿음: 2, 남음: 0 });
    expect(이상묶기(s)).toEqual({ 들: [expect.objectContaining({ 종류: '닿지 못하는 칸', 칸수: 2 })], 빠진: 0 });
  });

  it.each([[4, 57], [5, 45], [6, 30], [6, 52], [6.5, 40]])('속도 %d · 왕복 %dms 로 비스듬히 지나며 스친 막힌 칸을 걸은 칸으로 적지 않는다', async (속도, 왕복_ms) => {
    const g = 가짜맵(['############', '#....x.....#', '#.x......x.#', '#....x.....#', '#..x....x..#', '#..........#', '############'], { 속도, 왕복_ms });
    const s = g.상태();
    expect((await 끝까지(g, s)).at(-1)).toMatchObject({ 끝: '완료' });
    expect(맵칸셈(s.칸)).toMatchObject({ 못닿음: 6, 남음: 0 });
    expect(new Set(종류들(s))).toEqual(new Set(['닿지 못하는 칸']));
  });

  it('막힌 방은 칸마다 세 번씩 걷지 않고 한 묶음으로 센다', async () => {
    const g = 가짜맵(['############', '#...x......#', '#...x......#', '#...x......#', '############'], { 시작: [1.5, 1.5] });
    const s = g.상태();
    expect(await 걷기(g, s)).toMatchObject({ 끝: '완료' });
    expect(맵칸셈(s.칸)).toEqual({ 갈수있는: 30, 걸음: 9, 남음: 0, 못닿음: 21 });
    expect(이상묶기(s).들).toEqual([expect.objectContaining({ 칸수: 21 })]);
    expect(g.것.걷기수).toBeLessThan(60);
  });

  it('맵 밖 이동. 가장자리를 밀다가 벽을 지나가면 나간 자리를 적고 돌아와 이어 걷는다', async () => {
    const g = 가짜맵(['#########', '#.......#', '#.......~~~~', '#.......#', '#########'].map((x) => x.padEnd(12, '#')), { 속도: 9 });
    const s = g.상태();
    expect(await 걷기(g, s)).toMatchObject({ 끝: '완료' });
    expect(s.이상들).toEqual([expect.objectContaining({ 종류: '맵 밖 이동', 자리: [expect.closeTo(7.5, 0), expect.closeTo(2.5, 0)] })]);
  });

  it('떨어짐. 한 칸 안에서 높이가 2 넘게 내려가면 떨어지기 시작한 자리를 적고 다시 입장하라고 한다', async () => {
    const g = 가짜맵(['########', '#......#', '#...o..#', '#......#', '########']);
    const s = g.상태();
    const 답 = await 끝까지(g, s);
    expect(답.map((x) => x.끝)).toEqual(['다시 입장', '완료']);
    expect(종류들(s)).toEqual(['떨어짐']);
    expect(Math.hypot(s.이상들[0]!.자리[0] - 4.5, s.이상들[0]!.자리[1] - 2.5)).toBeLessThan(1);
  });

  it.each([[3, '얕은 턱'], [20, '깊은 구멍']])('높이 %d 를 옆으로 걸으며 떨어져도(%s) 떨어지기 시작한 곳을 적는다', async (바닥깊이) => {
    const g = 가짜맵(['###############', '#....ooooooooo#', '###############'], { 시작: [1.5, 1.5], 바닥깊이 });
    const s = g.상태();
    expect(await 걷기(g, s)).toMatchObject({ 끝: '다시 입장', 왜: expect.stringContaining('떨어졌다') });
    expect(종류들(s)).toEqual(['떨어짐']);
    expect(Math.abs(s.이상들[0]!.자리[0] - 5)).toBeLessThan(1.2);
    // 다음에는 구멍을 피해 간다
    expect(s.위험.some((k) => k % 15 === 5 || k % 15 === 6)).toBe(true);
  });

  it('걸어 내려가는 비탈은 떨어짐이 아니다', async () => {
    const g = 가짜맵([`#${'.'.repeat(30)}#`]);
    const 원래 = g.손.자리;
    g.손.자리 = async () => ((p) => p && [p[0], -0.9 * p[0], p[2]] as const)(await 원래());
    const s = g.상태();
    expect(await 걷기(g, s)).toMatchObject({ 끝: '완료' });
    expect(s.이상들).toEqual([]);
  });

  it('닿지 못하는 물건. 줍는 거리 안에 갈 수 있는 칸이 없는 것만 적는다', async () => {
    const g = 가짜맵(['#######', '#.....#', '#######', '#######', '#######']);
    g.것.물건들 = [{ 이름: '고기', 자리: [3.5, 1.3], 거리: 1.6 }, { 이름: '고기', 자리: [3.5, 2.5], 거리: 1.6 }, { 이름: '고기', 자리: [3.5, 4.5], 거리: 1.6 }, { 이름: '문', 자리: [30, 30], 거리: 1 }];
    const s = g.상태();
    await 걷기(g, s);
    expect(s.이상들.map((x) => [x.종류, x.자리])).toEqual([['닿지 못하는 물건', [3.5, 1.3]], ['닿지 못하는 물건', [30, 30]]]);
  });

  it('한도에서 끊고 다시 부르면 걸은 칸을 다시 걷지 않는다', async () => {
    const 넓은 = ['#'.repeat(22), ...Array.from({ length: 12 }, () => `#${'.'.repeat(20)}#`), '#'.repeat(22)];
    const 한번에 = 가짜맵(넓은);
    await 걷기(한번에, 한번에.상태());
    const g = 가짜맵(넓은);
    const s = g.상태();
    let 부른 = 0;
    for (let 끝 = ''; 끝 !== '완료'; 부른 += 1) {
      const 마감 = Date.now() + 15_000;
      const 앞 = 맵칸셈(s.칸).걸음;
      끝 = (await 걷기(g, s, () => Date.now() >= 마감)).끝;
      expect(맵칸셈(s.칸).걸음).toBeGreaterThanOrEqual(앞);
    }
    expect(부른).toBeGreaterThan(2);
    expect(g.것.걸은거리).toBeLessThan(한번에.것.걸은거리 * 1.15);
    // 앞선 점검의 칸을 이어받아도 같다
    const 이어 = g.상태((i, j) => (j === 1 ? 1 : i === 1 ? 4 : 3));
    expect(맵칸셈(이어.칸)).toEqual({ 갈수있는: 240, 걸음: 20, 남음: 209, 못닿음: 11 });
  });

  it.each([
    ['캐릭터가 사라지면', (g: ReturnType<typeof 가짜맵>) => void (g.것.있다 = false), '자리를 읽지 못했다'],
    ['장면이 변경되면', (g: ReturnType<typeof 가짜맵>) => void (g.것.장면 = '로비'), '로비 로 변경되었다'],
  ])('%s 그때까지 걸은 칸을 남기고 이유를 돌려준다. 다시 들어가면 이어 걷는다', async (_, 일, 이유) => {
    const g = 가짜맵(빈방);
    const s = g.상태();
    setTimeout(() => 일(g), 3_000);
    expect(await 걷기(g, s)).toMatchObject({ 끝: '다시 입장', 왜: expect.stringContaining(이유) });
    const 걸은 = 맵칸셈(s.칸).걸음;
    expect(걸은).toBeGreaterThan(5);
    expect(걸은).toBeLessThan(36);
    expect(s.이상들).toEqual([]);
    g.다시입장();
    expect(await 걷기(g, s)).toMatchObject({ 끝: '완료' });
    expect([맵칸셈(s.칸).걸음, s.이상들]).toEqual([36, []]);
  });

  it('잠깐 막혔던 칸은 나중에 다시 가서 걸은 칸으로 적는다', async () => {
    const g = 가짜맵(빈방);
    const s = g.상태();
    const 원래 = g.손.걷기;
    let 번 = 0;
    // 몬스터에게 막힌 것처럼 처음 두 번은 제자리다
    g.손.걷기 = async (p) => ((번 += 1) <= 2 ? false : 원래(p));
    expect(await 걷기(g, s)).toMatchObject({ 끝: '완료' });
    expect([맵칸셈(s.칸).걸음, s.이상들]).toEqual([36, []]);
  });

  it('좁은 길을 몬스터가 잠깐 막아도 그 너머를 닿지 못한 칸으로 적지 않는다', async () => {
    const g = 가짜맵(['#################', '#...#############', '#...............#', '#...#############', '#################'], { 시작: [1.5, 1.5] });
    const s = g.상태();
    g.것.막은칸 = '5,2';
    setTimeout(() => (g.것.막은칸 = null), 25_000);
    expect(await 걷기(g, s)).toMatchObject({ 끝: '완료' });
    expect([맵칸셈(s.칸).못닿음, s.이상들]).toEqual([0, []]);
  });

  it('게임 시간이 멈춰 있으면 끼임으로 적지 않고 알린다. 풀면 이어 걷는다', async () => {
    const g = 가짜맵(빈방);
    const s = g.상태();
    setTimeout(() => (g.것.멈춤 = true), 2_000);
    expect(await 걷기(g, s)).toMatchObject({ 끝: '게임 멈춤' });
    expect([s.이상들, s.실패, s.위험]).toEqual([[], {}, []]);
    g.것.멈춤 = false;
    expect(await 걷기(g, s)).toMatchObject({ 끝: '완료' });
    expect(s.이상들).toEqual([]);
  });

  it('로비로 옮겨진 것을 맵 밖 이동으로 적지 않는다', async () => {
    const g = 가짜맵(빈방);
    const s = g.상태();
    setTimeout(() => ((g.것.자리 = [200, 0, 200]), (g.것.장면 = '로비')), 3_000);
    expect(await 걷기(g, s)).toMatchObject({ 끝: '다시 입장' });
    expect([s.이상들, s.위험]).toEqual([[], []]);
  });

  it('장면 이름을 한 번 잘못 읽어도 걷는다', async () => {
    const g = 가짜맵(빈방);
    const 원래 = g.손.장면;
    let 번 = 0;
    g.손.장면 = async () => ((번 += 1) === 1 || 번 === 5 ? '?' : 원래());
    expect(await 걷기(g, g.상태())).toMatchObject({ 끝: '완료' });
  });

  it('가는 길이 막혀 밀지 못한 가장자리는 밀어 본 것으로 세지 않고 알린다', async () => {
    const g = 가짜맵(['##########', '#...#....#', '#........#', '#...#....#', '##########'], { 시작: [1.5, 1.5] });
    const s = g.상태();
    // 다 걸은 뒤에 가운데 길이 막힌다
    s.칸.forEach((v, k) => v === 3 && (s.칸[k] = 1));
    g.것.막은칸 = '4,2';
    const r = await 걷기(g, s);
    expect(r).toMatchObject({ 끝: '완료', 알림: [expect.stringMatching(/^가장자리 \d+곳은 가는 길이 막혀/)] });
    expect(s.민곳.every((x) => Math.floor(x / 4) % 10 < 5)).toBe(true);
    // 세 번씩 가 본 곳은 다시 부르고 이어 걸어도 또 가지 않는다
    const 앞 = g.것.걷기수;
    expect(await 걷기(g, s)).toMatchObject({ 끝: '완료', 알림: [expect.stringContaining('바깥으로 눌러 보지 못했다')] });
    expect(g.것.걷기수).toBe(앞);
  });

  it.each([[4, 57], [6, 52]])('속도 %d · 왕복 %dms 로 가장자리에 가다가 자꾸 떨어져도 정해진 만큼만 다시 가고 완료된다', async (속도, 왕복_ms) => {
    const g = 가짜맵(['###########', '#...ooo...#', '#.........#', '#...ooo...#', '###########'], { 시작: [1.5, 1.5], 속도, 왕복_ms });
    const s = g.상태();
    const 답 = await 끝까지(g, s);
    expect(답.at(-1)).toMatchObject({ 끝: '완료', 알림: [expect.stringMatching(/^가장자리 \d+곳은 가는 길이 막혀/)] });
    expect(Object.values(s.막힌가장자리).every((n) => n <= 3)).toBe(true);
    expect(종류들(s)).toContain('떨어짐');
  });

  it('가장자리를 밀다가 끼어도 끼임으로 적고 다시 입장하라고 한다', async () => {
    const g = 가짜맵(['##########', '#........#', '#........#', '##########']);
    const s = g.상태();
    s.칸.forEach((v, k) => v === 3 && (s.칸[k] = 1));
    const 원래 = g.손.밀기;
    let 번 = 0;
    // 셋째로 밀 때 벽에 끼인다
    g.손.밀기 = async (방향, ms) => {
      await 원래(방향, ms);
      if ((번 += 1) === 3) g.것.멈춤 = true;
    };
    const r = await 기다리기(맵걷기(g.손, s, () => false));
    expect(r).toMatchObject({ 끝: '다시 입장', 왜: expect.stringContaining('끼어서') });
    expect(종류들(s)).toEqual(['끼임']);
    g.것.멈춤 = false;
    g.다시입장();
    expect(await 걷기(g, s)).toMatchObject({ 끝: '완료' });
  });

  it('다른 맵에 들어가 있으면 걷지 않고 알린다. 이상한 자리로 적지 않는다', async () => {
    const g = 가짜맵(빈방, { 시작: [500, 500] });
    const s = g.상태();
    expect(await 걷기(g, s)).toMatchObject({ 끝: '다시 입장', 왜: expect.stringContaining('맵 키를 확인한다') });
    expect(s.이상들).toEqual([]);
  });

  it('닿지 않았는데 닿았다고 하는 도우미는 멀쩡한 칸을 이상한 자리로 만들지 않고 던진다', async () => {
    const g = 가짜맵(빈방);
    const s = g.상태();
    g.손.걷기 = async () => true;
    await expect(걷기(g, s)).rejects.toThrow('0.45 안에 들어야');
    expect(s.이상들).toEqual([]);
  });
});

describe('지켜보기', () => {
  const 걸은 = (...자리들: [number, number][]) => {
    const s = 맵상태만들기([0, 1, 2, 3].flatMap((i) => [0, 1, 2].map((j) => [i, j] as const)), []);
    const 본 = 지켜보기(s);
    for (const [x, z] of 자리들) 본.보기([x, 0, z]);
    return [...s.칸].flatMap((v, k) => (v === 1 ? [`${String(k % 4)},${String(Math.floor(k / 4))}`] : []));
  };

  it('읽는 사이에 가로지른 칸은 걸은 칸이고, 모서리만 스친 칸은 아니다', () => {
    expect(걸은([0.8, 1.6], [1.4, 2.2])).toEqual(['0,1', '1,2']);
    expect(걸은([0.5, 0.5], [3.5, 0.5])).toEqual(['0,0', '1,0', '2,0', '3,0']);
    expect(걸은([2.5, 2.5], [0.5, 0.5])).toEqual(['0,0', '1,1', '2,2']);
  });
});

describe('이상묶기', () => {
  it('이웃한 같은 종류를 묶어 칸이 많은 것부터 상한까지 주고, 빠진 곳 수를 알린다', () => {
    const s = 맵상태만들기(Array.from({ length: 40 }, (_, i) => [i, 0] as const), []);
    const 이상 = (칸: number, 종류: 이상한자리['종류'] = '닿지 못하는 칸'): 이상한자리 => ({ 종류, 자리: [칸 + 0.5, 0.5], 칸, 글: '' });
    s.이상들 = [이상(0), 이상(4), 이상(5), 이상(6), 이상(5, '끼임'), 이상(10), 이상(20)];
    expect(이상묶기(s, 3)).toEqual({ 들: [expect.objectContaining({ 칸수: 3, 자리: [5.5, 0.5] }), expect.objectContaining({ 칸수: 1 }), expect.objectContaining({ 칸수: 1 })], 빠진: 2 });
  });
});
