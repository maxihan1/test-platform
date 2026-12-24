// 맵 점검의 칸 상태 파일. 이어 걸을 조건, 훑기와 이전 점검의 칸을 합치기, 망가진 파일, 서버가 받는 형태를 본다 (도메인/탐색적테스트 §3.18 "맵 점검")
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { 맵모양 } from '../apps/admin/src/explore/record.js';
import { 훑기파일 } from './authoring-game-nav-file.js';
import { type 맵, 걸을칸남음, 맵검사, 맵기록글, 맵목표쓰기, 맵상태열기, 맵읽기, 이어걸을맵 } from './authoring-xt-map.js';

const 곳 = 'stage:Winter';
const 맵로 = (cells: string, 덮어: object = {}): 맵 => ({ origin: [-1, 4], size: [cells.length, 1], cell: 1, cells, ...덮어 });
let 자료 = '';
beforeEach(() => {
  자료 = mkdtempSync(join(tmpdir(), 'xt-map-'));
  mkdirSync(join(자료, 'xt'));
  mkdirSync(join(자료, 'game-nav'));
});
afterEach(() => rmSync(자료, { recursive: true, force: true }));
const 훑기쓰기 = (덮어: object = {}) => writeFileSync(훑기파일(자료, 곳), JSON.stringify({ 곳, 칸크기: 1, 열림: [[0, 4], [1, 4], [2, 4]], 막힘: [[-1, 4], [3, 4]], 끊김: false, 못심음: [], 캐릭터: '/P', 때: '', ...덮어 }));
const 상태쓰기 = (글: string) => writeFileSync(join(자료, 'xt', 'map-state.json'), 글);
const 열기 = () => {
  const r = 맵상태열기(자료, 곳);
  if (typeof r === 'string') throw new Error(r);
  return r;
};

describe('이어걸을맵', () => {
  it.each([
    ['빌드가 같고 걷지 못한 칸이 남았다', '2.1.3', '1342', true],
    ['빌드가 다르다', '2.1.4', '1342', false],
    ['지금 빌드를 모른다', undefined, '1342', false],
    ['다 걸은 맵이다. 닿지 못한 칸은 남은 것이 아니다', '2.1.3', '1142', false],
  ])('%s', (_, 빌드, cells, 이어) => {
    expect(이어걸을맵({ buildNo: '2.1.3', map: 맵로(cells) }, 빌드)).toEqual(이어 ? 맵로(cells) : null);
  });
  it('이전 점검이 없거나 형태가 틀리면 처음부터 걷는다', () => {
    expect([이어걸을맵(null, '1'), 이어걸을맵(undefined, '1'), 이어걸을맵({ buildNo: null, map: 맵로('3') }, undefined), 이어걸을맵({ buildNo: '1', map: { cells: '3' } }, '1')]).toEqual([null, null, null, null]);
  });
});

describe('맵상태열기', () => {
  it('훑기 파일의 칸에 이전 점검의 걸은 칸과 닿지 못한 칸을 합치고, 남긴 형태를 서버가 받는다', () => {
    훑기쓰기();
    맵목표쓰기(자료, 곳, { origin: [0, 3], size: [3, 2], cell: 1, cells: '000143' }, null);
    expect(걸을칸남음(자료)).toBe(true);
    const { 상태, 남기기 } = 열기();
    expect([...상태.칸]).toEqual([2, 1, 4, 3, 2]);
    // 이전 점검이 닿지 못한 칸은 아무도 다시 가 보지 않았다. 이번에 이상한 자리로 알린다
    expect(상태.이상들).toEqual([expect.objectContaining({ 종류: '닿지 못하는 칸', 자리: [1.5, 4.5], 칸: 2 })]);
    상태.칸[3] = 1;
    상태.민곳.push(4, 5);
    상태.위험.push(1);
    남기기();
    expect(맵읽기(자료)).toEqual({ map: 맵로('21412'), 민곳: 2, 이상: [] });
    expect(맵모양.parse(맵읽기(자료)!.map)).toEqual(맵로('21412'));
    expect(걸을칸남음(자료)).toBe(false);
    // 다시 부르면 남긴 것에서 잇는다. 이전 점검으로 돌아가지 않는다
    expect(열기().상태).toEqual(상태);
  });
  it('훑기 파일이 없으면 이전 점검의 칸으로 잇고, 둘 다 없으면 훑는 명령을 알려 준다', () => {
    맵목표쓰기(자료, 곳, 맵로('213042'), null);
    expect([...열기().상태.칸]).toEqual([2, 1, 3, 0, 4, 2]);
    rmSync(join(자료, 'xt', 'map-goal.json'));
    맵목표쓰기(자료, 곳, null, null);
    expect(맵상태열기(자료, 곳)).toContain(`authoring-game-nav.ts ${자료} "${곳}"`);
  });
  it('끊긴 훑기로는 걷지 않는다. 맵 목표가 아니거나 맵 키가 다르면 거절한다', () => {
    expect(맵상태열기(자료, 곳)).toContain('맵 점검 목표의 탐색 세션에서만');
    맵목표쓰기(자료, 곳, null, null);
    훑기쓰기({ 끊김: true });
    expect(맵상태열기(자료, 곳)).toContain('맵 훑기가 끊겼다');
    expect(맵상태열기(자료, 'stage:Spring')).toBe(`이 목표의 맵 키는 ${곳} 다`);
  });
  it('90,000칸을 넘는 맵은 서버가 받지 않아 걷지 않는다', () => {
    맵목표쓰기(자료, 곳, null, null);
    훑기쓰기({ 막힘: [[-1, 4], [400, 300]] });
    expect(맵상태열기(자료, 곳)).toContain('90000칸까지');
  });
});

