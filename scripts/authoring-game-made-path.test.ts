// 값 파일 만든길이 그 장면의 판 기록 차례를 거슬러 모으는지 본다
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { 만든길, 부름글 } from './authoring-game-made-path.js';

const 폴더들: string[] = [];
afterEach(() => {
  for (const d of 폴더들.splice(0)) rmSync(d, { recursive: true, force: true });
});

function 자료(기록들: readonly [string, { 함수?: string; 인자?: unknown[]; 장면들?: string[] }][]): string {
  const d = mkdtempSync(join(tmpdir(), 'made-path-'));
  폴더들.push(d);
  mkdirSync(join(d, 'game-play'));
  for (const [이름, 몸] of 기록들) writeFileSync(join(d, 'game-play', `${이름}.json`), JSON.stringify(몸));
  return d;
}

describe('만든길', () => {
  it('장면에 들어온 기록부터 지금 부름까지 차례대로 — 앞 판 · 다른 장면 기록은 안 넣는다', () => {
    const d = 자료([
      ['20261203010000000-들어가기', { 함수: '들어가기', 인자: ['Stage1'], 장면들: ['Menu', 'Stage1'] }],
      ['20261203010100000-나가기', { 함수: '나가기', 인자: [], 장면들: ['Stage1', 'Menu'] }],
      ['20261203010200000-들어가기', { 함수: '들어가기', 인자: ['Stage2'], 장면들: ['Menu', 'Stage2'] }],
      ['20261203010300000-심기', { 함수: '심기', 인자: [{ x: 1 }], 장면들: ['Stage2'] }],
      ['20261203010400000-정보모으기', { 함수: '정보모으기', 인자: ['/work/자료', 'stage:2', '--call', '/Spawner|Spawner.Skip'] }],
      ['20261203010450000-함수부르기', { 함수: '함수부르기', 인자: ['/work/자료', '--call', '/Base|Base.SetInvincible|true'] }],
      ['20261203010500000-지켜보기', { 함수: '지켜보기', 인자: [], 장면들: ['Stage2'] }],
    ]);
    expect(만든길(d, 'Stage2', '먹이기(3)')).toEqual([
      '들어가기("Stage2") · game-play/20261203010200000-들어가기.json',
      '심기({"x":1}) · game-play/20261203010300000-심기.json',
      '정보모으기("stage:2","--call","/Spawner|Spawner.Skip") · game-play/20261203010400000-정보모으기.json',
      '함수부르기("--call","/Base|Base.SetInvincible|true") · game-play/20261203010450000-함수부르기.json',
      '먹이기(3)',
    ]);
  });

  it('마지막 기록이 장면을 떠났으면 지금 부름이 장면에 들어온 것이다', () => {
    const d = 자료([['20261203010000000-나가기', { 함수: '나가기', 인자: [], 장면들: ['Stage1', 'Menu'] }]]);
    expect(만든길(d, 'Stage1', '들어가기()')).toEqual(['들어가기()']);
  });

  it('장면을 모르거나 기록 폴더가 없으면 지금 부름만', () => {
    expect(만든길(자료([['20261203010000000-심기', { 함수: '심기', 인자: [], 장면들: ['Stage1'] }]]), null)).toEqual([]);
    expect(만든길(mkdtempSync(join(tmpdir(), 'made-path-')), 'Stage1', '심기()')).toEqual(['심기()']);
  });

  it('긴 인자는 자른다', () => {
    expect(부름글('f', ['a'.repeat(500)]).length).toBeLessThan(200);
  });
});
