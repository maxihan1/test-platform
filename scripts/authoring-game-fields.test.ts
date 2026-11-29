// 값 파일 필드 점검 — 숫자 칸마다 지도 줄 · 대봄 · 안옮김 · 빌드 타입 단서 · 값 파일 통째 대봄 · 게임플레이 끝 조건
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { 안펼친타입, 필드빠짐 } from './authoring-game-fields.js';
import { 지도읽기 } from './authoring-game-find.js';
import { type 판기록, 대봄검사, 대봄판수 } from './authoring-learn-check.js';
import { 끝조건남은것, 남은목록글 } from './authoring-learn-left.js';

let 자료 = '';
beforeEach(() => {
  자료 = mkdtempSync(join(tmpdir(), 'game-fields-'));
});
afterEach(() => rmSync(자료, { recursive: true, force: true }));

const 쓰기 = (이름: string, 글: string) => writeFileSync(join(자료, 이름), 글);
const 지도글 = (줄들: [kind: string, key: string, learned: object][]) =>
  ['# 게임 지도', '', ...[...new Set(줄들.map((x) => x[0]))].flatMap((k) => [`## ${k} (${k}) — 1개`, ...줄들.filter((x) => x[0] === k).map(([, key, l]) => `- ${key} · ${key.split(':')[1]} · 배움 ${JSON.stringify(l)}`)])].join('\n');
const 영웅: 판기록 = { 이름: '값파일 Hero.json', 값파일: { 종류: 'Hero', 칸: { 'Stats.Speed': 5, 'Stats.Range': 2.5, 'Stats.Name': '용사', 'Stats.Ui': 0.5 } } };

describe('필드빠짐', () => {
  it('숫자 칸마다 값 줄의 같은 이름 칸 · 안옮김칸 · 대봄 자리를 본다 — 글 칸은 안 본다', () => {
    const 지도 = (data: object) => 지도읽기(지도글([['DATA', 'hero:Hero', { text: 'Hero 수치', belief: 'SEEN', data }]])).줄들;
    expect(필드빠짐(지도({ 'Stats.Speed': 5 }), [영웅])).toEqual(['Hero.Stats.Range', 'Hero.Stats.Ui']);
    expect(필드빠짐(지도({ 'Stats.Speed': 5, 'Stats.Range': 2.5, 안옮김칸: { 'Stats.Ui': '화면 배치 값' } }), [영웅])).toEqual([]);
    expect(필드빠짐(지도({ 안옮김: '연출 상수뿐' }), [영웅])).toEqual([]);
    const 대봄줄 = 지도읽기(지도글([['DATA', 'hero:Hero', { text: 'Hero 수치', belief: 'SEEN', data: { 'Stats.Speed': 5, 대봄: { 값: { 값파일: 'Hero', 칸: 'Stats.Range' }, 기대: [{ 값: 2.5 }] } } }], ['RULE', 'rule:속도', { text: 'ㄱ', belief: 'SEEN', data: { 대봄: { 값: { 값파일: 'Hero', 칸: 'Stats.Ui' }, 기대: [{ 값: 0.5 }] } } }]])).줄들;
    expect(필드빠짐(대봄줄, [영웅])).toEqual([]);
  });

  it('값 없는 대봄 { 값파일, 칸 } 은 덮은 것으로 안 치고, 다른 종류 줄의 통째 안옮김은 이 종류를 빼지 않는다', () => {
    const 맨위 = 지도읽기(지도글([['DATA', 'hero:Hero', { text: 'Hero 수치', belief: 'SEEN', data: { 'Stats.Speed': 5, 'Stats.Ui': 0.5, 대봄: { 값파일: 'Hero', 칸: 'Stats.Range' } } }]])).줄들;
    expect(필드빠짐(맨위, [영웅])).toEqual(['Hero.Stats.Range']);
    const 남의줄 = 지도읽기(지도글([['RULE', 'rule:속도', { text: 'Hero 의 속도', belief: 'SEEN', data: { 안옮김: '연출' } }]])).줄들;
    expect(필드빠짐(남의줄, [영웅])).toEqual(['Hero.Stats.Speed', 'Hero.Stats.Range', 'Hero.Stats.Ui']);
  });

  it('값 줄이 없는 종류는 숫자 칸이 다 빠짐이다', () => {
    expect(필드빠짐([], [영웅])).toEqual(['Hero.Stats.Speed', 'Hero.Stats.Range', 'Hero.Stats.Ui']);
  });
});

