// 게임 파일 이어 받기 — 남기고 받아 오기 · 거르는 파일 · 수정 시각 · 빌드가 바뀌면 맵 · 상한
import { lstatSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { 게임파일가져오기, 게임파일남기기 } from './authoring-game-carry.js';

const 지울곳: string[] = [];
afterEach(() => {
  for (const d of 지울곳.splice(0)) rmSync(d, { recursive: true, force: true });
});
const 새폴더 = (): string => {
  const d = mkdtempSync(join(tmpdir(), 'game-carry-'));
  지울곳.push(d);
  return d;
};
const 쓰기 = (자리: string, 글 = '{}', 때?: Date): void => {
  mkdirSync(dirname(자리), { recursive: true });
  writeFileSync(자리, 글);
  if (때 !== undefined) utimesSync(자리, 때, 때);
};
const 없나 = (자리: string): boolean => lstatSync(자리, { throwIfNoEntry: false }) === undefined;
const 옛때 = new Date('2026-11-28T08:32:45Z');

describe('게임 파일 이어 받기', () => {
  it('판 기록 json · 시뮬 입력 json 과 세계 코드 js · 값 파일을 남겨 다음 작성의 빈 자료 폴더로 받아 오고, 수정 시각을 지킨다', () => {
    const 바탕 = 새폴더();
    const 앞 = 새폴더();
    쓰기(join(앞, 'game-play', '20261128083245306-둘째맵손.json'), '{"값":{"이김":true}}', 옛때);
    쓰기(join(앞, 'game-play', '20261128083245306-둘째맵손.jpg'), '사진');
    쓰기(join(앞, 'game-calc', '둘째맵시뮬.json'), '{"계산":"시뮬"}');
    쓰기(join(앞, 'game-calc', 'catsgo.world.js'), 'export default {}');
    쓰기(join(앞, 'game-props', 'Plant.json'), '{}');
    쓰기(join(앞, 'game-nav', '둘째-1234abcd.json'), '{}');
    expect(게임파일남기기({ 바탕, 접두사: 'CGP', 자료: 앞 }, [], '59')).toEqual(['game-play 1', 'game-calc 2', 'game-props 1', 'game-nav 1']);

    const 다음 = 새폴더();
    expect(게임파일가져오기({ 바탕, 접두사: 'CGP', 자료: 다음 }, '59', null)).toEqual(['game-play 1', 'game-calc 2', 'game-props 1', 'game-nav 1']);
    expect(readFileSync(join(다음, 'game-calc', '둘째맵시뮬.json'), 'utf8')).toBe('{"계산":"시뮬"}');
    expect(lstatSync(join(다음, 'game-play', '20261128083245306-둘째맵손.json')).mtimeMs).toBe(옛때.getTime());
    expect(없나(join(다음, 'game-play', '20261128083245306-둘째맵손.jpg'))).toBe(true);
    // 빌드가 다르면 그 빌드에서 본 것(판 기록 · 값 파일 · 맵)은 안 받고 시뮬 입력만 받는다 · 빌드를 모르면 다르다고 안 본다
    expect(게임파일가져오기({ 바탕, 접두사: 'CGP', 자료: 새폴더() }, '60', null)).toEqual(['game-calc 2']);
    expect(게임파일가져오기({ 바탕, 접두사: 'CGP', 자료: 새폴더() }, undefined, null)).toEqual(['game-play 1', 'game-calc 2', 'game-props 1', 'game-nav 1']);
  });

  it('자료 폴더에 이미 있는 파일은 덮지 않고, 비밀번호가 든 파일 · 링크 · 상한을 넘는 파일 · 잘못된 접두사는 남기지 않는다', () => {
    const 바탕 = 새폴더();
    const 앞 = 새폴더();
    쓰기(join(앞, 'game-calc', '가.json'), '{"앞":1}');
    쓰기(join(앞, 'game-calc', '비밀.json'), '{"pw":"CGP-PW-9"}');
    쓰기(join(앞, 'game-calc', '큰.json'), 'x'.repeat(2_000_001));
    symlinkSync('/etc/hosts', join(앞, 'game-calc', '링크.json'));
    expect(게임파일남기기({ 바탕, 접두사: 'CGP', 자료: 앞 }, ['CGP-PW-9'], undefined)).toEqual(['game-calc 1']);
    expect(게임파일남기기({ 바탕, 접두사: '../x', 자료: 앞 }, [], undefined)).toEqual([]);
    const 다음 = 새폴더();
    쓰기(join(다음, 'game-calc', '가.json'), '{"이번":1}');
    expect(게임파일가져오기({ 바탕, 접두사: 'CGP', 자료: 다음 }, undefined, null)).toEqual([]);
    expect(readFileSync(join(다음, 'game-calc', '가.json'), 'utf8')).toBe('{"이번":1}');
  });

  it('빌드가 바뀐 뒤 남기면 빌드따라 폴더를 이번 것으로 바꾸고, 빌드를 모르면 빌드따라 폴더는 안 남기며, 쌓인 것이 상한을 넘으면 오래된 것부터 버린다', () => {
    const 바탕 = 새폴더();
    const 앞 = 새폴더();
    쓰기(join(앞, 'game-nav', '옛맵-11111111.json'), '{}');
    쓰기(join(앞, 'game-play', '20261127000000000-옛판.json'), 'x'.repeat(60), new Date('2026-11-27T00:00:00Z'));
    쓰기(join(앞, 'game-calc', '옛시뮬.json'), 'z'.repeat(30), new Date('2026-11-26T00:00:00Z'));
    게임파일남기기({ 바탕, 접두사: 'CGP', 자료: 앞 }, [], '59');
    const 모름 = 새폴더();
    쓰기(join(모름, 'game-nav', '모름맵-33333333.json'), '{}');
    쓰기(join(모름, 'game-calc', '모름시뮬.json'), '{}');
    expect(게임파일남기기({ 바탕, 접두사: 'CGP', 자료: 모름 }, [], undefined)).toEqual(['game-calc 1']);
    const 다음 = 새폴더();
    쓰기(join(다음, 'game-nav', '새맵-22222222.json'), '{}');
    쓰기(join(다음, 'game-play', '20261129000000000-새판.json'), 'y'.repeat(60));
    게임파일남기기({ 바탕, 접두사: 'CGP', 자료: 다음 }, [], '60', 80);
    const 받음 = 새폴더();
    expect(게임파일가져오기({ 바탕, 접두사: 'CGP', 자료: 받음 }, '60', null)).toEqual(['game-play 1', 'game-calc 1', 'game-nav 1']);
    expect(없나(join(받음, 'game-nav', '옛맵-11111111.json'))).toBe(true);
    expect(없나(join(받음, 'game-nav', '모름맵-33333333.json'))).toBe(true);
    expect(없나(join(받음, 'game-play', '20261127000000000-옛판.json'))).toBe(true);
    expect(없나(join(받음, 'game-calc', '옛시뮬.json'))).toBe(true);
    expect(없나(join(받음, 'game-play', '20261129000000000-새판.json'))).toBe(false);
  });

  it('계획 줄(game-trials)은 서버 지도에 안 올려 이 자리로 넘긴다 — 빌드가 바뀌어도 받는다 (AIM-F6-01)', () => {
    const 바탕 = 새폴더();
    const 앞 = 새폴더();
    쓰기(join(앞, 'game-trials', 'trials.json'), '{"elements":[]}');
    expect(게임파일남기기({ 바탕, 접두사: 'CGP', 자료: 앞 }, [], '59')).toEqual(['game-trials 1']);
    const 다음 = 새폴더();
    expect(게임파일가져오기({ 바탕, 접두사: 'CGP', 자료: 다음 }, '60', null)).toEqual(['game-trials 1']);
    expect(readFileSync(join(다음, 'game-trials', 'trials.json'), 'utf8')).toBe('{"elements":[]}');
    // 계획 글은 하나뿐인 사본이라 상한을 넘어도 안 버린다
    쓰기(join(앞, 'game-trials', 'trials.json'), 'x'.repeat(50), new Date('2026-11-01T00:00:00Z'));
    쓰기(join(앞, 'game-calc', '새시뮬.json'), 'y'.repeat(50));
    게임파일남기기({ 바탕, 접두사: 'CGP', 자료: 앞 }, [], '59', 60);
    expect(없나(join(바탕, 'game-learn-files', 'CGP', 'game-trials', 'trials.json'))).toBe(false);
  });

  it('확인 줄이 대 본 판 기록은 빌드가 바뀌어도 · 상한을 넘어도 안 지운다 — 옛 빌드 것은 kept/<빌드> 에 두고 받아 오지 않는다 (작성-앱-배우기.md §3.6 「지도 확인 기준」 3)', () => {
    const 바탕 = 새폴더();
    const 앞 = 새폴더();
    const 판 = (이름: string, 계획: string, 글: string) => 쓰기(join(앞, 'game-play', `${이름}.json`), JSON.stringify({ 끝글: [{ 주소: 글 === '' ? 'MenuText' : 'WaveText', 경로: '/W', 글 }], 값기록: { 계획, 볼값: [], 간격ms: 2000, 때: [], 어긋남: null, 화면다름: [] } }), new Date('2026-11-27T00:00:00Z'));
    판('20261127000000001-가', 'trial:가', '6');
    판('20261127000000002-나', 'trial:나', '6');
    판('20261127000000003-딴', 'trial:가', '');
    const 확인 = { text: '웨이브는 여섯이다', belief: 'CONFIRMED', seen: 2, build: '59', data: { 대봄: { 값: { 주소: 'WaveText' }, 기대: [{ 값: '6' }] } } };
    쓰기(join(앞, 'game-map.txt'), ['# 게임 지도', '', '## 규칙 (RULE) — 1개', `- rule:웨이브 · 웨이브 · 배움 ${JSON.stringify(확인)}`].join('\n'));
    게임파일남기기({ 바탕, 접두사: 'CGP', 자료: 앞 }, [], '59', 10);
    const 둔 = join(바탕, 'game-learn-files', 'CGP', 'game-play');
    expect([없나(join(둔, '20261127000000001-가.json')), 없나(join(둔, '20261127000000002-나.json')), 없나(join(둔, '20261127000000003-딴.json'))]).toEqual([false, false, true]);
    const 다음 = 새폴더();
    쓰기(join(다음, 'game-map.txt'), ['# 게임 지도', '', '## 규칙 (RULE) — 1개', `- rule:웨이브 · 웨이브 · 배움 ${JSON.stringify(확인)}`].join('\n'));
    쓰기(join(다음, 'game-play', '20261201000000000-새판.json'), '{}');
    게임파일남기기({ 바탕, 접두사: 'CGP', 자료: 다음 }, [], '60');
    expect(없나(join(바탕, 'game-learn-files', 'CGP', 'kept', '59', 'game-play', '20261127000000001-가.json'))).toBe(false);
    expect(없나(join(둔, '20261127000000001-가.json'))).toBe(true);
    const 받음 = 새폴더();
    expect(게임파일가져오기({ 바탕, 접두사: 'CGP', 자료: 받음 }, '60', null)).toEqual(['game-play 1']);
  });
});
