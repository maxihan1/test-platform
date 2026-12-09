// fun QA 선택지(맵 · 인원) 뽑기 · 요청 선택 검사 · 다시 실행의 물려받기 단위 테스트

import { describe, expect, it } from 'vitest';

import { 선택맞나, 펀QA선택지만들기, type 지도행 } from './funQaOptions.js';
import { 물려받을값 } from './params.js';

const 맵줄 = (key: string, text: string, 덮을: Record<string, unknown> = {}, kind = 'STAGE'): 지도행 => ({
  kind,
  key,
  learned: { text, belief: 'CONFIRMED', data: { 맵: { 적: { 값: { a: 1 } }, 지킬것: { 값: { b: 1 } } } }, ...덮을 },
});

const 눈사람 = 맵줄('stage:Winter', '맵 선택 창 1번째 맵 "소심한 눈사람"(소형 · 쉬움). 맵 선택 창에서 Enter 로 들어가면 ...');
const 사막 = 맵줄('stage:Desert', '맵 선택 창 2번째 맵 "뜨거운 사막"(중형 · 보통). 들어가면 ...');
const 메뉴: 지도행 = { kind: 'STAGE', key: 'stage:메인메뉴', learned: { text: '메인 메뉴 화면. 인원수 선택 창(1P~4P)', belief: 'CONFIRMED', data: { 맵: { 적: { 없음: '메뉴 화면이라 적이 안 나온다' }, 지킬것: { 없음: '메뉴 화면이라 지킬 것이 없다' } } } } };

describe('펀QA선택지만들기', () => {
  it('시뮬 입력이 있는 STAGE 만 맵이다 — 이름 · 난이도를 글에서 뽑고 번호순으로 센다', () => {
    const 답 = 펀QA선택지만들기([사막, 메뉴, 눈사람]);
    expect(답.maps).toEqual([
      { key: 'stage:Winter', name: '소심한 눈사람', level: '쉬움' },
      { key: 'stage:Desert', name: '뜨거운 사막', level: '보통' },
    ]);
  });

  it('뒤집힌 줄 · 배운 것이 없는 줄 · 적이나 지킬것이 객체가 아닌 줄은 뺀다', () => {
    const 행들: 지도행[] = [
      맵줄('stage:A', '1번째 "가"', { belief: 'OVERTURNED' }),
      { kind: 'STAGE', key: 'stage:B', learned: null },
      맵줄('stage:C', '2번째 "다"', { data: { 맵: { 적: { 없음: '메뉴' }, 지킬것: { 값: {} } } } }),
      맵줄('stage:D', '3번째 "라"', { data: { 맵: { 적: { 값: {} } } } }),
    ];
    expect(펀QA선택지만들기(행들).maps).toEqual([]);
  });

  it('맵 값이 점 목록이어도 맵이다', () => {
    expect(펀QA선택지만들기([맵줄('stage:P', '1번째 "점"', { data: { 맵: { 적: { 값: [{ x: 1, y: 2 }] }, 지킬것: { 값: [3, 4] } } } })]).maps.map((m) => m.key)).toEqual(['stage:P']);
  });

  it('큰따옴표 이름이 없으면 key 에서 stage: 를 뗀 것이 이름이고 난이도는 null 이다. 번호가 하나라도 없으면 key 순이다', () => {
    const 답 = 펀QA선택지만들기([맵줄('stage:Zeta', '2번째 맵'), 맵줄('stage:Alpha', '이름 없는 맵 "이름"(어려움)'), 맵줄('stage:Beta', '맵 설명')]);
    expect(답.maps).toEqual([
      { key: 'stage:Alpha', name: '이름', level: '어려움' },
      { key: 'stage:Beta', name: 'Beta', level: null },
      { key: 'stage:Zeta', name: 'Zeta', level: null },
    ]);
  });

  it('인원은 data.인원 의 합집합 → 글의 nP~mP 범위 → [1] 순서로 정한다', () => {
    expect(펀QA선택지만들기([맵줄('stage:A', '1번째 "가"', { data: { 맵: { 적: { 값: {} }, 지킬것: { 값: {} } }, 인원: [2, 1] } }), 맵줄('stage:B', '2번째 "나"', { data: { 맵: { 적: { 값: {} }, 지킬것: { 값: {} } }, 인원: [3] } })]).players).toEqual([1, 2, 3]);
    expect(펀QA선택지만들기([눈사람, 메뉴]).players).toEqual([1, 2, 3, 4]);
    expect(펀QA선택지만들기([눈사람]).players).toEqual([1]);
    const 멀티 = 맵줄('multi:room', '인원수 선택 창(2P ~ 3P)', { data: {} }, 'MULTI');
    expect(펀QA선택지만들기([멀티]).players).toEqual([2, 3]);
  });
});

describe('선택맞나', () => {
  const 선택지 = { maps: [{ key: 'a', name: 'a', level: null }, { key: 'b', name: 'b', level: null }], players: [1, 2] };
  it('둘 다 있고 비어 있지 않고 겹치지 않고 선택지 안이어야 맞다', () => {
    expect(선택맞나({ maps: ['a', 'b'], players: [1] }, 선택지)).toBe(true);
    expect(선택맞나({ players: [1] }, 선택지)).toBe(false);
    expect(선택맞나({ maps: [], players: [1] }, 선택지)).toBe(false);
    expect(선택맞나({ maps: ['a', 'a'], players: [1] }, 선택지)).toBe(false);
    expect(선택맞나({ maps: ['c'], players: [1] }, 선택지)).toBe(false);
    expect(선택맞나({ maps: ['a'], players: [3] }, 선택지)).toBe(false);
    expect(선택맞나({ maps: ['a'], players: '1' }, 선택지)).toBe(false);
  });
});

describe('물려받을값 — fun QA', () => {
  it('원본의 funQa · maps · players 를 같이 물려받는다', () => {
    const p = { funQa: true, maps: ['a'], players: [1, 2] };
    expect(물려받을값({ kind: 'AUTHOR', params: p }, {})).toEqual(p);
  });
});

describe('물려받을값 — 준비 경로 요청', () => {
  it('이어 작성의 prepRetry 를 다시 실행 · 이어서 작성이 물려받는다', () => {
    expect(물려받을값({ kind: 'AUTHOR', params: { prepRetry: true } }, {})).toEqual({ prepRetry: true });
    expect(물려받을값({ kind: 'AUTHOR', params: { prepRetry: 'true' } }, {})).toEqual({});
  });
});
