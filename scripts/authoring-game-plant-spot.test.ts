// 심을 자리 도우미 검사 — 심기 지도에서 가장 가까운 심을 수 있는 칸 · 미리보기가 그 칸에 오게 설 자리와 방향 · 심기 지도를 만들 때 미리보기 거리 재기 (도메인/게임 §3.10 "맵 파악")
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { type 맵훑기, type 심기지도, 심기지도읽기, 심기지도파일, 훑기파일 } from './authoring-game-nav-file.js';
import { 지도묻기 } from './authoring-game-plant-ask.js';
import type { Command, Link } from 'control-cli';

import { 가까운심을칸, 설자리길, 실행 } from './authoring-game-plant-spot.js';

let 지울곳: string[] = [];
afterEach(() => {
  for (const d of 지울곳) rmSync(d, { recursive: true, force: true });
  지울곳 = [];
  vi.restoreAllMocks();
});

const 곳 = 'stage:SceneX';
const 지도: 심기지도 = { 곳, 칸크기: 1, 간격: 2, 미리보기: 'Preview(Clone)', 선택자: '/Pool/Preview', 판정: 'Preview.IsFree', 칸들: [[0, 0, false], [2, 0, true], [4, 0, true], [2, 2, false]], 끊김: false, 때: '2026-12-02T02:00:00.000Z', 앞거리: 1 };
const 훑음 = (열림: Array<[number, number]>): 맵훑기 => ({ 곳, 칸크기: 1, 열림, 막힘: [], 끊김: false, 못심음: [], 캐릭터: '/Hero', 때: '2026-12-02T01:00:00.000Z' });