describe('걸을칸남음', () => {
  it('맵 목표가 아니면 거짓, 걷기를 아직 부르지 않았으면 참이다', () => {
    expect(걸을칸남음(자료)).toBe(false);
    맵목표쓰기(자료, 곳, null, null);
    expect(걸을칸남음(자료)).toBe(true);
  });
});

describe('망가진 상태 파일', () => {
  it.each([
    ['JSON 이 아니다', '{"map":'], ['없는 글자', JSON.stringify({ map: 맵로('15') })], ['칸 수가 다르다', JSON.stringify({ map: 맵로('11', { size: [3, 1] }) })],
    ['칸 크기가 다르다', JSON.stringify({ map: 맵로('11', { cell: 2 }) })], ['자리가 수가 아니다', `{"map":{"origin":[1e999,0],"size":[1,1],"cell":1,"cells":"1"}}`],
    ['상한을 넘었다', JSON.stringify({ map: 맵로('1'.repeat(90_001)) })], ['목록이다', '[1]'],
  ])('%s. 읽지 않는다', (_, 글) => {
    상태쓰기(글);
    expect(맵읽기(자료)).toBeNull();
  });
  it('모르는 필드는 떼고 읽는다. 서버는 모르는 필드가 있으면 기록 전체를 거절한다', () => {
    expect(맵검사({ ...맵로('13'), 더: 1 })).toEqual(맵로('13'));
  });
});

describe('맵기록글', () => {
  it('걸은 칸과 남은 칸을 상태에서 계산한다', () => {
    const map = 맵로(`2${'1'.repeat(1_850)}${'3'.repeat(49)}44`);
    expect(맵기록글({ map, 민곳: 12, 이상: [] }, 맵로(`2${'1'.repeat(950)}${'3'.repeat(951)}`), '이유')).toEqual({
      시도: { text: '맵을 걸었다. 갈 수 있는 칸 1,901칸 가운데 1,850칸을 걸었다. 이번 탐색에서 걸은 것은 900칸이고 나머지는 이전 점검에서 걸었다. 세 번 걸어도 닿지 못한 칸은 2칸이다. 맵 가장자리 12곳에서 바깥으로 이동 키를 눌러 봤다', count: 1 },
      못해본것: [{ text: '걷지 못한 칸 49칸', why: '이유' }],
    });
  });
  it('다 걸었거나 아직 걷는 중이면 못 해 본 것이 없다', () => {
    expect(맵기록글({ map: 맵로('114'), 민곳: 0, 이상: [] }, null, '이유')).toEqual({ 시도: { text: expect.stringContaining('3칸 가운데 2칸을 걸었다. 세 번'), count: 1 }, 못해본것: [] });
    expect(맵기록글({ map: 맵로('13'), 민곳: 0, 이상: [] }, null, null).못해본것).toEqual([]);
  });
  it('다 확인하지 못하고 종료했으면 의심으로 적히지 않은 이상한 자리를 못 해 본 것에 남긴다', () => {
    const 이상 = [{ 종류: '끼임', 자리: [3.04, 2.5] as [number, number] }, { 종류: '떨어짐', 자리: [9, 9] as [number, number] }];
    const 글 = (cells: string, 덜봄: boolean) => 맵기록글({ map: 맵로(cells), 민곳: 0, 이상 }, null, '이유', 덜봄, [[9.5, 9.5]]).못해본것.map((x) => x.text);
    expect(글('113', false)).toEqual(['걷지 못한 칸 1칸', '맵을 걷다 찾은 이상한 자리 1곳: 끼임 [3, 2.5]']);
    expect(글('111', true)).toEqual(['맵을 걷다 찾은 이상한 자리 1곳: 끼임 [3, 2.5]']);
    // 다 걷고 AI 가 스스로 종료했으면 다시 가 본 것이다
    expect(글('111', false)).toEqual([]);
  });
  it('상태 파일의 이상한 자리에서 정해 둔 종류와 좌표만 꺼낸다', () => {
    상태쓰기(JSON.stringify({ map: 맵로('13'), 이상들: [{ 종류: '끼임', 자리: [1, 2], 글: '비밀' }, { 종류: '지어낸 말', 자리: [1, 2] }, { 종류: '떨어짐', 자리: ['a', 2] }, null] }));
    expect(맵읽기(자료)!.이상).toEqual([{ 종류: '끼임', 자리: [1, 2] }]);
  });
});
