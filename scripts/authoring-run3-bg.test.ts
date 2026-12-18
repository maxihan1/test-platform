// 폰 · PC 돌려 보기를 뒤에 띄우고 기다리는 껍데기 검사 — 띄우기 · 아직 돎 · 끝난 출력과 코드 · 도중에 꺼짐
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { 뒤돌기, 뒤돌기끄기, 뒤자리, 우리것인가 } from './authoring-run3-bg.js';

let 자리들: string[] = [];
afterEach(() => {
  for (const d of 자리들) rmSync(d, { recursive: true, force: true });
  자리들 = [];
  vi.restoreAllMocks();
});

const 폴더 = () => {
  const d = mkdtempSync(join(tmpdir(), 'run3-bg-'));
  자리들.push(d);
  return d;
};
const 쉬기 = (ms: number) => new Promise<void>((r) => setTimeout(r, Math.min(ms, 50)));
const 말들 = () => vi.spyOn(console, 'log').mockImplementation(() => {});

describe('뒤돌기 — 명령 한 번 한도(10분)보다 오래 도는 돌려 보기', () => {
  it('처음 부르면 띄우고, 기다림 안에 안 끝나면 3 「아직 돈다」, 끝난 뒤 부르면 뒤에서 낸 출력을 찍고 그 끝 코드를 돌려주며 자리를 지운다', async () => {
    const 결과 = 폴더();
    const 말 = 말들();
    const 명령 = ['sh', '-c', 'echo 시작; sleep 1; echo "빨강 1줄"; exit 1'];
    expect(await 뒤돌기(결과, '게임', 'g', 명령, '[게임 돌려 보기]', {}, { 기다림_ms: 100, 쉬기 })).toBe(3);
    expect(말.mock.calls.map((c) => String(c[0])).join('\n')).toMatch(/뒤에 띄웠다[\s\S]*아직 돈다/);

    expect(await 뒤돌기(결과, '게임', 'g', 명령, '[게임 돌려 보기]', {}, { 기다림_ms: 5_000, 쉬기: (ms) => new Promise((r) => setTimeout(r, Math.min(ms, 100))) })).toBe(1);
    expect(String(말.mock.calls.at(-1)?.[0])).toBe('시작\n빨강 1줄');
    expect(existsSync(뒤자리(결과, '게임').폴더)).toBe(false);
  });

  it('아직 실행 중이면 진행말을 뒤에 띄운 때부터로 불러 그 글을 같이 찍는다', async () => {
    const 결과 = 폴더();
    const 말 = 말들();
    const 앞 = Date.now();
    const 부른때: number[] = [];
    const 진행말 = (부터: number) => {
      부른때.push(부터);
      return '지금까지 Fail 1건(값이 다름 1건)';
    };
    expect(await 뒤돌기(결과, '앱', 'g', ['sh', '-c', 'sleep 5'], '[앱 돌려 보기]', {}, { 기다림_ms: 50, 쉬기 }, 진행말)).toBe(3);
    expect(String(말.mock.calls.at(-1)?.[0])).toMatch(/아직 돈다[^\n]*\n지금까지 Fail 1건\(값이 다름 1건\)$/);
    expect(부른때).toHaveLength(1);
    expect(부른때[0]).toBeGreaterThanOrEqual(앞 - 1000);
    expect(부른때[0]).toBeLessThanOrEqual(Date.now());
    뒤돌기끄기(결과);
  });

  it('준비 실패(4)는 2 로 바꾸지 않고 그대로 돌려준다. 디바이스 문제로 읽혀 다시 할당하지 않게', async () => {
    const 결과 = 폴더();
    말들();
    expect(await 뒤돌기(결과, '앱', 'a', ['sh', '-c', 'echo "준비 실패 — HTTP 500"; exit 4'], '[앱 돌려 보기]', {}, { 기다림_ms: 5_000, 쉬기: (ms) => new Promise((r) => setTimeout(r, Math.min(ms, 100))) })).toBe(4);
  });

  it('다른 폴더로 부르면 앞 것의 결과를 돌려주지 않고 2 로 앞 것을 먼저 받게 한다', async () => {
    const 결과 = 폴더();
    말들();
    const 오류 = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(await 뒤돌기(결과, '게임', 'g1', ['sh', '-c', 'echo 끝'], '[게임 돌려 보기]', {}, { 기다림_ms: 0, 쉬기 })).toBe(3);
    expect(await 뒤돌기(결과, '게임', 'g2', ['sh', '-c', 'echo 다른것'], '[게임 돌려 보기]', {}, { 기다림_ms: 0, 쉬기 })).toBe(2);
    expect(String(오류.mock.calls.at(-1)?.[0])).toMatch(/앞에 부른 g1 돌려 보기를 아직 안 받았다/);
  });

  it('맥에서 작성 끝에 끌 때 도는 묶음만 끄고, 끝난 것 · 번호를 물려받은 남의 프로세스는 건드리지 않는다', async () => {
    const 결과 = 폴더();
    말들();
    expect(await 뒤돌기(결과, '게임', 'g', ['sh', '-c', 'sleep 30'], '[게임 돌려 보기]', {}, { 기다림_ms: 0, 쉬기 })).toBe(3);
    const 자리 = 뒤자리(결과, '게임');
    const pid = Number(readFileSync(자리.pid, 'utf8'));
    expect(우리것인가(pid, 자리.끝)).toBe(true);
    expect(우리것인가(process.pid, 자리.끝)).toBe(false);
    뒤돌기끄기(결과);
    await new Promise((r) => setTimeout(r, 200));
    expect(우리것인가(pid, 자리.끝)).toBe(false);
  });

  it('도는 중에 다시 부르면 새로 띄우지 않고 같은 것을 기다린다', async () => {
    const 결과 = 폴더();
    const 말 = 말들();
    const 명령 = ['sh', '-c', 'sleep 1; echo 끝'];
    expect(await 뒤돌기(결과, '앱', 'g', 명령, '[앱 돌려 보기]', {}, { 기다림_ms: 50, 쉬기 })).toBe(3);
    expect(await 뒤돌기(결과, '앱', 'g', ['sh', '-c', 'echo 다른것'], '[앱 돌려 보기]', {}, { 기다림_ms: 5_000, 쉬기: (ms) => new Promise((r) => setTimeout(r, Math.min(ms, 100))) })).toBe(0);
    expect(String(말.mock.calls.at(-1)?.[0])).toBe('끝');
    expect(말.mock.calls.filter((c) => /뒤에 띄웠다/.test(String(c[0])))).toHaveLength(1);
  });

  it('도중에 꺼졌으면(에이전트가 자식 프로세스를 다 껐다) 3 으로 다시 부르게 하고 다음 부름이 새로 띄운다', async () => {
    const 결과 = 폴더();
    const 말 = 말들();
    expect(await 뒤돌기(결과, '게임', 'g', ['sh', '-c', 'sleep 5'], '[게임 돌려 보기]', {}, { 기다림_ms: 50, 쉬기 })).toBe(3);
    const pid = Number(readFileSync(뒤자리(결과, '게임').pid, 'utf8'));
    process.kill(-pid, 'SIGKILL');
    await new Promise((r) => setTimeout(r, 100));
    expect(await 뒤돌기(결과, '게임', 'g', ['sh', '-c', 'sleep 5'], '[게임 돌려 보기]', {}, { 기다림_ms: 1_000, 쉬기 })).toBe(3);
    expect(String(말.mock.calls.at(-1)?.[0])).toMatch(/도중에 꺼졌다 — 같은 명령을 다시 부르면 남은 것만 다시 띄운다/);
    expect(existsSync(뒤자리(결과, '게임').폴더)).toBe(false);
  });
});
