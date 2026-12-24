// Cats Go! 맵 걷기 도우미(tests/cat/helpers/walk.helper.ts)를 실제 맵 격자 위의 가짜 게임으로 실행한다. 문제없는 맵에서 이상한 자리가 나오지 않는지 보고 걷는 시간을 계산한다
// 맵 10개의 계산표는 MAP_WALK=6,36 npx vitest run scripts/funqa-sync/map-walk.test.ts 로 낸다(캐릭터 속도, 명령 왕복 ms). 평소에는 가장 작은 맵 하나를 왕복 둘로 본다. 왕복이 길면 읽고 키를 떼는 사이에 목표를 지나친다. 실측이 아니다. 몬스터 · 화면 읽기 · 미끄러짐은 넣지 않았다
import { afterEach, expect, it, vi } from 'vitest';

import type { GameDriver } from '@platform/kit';
import { 맵걷기, 맵상태만들기, 맵칸셈 } from '@platform/kit/gameplay';

import { 장면격자 } from '../../tests/cat/helpers/grid.helper.js';
import { 맵걷기도우미 } from '../../tests/cat/helpers/walk.helper.js';

const 표 = process.env.MAP_WALK?.split(',').map(Number);
// 루미의 걷기 속도 6 은 CAT-TP-011, 왕복 36ms 는 2026-11-25 실측(진행판 PR #993)이다
const 평소: [string, number, number, number][] = [['BossRoom3', 6, 36, 12], ['BossRoom3', 6, 57, 12]];
const 볼것 = 표 === undefined ? 평소 : Object.keys(장면격자).map((장면): [string, number, number, number] => [장면, 표[0]!, 표[1]!, 60]);

afterEach(() => void vi.useRealTimers());

it.each(볼것)('%s 을 속도 %d · 왕복 %dms 로 %d분 안에 모두 걷고 이상한 자리가 없다', { timeout: 120_000 }, async (장면, 속도, 왕복_ms, 한도분) => {
  vi.useFakeTimers();
  const g = 장면격자[장면]!;
  const 칸들 = [...g.칸].map((c, k) => ({ c, 칸: [g.최소i + (k % g.너비), g.최소j + Math.floor(k / g.너비)] as [number, number] }));
  const 열림 = 칸들.filter((x) => x.c === '1').map((x) => x.칸);
  const 열린 = new Set(열림.map(String));
  const 갈까 = (x: number, z: number): boolean => 열린.has(`${String(Math.floor(x))},${String(Math.floor(z))}`);
  let [x, z] = [열림[0]![0] + 0.5, 열림[0]![1] + 0.5];
  let 앞때 = Date.now();
  const 눌린 = new Set<string>();
  const 왕복 = async (): Promise<void> => {
    await new Promise((r) => setTimeout(r, 왕복_ms));
    for (; 앞때 + 10 <= Date.now(); 앞때 += 10) {
      const [dx, dz] = [Number(눌린.has('RightArrow')) - Number(눌린.has('LeftArrow')), Number(눌린.has('UpArrow')) - Number(눌린.has('DownArrow'))];
      const 걸음 = (속도 * 0.01) / (Math.hypot(dx, dz) || 1);
      if (갈까(x + dx * 걸음, z)) x += dx * 걸음;
      if (갈까(x, z + dz * 걸음)) z += dz * 걸음;
    }
  };
  const 게임 = {
    get: async () => (await 왕복(), [x, 0, z]),
    scenes: async () => (await 왕복(), { active: 장면 }),
    findAll: async () => (await 왕복(), []),
    keyDown: async (k: string) => (await 왕복(), void 눌린.add(k)),
    keyUp: async (k: string) => (await 왕복(), void 눌린.delete(k)),
    key: async (k: string, o: { duration: number }) => {
      await 왕복();
      눌린.add(k);
      await new Promise((r) => setTimeout(r, o.duration * 1000));
      await 왕복();
      눌린.delete(k);
    },
  } as unknown as GameDriver;
  const s = 맵상태만들기(열림, 칸들.filter((v) => v.c === '2').map((v) => v.칸));
  const 시작 = Date.now();
  let 다걸은 = 0;
  let 끝 = false;
  const 일 = 맵걷기(맵걷기도우미(게임), s, () => false).finally(() => (끝 = true));
  while (!끝) {
    await vi.advanceTimersByTimeAsync(1_000);
    if (다걸은 === 0 && 맵칸셈(s.칸).남음 === 0) 다걸은 = Date.now();
  }
  expect(await 일).toMatchObject({ 끝: '완료', 알림: [] });
  expect(s.이상들).toEqual([]);
  expect(맵칸셈(s.칸)).toMatchObject({ 걸음: 열림.length, 못닿음: 0 });
  const 분 = (ms: number): string => (ms / 60_000).toFixed(1);
  if (표 !== undefined) console.log(`${장면} 칸 ${String(열림.length)} · 걷기 ${분(다걸은 - 시작)}분 · 가장자리 ${String(s.민곳.length)}곳 ${분(Date.now() - 다걸은)}분`);
  expect(Date.now() - 시작).toBeLessThan(한도분 * 60_000);
});
