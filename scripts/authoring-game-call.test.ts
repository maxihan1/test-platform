// 게임 함수 부르기 명령 검사 — 인자 읽기 · 부른 함수와 앞뒤 값을 기록하고 치트 표시를 남기는지 · 실패한 함수는 실패 줄로 남기는지
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { Command, Link } from 'control-cli';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { 배운준비함수 } from './authoring-check-game-setup.js';
import { 부르기깃발읽기, 실행 } from './authoring-game-call.js';

const 폴더들: string[] = [];
afterEach(() => {
  for (const d of 폴더들.splice(0)) rmSync(d, { recursive: true, force: true });
  vi.restoreAllMocks();
});

function 자리만들기(할당 = true): { 자료: string; 트리: string } {
  const 뿌리 = mkdtempSync(join(tmpdir(), 'game-call-'));
  폴더들.push(뿌리);
  const 자료 = join(뿌리, 'data');
  const 트리 = join(뿌리, 'tree');
  mkdirSync(자료, { recursive: true });
  mkdirSync(join(트리, '.control-cli'), { recursive: true });
  if (할당) writeFileSync(join(트리, '.control-cli', 'held'), 'pc-pc1\n');
  return { 자료, 트리 };
}

const 가짜 = (명령: Record<string, unknown>[], 부르면: (c: Record<string, unknown>) => unknown): Link =>
  (async (c: Command) => {
    const cmd = c as unknown as Record<string, unknown>;
    명령.push(cmd);
    return 부르면(cmd);
  }) as unknown as Link;

describe('부르기깃발읽기', () => {
  it('자료 폴더 · call · read 를 읽는다', () => {
    expect(부르기깃발읽기(['/자료', '--call', '/Lumikantle|Lumikantle.SetInvincible|true', '--read', '/Lumikantle|Lumikantle.Invincible'])).toEqual({
      자료: '/자료',
      부름들: [{ 주소: '/Lumikantle', 메서드: 'Lumikantle.SetInvincible', 인자: ['true'] }],
      읽기: [{ 주소: '/Lumikantle', 칸: 'Lumikantle.Invincible' }],
    });
  });

  it('틀린 인자는 까닭 글을 돌려준다', () => {
    expect(부르기깃발읽기(['/자료'])).toContain('--call 을 하나 이상');
    expect(부르기깃발읽기(['/자료', '--call', '/a|메서드만'])).toContain('--call 은');
    expect(부르기깃발읽기(['/자료', '--call', '/a|B.c', '--read', '칸만'])).toContain('--read 는');
    expect(부르기깃발읽기(['/자료', '둘째', '--call', '/a|B.c'])).toContain('자료 폴더 하나');
    expect(부르기깃발읽기(['/자료', ...Array.from({ length: 6 }, () => ['--call', '/a|B.c']).flat()])).toContain('5개까지');
  });
});

