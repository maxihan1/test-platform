// 멈춘 채 읽기 검사 — 시간을 멈추고 출현기와 풀에 꺼진 채 있는 맨 위 종류만 펼친 뒤, 다음 풀기가 되돌릴 멈춤 표시를 남기는지
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { Game, type Command, type Link } from 'control-cli';
import { afterEach, describe, expect, it } from 'vitest';

import { 멈춘채읽기 } from './authoring-game-info-frozen.js';
import { 풀기 } from './authoring-game-play-freeze.js';

const 폴더들: string[] = [];
afterEach(() => {
  for (const d of 폴더들.splice(0)) rmSync(d, { recursive: true, force: true });
});

const 덧 = { 진행만: true as const, call: ['/M|M.Skip'] };
const 해본다 = async <T,>(_: string, 일: () => Promise<T>): Promise<T | null> => 일().catch(() => null);

describe('멈춘채읽기', () => {
  it('시간을 멈춘 채 출현기와 풀의 꺼진 맨 위 종류를 inactive 로 펼치고, 풀기가 원래 배율로 되돌린다', async () => {
    const 자료 = mkdtempSync(join(tmpdir(), 'game-info-frozen-'));
    폴더들.push(자료);
    let 배율 = 1;
    let 장면 = 'S';
    const 읽은때: { 대상: string; 배율: number; inactive: unknown }[] = [];
    const 길 = (async (c: Command) => {
      const x = c as unknown as Record<string, unknown>;
      if (x.cmd === 'timescale-get') return { ok: true, timeScale: 배율 };
      if (x.cmd === 'timescale-set') {
        배율 = x.scale as number;
        return { ok: true };
      }
      if (x.cmd === 'scenes') return 장면 === '' ? { ok: false, error: '장면 못 읽음' } : { ok: true, active: 장면, loaded: [], loads: 0, unloads: 0 };
      if (x.cmd === 'find') return x.target === '/M' ? { ok: true, found: true, path: '/M', id: '1' } : { ok: true, found: false };
      if (x.cmd === 'find-all') {
        const 켜짐 = [{ path: '/Stage' }, { path: '/M', id: '1' }, { path: '/Pool', id: '2' }, { path: '/Canvas', id: '3' }];
        if (x.inactive !== true) return { ok: true, found: 켜짐 };
        return { ok: true, found: [...켜짐, { path: '/Pool/Boss(Clone)', id: '9', active: false }, { path: '/Pool/Boss(Clone)/Bone', id: '10', active: false }, { path: '/Pool/Imp(Clone)', id: '11', active: false }, { path: '/Pool/Imp(Clone)', id: '12', active: false }, { path: '/Canvas/Popup', id: '13', active: false }] };
      }
      if (x.cmd === 'components') {
        읽은때.push({ 대상: String(x.target), 배율, inactive: x.inactive });
        return { ok: true, components: [{ name: 'Unit', type: 'Game.Unit' }] };
      }
      if (x.cmd === 'members') return { ok: true, fields: [{ name: 'Speed', type: 'Single', value: 2 }], properties: [], methods: [] };
      return { ok: true, value: null };
    }) as unknown as Link;
    const game = new Game(길);

    const r = await 멈춘채읽기(game, { 자료, 주소들: ['/M', '/없음'], 덧, 마감: Date.now() + 60_000, 해본다 });

    expect(r.펼침.sort()).toEqual(['Boss', 'Imp', 'M@S']);
    expect(읽은때.map((x) => x.대상).sort()).toEqual(['//*[@id=11]', '//*[@id=1]', '//*[@id=9]']);
    expect(읽은때.every((x) => x.배율 === 0 && x.inactive === true)).toBe(true);
    expect(existsSync(join(자료, 'game-props', 'Bone.json'))).toBe(false);
    expect(existsSync(join(자료, 'game-props', 'Popup.json'))).toBe(false);
    expect(JSON.parse(readFileSync(join(자료, 'game-props', 'Boss.json'), 'utf8'))).toMatchObject({ 종류: 'Boss', 진행만: true, 꺼진채: true, 칸: { 'Unit.Speed': 2 } });
    expect(JSON.parse(readFileSync(join(자료, 'game-props', 'M@S.json'), 'utf8')).꺼진채).toBeUndefined();
    expect(배율).toBe(0);
    await 풀기(game, 자료, await game.timeScale(), 해본다);
    expect(배율).toBe(1);

    읽은때.length = 0;
    expect((await 멈춘채읽기(game, { 자료, 주소들: ['/M'], 덧, 마감: Date.now() + 60_000, 해본다 })).펼침).toEqual([]);
    expect(읽은때).toEqual([]);
    expect(배율).toBe(1);

    장면 = 'S2';
    expect((await 멈춘채읽기(game, { 자료, 주소들: ['/M'], 덧, 마감: Date.now() + 60_000, 해본다 })).펼침).toEqual(['M@S2']);
    expect(읽은때.map((x) => x.대상)).toEqual(['//*[@id=1]']);
    expect(existsSync(join(자료, 'game-props', 'M@S.json')) && existsSync(join(자료, 'game-props', 'M@S2.json'))).toBe(true);

    읽은때.length = 0;
    장면 = '';
    expect((await 멈춘채읽기(game, { 자료, 주소들: ['/M'], 덧, 마감: Date.now() + 60_000, 해본다 })).펼침).toEqual([]);
    expect(readdirSync(join(자료, 'game-props')).filter((x) => x.startsWith('M'))).toEqual(['M@S.json', 'M@S2.json']);
  });
});