describe('안펼친타입', () => {
  it('숫자 필드가 있는 빌드 타입 가운데 그 필드 이름이 어느 값 파일 칸 끝에도 없는 것 — 글 · 참조 필드뿐인 타입은 뺀다', () => {
    쓰기('game-types.txt', ['Stats Speed:float Range:float Name:string', 'WaveInfo Count:int Delay:float', 'NameList Words:string Next:PPtr<$GameObject>', 'Bank Gold:longlong Gems:unsignedint', ''].join('\n'));
    expect(안펼친타입(자료, [영웅])).toEqual(['WaveInfo(Count · Delay)', 'Bank(Gold · Gems)']);
    expect(안펼친타입(join(자료, '없음'), [영웅])).toEqual([]);
  });
});

describe('대봄 { 값파일 } — 줄 data 칸을 값 파일과 통째로', () => {
  it('같은 이름 칸을 다 대 보고 맞으면 본 횟수 둘이다 — 다르거나 겹친 칸이 없거나 값 파일이 없으면 걸린다', () => {
    const 대봄 = { 값파일: 'Hero' };
    expect(대봄검사({ 'Stats.Speed': 5, 'Stats.Range': 2.5, 메모: 'x', 대봄 }, [영웅])).toEqual([]);
    expect(대봄판수({ 'Stats.Speed': 5, 대봄 }, [영웅])).toBe(2);
    expect(대봄검사({ 'Stats.Speed': 6, 대봄 }, [영웅])).toEqual(['값 파일 Hero 의 Stats.Speed 가 5 인데 6 로 적었다']);
    expect(대봄검사({ 속도: 5, 대봄 }, [영웅])[0]).toContain('같은 이름으로 적는다');
    expect(대봄검사({ 'Stats.Speed': 5, 대봄 }, [])[0]).toContain('값 파일 Hero 가 없다');
    expect(대봄판수({ 'Stats.Speed': 6, 대봄 }, [영웅])).toBeNull();
    expect(대봄검사({ 'Stats.Speed': 5, 대봄: { 값파일: 'Hero', 칸: 'Stats.Range' } }, [영웅])[0]).toContain('data.대봄 은');
  });
});

describe('남은목록글', () => {
  it('정리할 줄 · 빠진 필드 · 안 펼친 빌드 타입을 찍는다', () => {
    mkdirSync(join(자료, 'game-props'));
    쓰기('game-props/Hero.json', JSON.stringify({ 종류: 'Hero', 장면: 'Map1', 읽은때: 'x', 출처: '실행 중', 칸: { 'Stats.Speed': 5 }, 목록칸: [] }));
    쓰기('game-types.txt', 'WaveInfo Count:int\n');
    쓰기('game-map.txt', 지도글([['RULE', 'rule:걷기', { text: '걷는다', belief: 'SEEN', data: { 걸음: 1 } }]]));
    const 글 = 남은목록글(자료);
    expect(글).toContain('# 덜 봄 · 추측 정리 1\nrule:걷기');
    expect(글).toContain('# 지도에 없는 값 파일 필드 1');
    expect(글).toContain('Hero.Stats.Speed');
    expect(글).toContain('WaveInfo(Count)');
  });

  it('게임플레이 끝 조건에 빠진 필드가 실린다 — 배우기 단계에는 안 싣는다', () => {
    mkdirSync(join(자료, 'game-props'));
    쓰기('game-props/Hero.json', JSON.stringify({ 종류: 'Hero', 장면: 'Map1', 읽은때: 'x', 출처: '실행 중', 칸: { 'Stats.Speed': 5 }, 목록칸: [] }));
    쓰기('game-map.txt', 지도글([['DATA', 'hero:Hero', { text: 'Hero 수치', belief: 'SEEN', data: { 안옮김칸: { 'Stats.Ui': 'x' } } }]]));
    const 지도 = 지도읽기(지도글([['DATA', 'hero:Hero', { text: 'Hero 수치', belief: 'SEEN', data: { 안옮김칸: { 'Stats.Ui': 'x' } } }]]));
    expect(끝조건남은것(자료, true, 지도, Date.UTC(2026, 10, 29))).toContain('지도에 없는 값 파일 필드 1(Hero.Stats.Speed)');
    expect(끝조건남은것(자료, false, 지도, Date.UTC(2026, 10, 29)).join(' ')).not.toContain('값 파일 필드');
  });
});