describe('실행', () => {
  it('게임플레이 단계에서는 부르지 않는다 — 치트 없이 정상 플레이로 이긴다(2026-12-05 사용자 · 결정 47 뒤 fun QA 는 플레이하지 않는다)', async () => {
    const { 자료, 트리 } = 자리만들기();
    writeFileSync(join(자료, 'game-learn.json'), JSON.stringify({ 쓴ms: 0, 세션: 1, 끝: false, 열쇠: [], 단계: '게임플레이' }));
    const 오류 = vi.spyOn(console, 'error').mockImplementation(() => {});
    const 명령: Record<string, unknown>[] = [];
    expect(await 실행([자료, '--call', '/L|L.Set|true'], 트리, {}, 가짜(명령, () => ({ ok: true })))).toBe(2);
    expect(명령).toEqual([]);
    expect(String(오류.mock.calls[0]?.[0])).toContain('게임플레이 단계에서는 게임 함수 부르기를 하지 않는다');
  });

  it('할당한 디바이스가 없으면 부르지 않는다', async () => {
    const { 자료, 트리 } = 자리만들기(false);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const 명령: Record<string, unknown>[] = [];
    expect(await 실행([자료, '--call', '/L|L.Set|true'], 트리, {}, 가짜(명령, () => ({ ok: true })))).toBe(2);
    expect(명령).toEqual([]);
  });

  it('앞뒤 값을 읽어 비교를 남기고, 기록에 치트 · call 을 달며 치트 표시 파일을 쓴다 — 배운 준비 함수가 된다', async () => {
    const { 자료, 트리 } = 자리만들기();
    const 찍음 = vi.spyOn(console, 'log').mockImplementation(() => {});
    const 명령: Record<string, unknown>[] = [];
    let 무적 = false;
    const 길 = 가짜(명령, (c) => {
      if (c.cmd === 'ping') return { ok: true, app: 'Cats', version: '1.0' };
      if (c.cmd === 'get') return { ok: true, value: 무적 };
      if (c.cmd === 'call') {
        무적 = true;
        return { ok: true, value: null };
      }
      if (c.cmd === 'scenes') return { ok: true, active: 'Stage4', loaded: [], loads: 0, unloads: 0 };
      return { ok: true, value: null };
    });
    expect(await 실행([자료, '--call', '/Lumikantle|Lumikantle.SetInvincible|true', '--read', '/Lumikantle|Lumikantle.Invincible'], 트리, {}, 길)).toBe(0);
    expect(명령.filter((c) => c.cmd === 'call')).toEqual([{ cmd: 'call', target: '/Lumikantle', method: 'Lumikantle.SetInvincible', args: ['true'] }]);
    const 이름 = readdirSync(join(자료, 'game-play')).find((x) => x.endsWith('-함수부르기.json'))!;
    expect(JSON.parse(readFileSync(join(자료, 'game-play', 이름), 'utf8'))).toMatchObject({
      함수: '함수부르기', 인자: ['--call', '/Lumikantle|Lumikantle.SetInvincible|true', '--read', '/Lumikantle|Lumikantle.Invincible'], 치트: true, call: ['/Lumikantle|Lumikantle.SetInvincible|true'], 값: { 함수부르기: { 비교: 'Lumikantle.Invincible false → true' } }, 못한것: [],
    });
    expect(JSON.parse(readFileSync(join(자료, 'game-cheat.json'), 'utf8'))).toMatchObject({ 장면: 'Stage4', call: ['/Lumikantle|Lumikantle.SetInvincible|true'] });
    expect(String(찍음.mock.calls[0]?.[0])).toContain('경고 칸에 적을 비교: Lumikantle.Invincible false → true');
    expect(배운준비함수(자료).배운).toEqual(['/Lumikantle|Lumikantle.SetInvincible|true']);
  });

  it('실패한 함수는 못 한 것에 부름 글로 남기고 1 을 돌려준다. 게임에서는 돌았을 수 있어 치트 표시는 단다 — 배운 준비 함수가 아니다', async () => {
    const { 자료, 트리 } = 자리만들기();
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const 명령: Record<string, unknown>[] = [];
    const 길 = 가짜(명령, (c) => {
      if (c.cmd === 'ping') return { ok: true, app: 'Cats', version: '1.0' };
      if (c.cmd === 'call') return { ok: false, error: '메서드가 없습니다' };
      return { ok: true, value: null };
    });
    expect(await 실행([자료, '--call', '/M|M.Kill'], 트리, {}, 길)).toBe(1);
    const 이름 = readdirSync(join(자료, 'game-play')).find((x) => x.endsWith('-함수부르기.json'))!;
    expect((JSON.parse(readFileSync(join(자료, 'game-play', 이름), 'utf8')) as { 못한것: string[] }).못한것[0]).toMatch(/^\/M\|M\.Kill: /);
    expect(JSON.parse(readFileSync(join(자료, 'game-cheat.json'), 'utf8'))).toMatchObject({ 장면: null });
    expect(배운준비함수(자료).배운).toEqual([]);
  });
});