describe('심을 자리 도우미', () => {
  it('가장 가까운 심을 수 있는 칸을 거리 순으로 내고, 미리보기가 그 칸에 오게 열린 칸에 설 자리와 바라볼 방향을 준다', () => {
    const r = 가까운심을칸(지도, 훑음([[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]]), [0.5, 0.5]);
    expect(r).toEqual([{ 칸: [2.5, 0.5], 거리: 2, 설자리: [1.5, 0.5], 방향: [1, 0] }, { 칸: [4.5, 0.5], 거리: 4, 설자리: [3.5, 0.5], 방향: [1, 0] }]);
    // 다가가는 쪽 자리가 막혔으면 다른 방향 가운데 열린 칸에 선다
    const 옆만 = 가까운심을칸(지도, 훑음([[0, 0], [2, 0], [2, 1]]), [0.5, 0.5], 1);
    expect(옆만).toEqual([{ 칸: [2.5, 0.5], 거리: 2, 설자리: [2.5, 1.5], 방향: [0, -1] }]);
    // 여덟 방향 모두 설 자리가 막힌 칸은 빼고 그다음 칸을 낸다
    expect(가까운심을칸(지도, 훑음([[0, 0], [5, 0]]), [0.5, 0.5], 1)).toEqual([{ 칸: [4.5, 0.5], 거리: 4, 설자리: [5.5, 0.5], 방향: [-1, 0] }]);
  });

  it('미리보기 거리를 모르는 옛 지도면 칸만 낸다', () => {
    const { 앞거리: _앞, ...옛 } = 지도;
    expect(가까운심을칸(옛, null, [0.5, 0.5], 1)).toEqual([{ 칸: [2.5, 0.5], 거리: 2 }]);
  });

  it('명령은 곳의 심기 지도로 찍고, 지도가 없으면 만드는 명령을 찍고 2', async () => {
    const d = mkdtempSync(join(tmpdir(), 'plant-spot-'));
    지울곳.push(d);
    const 찍음 = vi.spyOn(console, 'log').mockImplementation(() => {});
    const 오류 = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(await 실행([d, 곳, '0.5,0.5'])).toBe(2);
    expect(String(오류.mock.calls[0]?.[0])).toContain('plant-ask.ts');
    mkdirSync(dirname(심기지도파일(d, 곳)), { recursive: true });
    writeFileSync(훑기파일(d, 곳), JSON.stringify(훑음([[0, 0], [1, 0], [2, 0]])));
    writeFileSync(심기지도파일(d, 곳), JSON.stringify(지도));
    expect(await 실행([d, 곳, '0.5,0.5', '--수', '1'])).toBe(0);
    const 글 = 찍음.mock.calls.map((c) => String(c[0])).join('\n');
    expect(글).toContain('(2.5,0.5)');
    expect(글).toContain('(1.5,0.5)');
    expect(글).toContain('캐릭터 앞 1');
    expect(await 실행([d, 곳, 'x'])).toBe(2);
    expect(await 실행([d, 곳, ','])).toBe(2);
    expect(await 실행([d, 곳, ' ,5'])).toBe(2);
  });

  it('심기 지도를 만들 때 미리보기와 캐릭터의 바닥 거리를 재 남기고, 거리 없이 다 만든 지도는 다시 묻지 않고 거리만 더한다', async () => {
    const d = mkdtempSync(join(tmpdir(), 'plant-spot-'));
    지울곳.push(d);
    mkdirSync(dirname(훑기파일(d, 곳)), { recursive: true });
    writeFileSync(훑기파일(d, 곳), JSON.stringify(훑음([[0, 0]])));
    const { 앞거리: _앞, ...옛 } = { ...지도, 칸들: [[0, 0, true]] as 심기지도['칸들'] };
    writeFileSync(심기지도파일(d, 곳), JSON.stringify(옛));
    const 부름: string[] = [];
    const 자리: Record<string, number[]> = { '/Pool/Preview(Clone)': [4, 0.5, 5], '/Hero': [4, 0, 4] };
    const game = {
      call: async (c: Record<string, unknown>) => (부름.push(String(c.cmd)), { ok: true, value: 자리[String(c.target)] }),
      findAll: async () => [{ path: '/Pool/Preview(Clone)' }],
    };
    expect(await 지도묻기(game as never, d, 곳, '/Pool/Preview', 'Preview.IsFree', 2, 60_000, async () => undefined)).toMatchObject({ 물음: 0, 지도: { 앞거리: 1, 칸들: [[0, 0, true]] } });
    expect(부름).not.toContain('set');
    expect(심기지도읽기(d, 곳)?.앞거리).toBe(1);
  });

  it('거리 없이 다 만든 지도에서 거리를 못 재거나 다섯 칸을 넘으면 다시 묻지 않고 이유를 돌려주며 지도는 그대로 둔다', async () => {
    const d = mkdtempSync(join(tmpdir(), 'plant-spot-'));
    지울곳.push(d);
    mkdirSync(dirname(훑기파일(d, 곳)), { recursive: true });
    writeFileSync(훑기파일(d, 곳), JSON.stringify(훑음([[0, 0]])));
    const { 앞거리: _앞, ...옛 } = { ...지도, 칸들: [[0, 0, true]] as 심기지도['칸들'] };
    writeFileSync(심기지도파일(d, 곳), JSON.stringify(옛));
    for (const 캐릭터 of [undefined, [40, 0, 5]]) {
      const 부름: string[] = [];
      const game = {
        call: async (c: Record<string, unknown>) => (부름.push(String(c.cmd)), { ok: true, value: c.target === '/Hero' ? 캐릭터 : [4, 0.5, 5] }),
        findAll: async () => [{ path: '/Pool/Preview(Clone)' }],
      };
      const r = await 지도묻기(game as never, d, 곳, '/Pool/Preview', 'Preview.IsFree', 2, 60_000, async () => undefined);
      expect(r).toMatchObject({ 물음: 0, 틀림: expect.stringContaining('거리를 못 쟀다') });
      expect(부름).not.toContain('set');
      expect(심기지도읽기(d, 곳)?.앞거리).toBeUndefined();
    }
  });
});

