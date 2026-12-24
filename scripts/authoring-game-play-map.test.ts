// 맵 걷기 명령(authoring-game-play --map). 한도와 SIGTERM 으로 끊겨도 칸 상태가 남고, 다시 부르면 이어 걷고, 답이 다음에 할 일을 알려 주는지 본다 (도메인/탐색적테스트 §3.18 "맵 점검")
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { 맵칸셈 } from '@platform/kit/gameplay';
import type { Link } from 'control-cli';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { 가짜맵 } from '../packages/kit/src/gameplay/mapWalkFake.js';
import { 게임자료환경 } from './authoring-check-game.js';
import { 깃발읽기 } from './authoring-game-play-call.js';
import { 실행 } from './authoring-game-play.js';
import { type 맵, 맵목표쓰기, 맵읽기 } from './authoring-xt-map.js';

const 곳 = 'stage:Winter';
const 줄들 = ['##########', '#......s.#', '#........#', '#........#', '#........#', '##########'];
const 게임: Link = async (c) => {
  const cmd = (c as unknown as { cmd: string }).cmd;
  return (cmd === 'ping' ? { ok: true, app: 'g', version: '1' } : cmd === 'timescale-get' ? { ok: true, timeScale: 1 } : cmd === 'screenshot' ? { ok: true, jpg: '' } : { ok: true, last: 0, logs: [], errors: [], events: [] }) as never;
};

let 트리 = '';
let 자료 = '';
let 찍은: string[] = [];
let g: ReturnType<typeof 가짜맵>;
/** 이전 점검의 칸으로 맵을 준다. 훑기 파일을 읽는 것은 authoring-xt-map.test.ts 가 본다 */
const 목표넣기 = (모양: readonly string[]) => {
  const map: 맵 = { origin: [0, 0], size: [모양[0]!.length, 모양.length], cell: 1, cells: [...모양].reverse().join('').replace(/[.s]/g, '3').replace(/#/g, '2') };
  맵목표쓰기(자료, 곳, map, null);
};
const 부르기 = async (...더: string[]): Promise<{ 코드: number; 글: string }> => {
  찍은 = [];
  let 코드: number | undefined;
  const 일 = 실행(['g', 'walk', '손', '--map', 곳, ...더], 트리, { [게임자료환경]: 자료 }, 게임).then((c) => (코드 = c));
  while (코드 === undefined) await vi.advanceTimersByTimeAsync(100);
  await 일;
  return { 코드, 글: 찍은.join('\n') };
};
const 셈 = () => 맵칸셈([...맵읽기(자료)!.map.cells].map(Number));

beforeEach(() => {
  vi.useFakeTimers();
  트리 = mkdtempSync(join(tmpdir(), 'play-map-'));
  자료 = join(트리, 'data');
  for (const d of ['tests/g/helpers', '.control-cli', 'data/xt']) mkdirSync(join(트리, d), { recursive: true });
  writeFileSync(join(트리, '.control-cli', 'held'), 'pc-pc1\n');
  writeFileSync(join(트리, 'tests/g/helpers/walk.helper.ts'), 'export const 손 = () => globalThis.맵손;\nexport const 빈손 = () => ({ 자리: () => null });\n');
  g = 가짜맵(줄들);
  (globalThis as { 맵손?: unknown }).맵손 = g.손;
  for (const k of ['log', 'error'] as const) vi.spyOn(console, k).mockImplementation((...a: unknown[]) => void 찍은.push(a.map(String).join(' ')));
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  rmSync(트리, { recursive: true, force: true });
});

describe('맵 걷기 명령', { timeout: 60_000 }, () => {
  it('--max 를 안 주면 한 번에 가장 길게 부른다', () => {
    expect(깃발읽기(['g', 'walk', '손', '--map', 곳])).toMatchObject({ 남음: ['g', 'walk', '손'], 맵: 곳, 초: 420 });
    expect(깃발읽기(['g', '--map', 곳, '--max', '30'])).toMatchObject({ 초: 30 });
    expect(깃발읽기(['g', '--map'])).toBeNull();
  });

  it('한도에서 스스로 멈추고, 끼이면 다시 입장하라고 하고, 다 걸으면 이상한 자리를 다시 가 보라고 한다', async () => {
    목표넣기(줄들);
    const 처음 = await 부르기('--max', '6');
    expect(처음.코드).toBe(0);
    expect(처음.글).toContain('같은 명령을 바로 다시 부른다');
    const 걸은 = 셈().걸음;
    expect(걸은).toBeGreaterThan(0);
    expect(셈().남음).toBeGreaterThan(0);

    const 끼임 = await 부르기();
    expect(끼임.글).toMatch(/끼어서 움직이지 못한다\. 맵에 다시 들어가 같은 명령을 다시 부른다/);
    expect(끼임.글).toMatch(/이상한 자리 1곳\n {2}끼임 · 좌표 \[[\d.]+, [\d.]+\] · 칸 가운데 \[7\.5, 4\.5\]/);
    g.다시입장();
    const 끝 = await 부르기();
    expect(끝.글).toContain('맵을 다 걸었다. 이제 이상한 자리마다 직접 다시 가 본다');
    expect(끝.글).toContain('남은 칸 0');
    expect(셈()).toEqual({ 갈수있는: 32, 걸음: 32, 남음: 0, 못닿음: 0 });
  });

  it('도우미가 멈춰 한도에 걸리거나 셸이 SIGTERM 으로 끊어도 그때까지 걸은 칸이 남는다', async () => {
    목표넣기(줄들);
    const 원래 = g.손.걷기;
    let 번 = 0;
    g.손.걷기 = (p) => ((번 += 1) > 2 ? new Promise(() => undefined) : 원래(p));
    const 한도 = await 부르기('--max', '20');
    expect([한도.코드, 한도.글]).toEqual([1, expect.stringMatching(/제한 시간 20초[\s\S]*여기까지 걸은 칸은 남았다|여기까지 걸은 칸은 남았다[\s\S]*제한 시간 20초/)]);
    const 걸은 = 셈().걸음;
    expect(걸은).toBeGreaterThan(3);

    g.손.걷기 = 원래;
    setTimeout(() => process.emit('SIGTERM'), 3_000);
    const 끊김 = await 부르기();
    expect(끊김.글).toContain('여기까지 걸은 칸은 남았다');
    expect(셈().걸음).toBeGreaterThan(걸은);
  });

  it('손을 돌려주지 않는 함수와 맵 점검이 아닌 세션은 이유를 알려 준다', async () => {
    expect(await 부르기()).toEqual({ 코드: 2, 글: expect.stringContaining('맵 점검 목표의 탐색 세션에서만') });
    목표넣기(줄들);
    찍은 = [];
    const 일 = 실행(['g', 'walk', '빈손', '--map', 곳], 트리, { [게임자료환경]: 자료 }, 게임);
    for (let i = 0; i < 20; i += 1) await vi.advanceTimersByTimeAsync(100);
    expect([await 일, 찍은.join('\n')]).toEqual([1, expect.stringContaining('없는 것: 장면 · 걷기 · 밀기')]);
  });
});
