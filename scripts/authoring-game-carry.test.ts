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
    expect(게임파일가져오기({ 바탕, 접두사: 'CGP', 자료: 다음 }, false, undefined, null)).toEqual(['game-play 1', 'game-calc 2', 'game-props 1']);
    expect(readFileSync(join(다음, 'game-calc', '둘째맵시뮬.json'), 'utf8')).toBe('{"계산":"시뮬"}');
    expect(lstatSync(join(다음, 'game-play', '20261128083245306-둘째맵손.json')).mtimeMs).toBe(옛때.getTime());
    expect(없나(join(다음, 'game-play', '20261128083245306-둘째맵손.jpg'))).toBe(true);
    expect(없나(join(다음, 'game-nav'))).toBe(true);
    // 맵은 빌드를 안 뒤에 받는다 — 같은 빌드면 받고 다른 빌드면 안 받는다
    expect(게임파일가져오기({ 바탕, 접두사: 'CGP', 자료: 새폴더() }, true, '60', null)).toEqual([]);
    expect(게임파일가져오기({ 바탕, 접두사: 'CGP', 자료: 다음 }, true, '59', null)).toEqual(['game-nav 1']);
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
    expect(게임파일가져오기({ 바탕, 접두사: 'CGP', 자료: 다음 }, false, undefined, null)).toEqual([]);
    expect(readFileSync(join(다음, 'game-calc', '가.json'), 'utf8')).toBe('{"이번":1}');
  });

  it('빌드가 바뀐 뒤 남기면 맵 폴더만 이번 것으로 바꾸고, 쌓인 것이 상한을 넘으면 오래된 것부터 버린다', () => {
    const 바탕 = 새폴더();
    const 앞 = 새폴더();
    쓰기(join(앞, 'game-nav', '옛맵-11111111.json'), '{}');
    쓰기(join(앞, 'game-play', '20261127000000000-옛판.json'), 'x'.repeat(60), new Date('2026-11-27T00:00:00Z'));
    게임파일남기기({ 바탕, 접두사: 'CGP', 자료: 앞 }, [], '59');
    const 다음 = 새폴더();
    쓰기(join(다음, 'game-nav', '새맵-22222222.json'), '{}');
    쓰기(join(다음, 'game-play', '20261129000000000-새판.json'), 'y'.repeat(60));
    게임파일남기기({ 바탕, 접두사: 'CGP', 자료: 다음 }, [], '60', 100);
    const 받음 = 새폴더();
    expect(게임파일가져오기({ 바탕, 접두사: 'CGP', 자료: 받음 }, true, '60', null)).toEqual(['game-nav 1']);
    expect(없나(join(받음, 'game-nav', '옛맵-11111111.json'))).toBe(true);
    expect(게임파일가져오기({ 바탕, 접두사: 'CGP', 자료: 받음 }, false, undefined, null)).toEqual(['game-play 1']);
    expect(없나(join(받음, 'game-play', '20261129000000000-새판.json'))).toBe(false);
  });
});