describe('심을 자리까지 경로 · 도착 뒤 미리보기 확인', () => {
  // 가운데 x=2 줄이 j=0~2 에서 막혔다(못 심는 곳 상자 같은). 돌아가는 길은 j=3 줄뿐이다
  const 열림: Array<[number, number]> = [[0, 0], [1, 0], [0, 1], [0, 2], [0, 3], [1, 3], [2, 3], [3, 3], [3, 2], [3, 1], [3, 0], [4, 0], [5, 0]];
  const 준비 = (): string => {
    const d = mkdtempSync(join(tmpdir(), 'plant-spot-'));
    지울곳.push(d);
    mkdirSync(dirname(훑기파일(d, 곳)), { recursive: true });
    writeFileSync(join(d, 'game-map.txt'), `## 진행 (STAGE) — 1개\n- ${곳} · 맵 · 배움 ${JSON.stringify({ env: {}, data: { 장면: 'SceneX', 상태: '가봄' }, text: '맵', build: '1', belief: 'SEEN' })}`);
    writeFileSync(훑기파일(d, 곳), JSON.stringify(훑음(열림)));
    writeFileSync(심기지도파일(d, 곳), JSON.stringify({ ...지도, 칸들: [[4, 0, true], [0, 0, false]] }));
    return d;
  };

  it('설 자리까지 맵 훑기 격자로 막힌 줄을 돌아가는 거쳐 갈 점을 내고, 명령도 그 점을 찍는다', async () => {
    const d = 준비();
    const 길 = 설자리길(d, 곳, [0.5, 0.5], [3.5, 0.5]);
    if (typeof 길 === 'string') throw new Error(길);
    expect(길.some((q) => q[1] >= 3)).toBe(true);
    expect(길.at(-1)).toEqual([3.5, 0.5]);
    const 찍음 = vi.spyOn(console, 'log').mockImplementation(() => {});
    expect(await 실행([d, 곳, '0.5,0.5', '--수', '1'])).toBe(0);
    expect(찍음.mock.calls.map((c) => String(c[0])).join('\n')).toContain(`거쳐 갈 점 ${JSON.stringify(길)}`);
    // 캐릭터가 다른 데 있으면 --출발 에서 길을 낸다 · 좌표 뒤에 붙인 --지금 은 조용히 넘기지 않는다
    찍음.mockClear();
    expect(await 실행([d, 곳, '2.5,0.5', '--출발', '0.5,0.5', '--수', '1'])).toBe(0);
    expect(찍음.mock.calls.map((c) => String(c[0])).join('\n')).toContain(`거쳐 갈 점 ${JSON.stringify(길)}`);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(await 실행([d, 곳, '0.5,0.5', '--지금'])).toBe(2);
    expect(await 실행([d, 곳, '0.5,0.5', '--출발', ','])).toBe(2);
  });

  it('--지금 은 게임에서 미리보기 자리를 읽어 심기 지도로 심을 수 있나 보고, 아니면 가장 가까운 심을 수 있는 칸까지 옮길 만큼을 찍는다', async () => {
    const d = 준비();
    const 가짜 = (자리: number[]): Link => (async (c: Command) => {
      const x = c as unknown as Record<string, unknown>;
      if (x.cmd === 'find-all') return { ok: true, found: [{ path: '/Pool/Preview(Clone)' }] };
      if (x.cmd === 'get' && x.target === '/Pool/Preview(Clone)' && x.prop === 'Transform.position') return { ok: true, value: 자리 };
      return { ok: true };
    }) as unknown as Link;
    const 찍음 = vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(await 실행([d, 곳, '--지금'], d, {}, 가짜([0.6, 0.2, 0.4]))).toBe(1);
    const 글 = 찍음.mock.calls.map((c) => String(c[0])).join('\n');
    expect(글).toContain('미리보기가 (0.6,0.4)');
    expect(글).toContain('심을 수 없다');
    expect(글).toContain('(4.5,0.5) 까지 지금 방향 그대로 (3.9,0.1) 만큼');
    expect(글).toContain('설 자리 (3.5,0.5) 에서 방향 (1,0)');
    찍음.mockClear();
    expect(await 실행([d, 곳, '--지금'], d, {}, 가짜([4.4, 0.2, 0.6]))).toBe(0);
    expect(찍음.mock.calls.map((c) => String(c[0])).join('\n')).toContain('심을 수 있다');
  });
});
