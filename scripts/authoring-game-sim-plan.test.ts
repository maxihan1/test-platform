// 시뮬 입력의 규칙커버 · 작전표 검산 — 빠진 RULE 줄 · 작전표와 시뮬의 허용 차이 · 학습검사 줄글
import { describe, expect, it } from 'vitest';

import { 규칙빠짐, 작전표어긋남, 학습검사하기 } from './authoring-game-sim-plan.js';

const 줄 = (kind: string, key: string, belief = 'GUESS', data: Record<string, unknown> = {}) => ({ kind, key, learned: { text: 'ㄱ', belief, data } as never });
const m = { 지킬것: { 체력: 20, 자리: [0, 0] as [number, number] }, 웨이브: [{ 이름: '1웨이브' }, { 이름: '2웨이브' }] as never, 설치물종류: {}, 적종류: {} };
const 시뮬 = [{ 이름: '1웨이브', 처치: 10, 새어나감: 0, 끝지킬것: 18, 끝재화: 100, 끝초: 30 }, { 이름: '2웨이브', 처치: 12, 새어나감: 0, 끝지킬것: 10, 끝재화: 200, 끝초: 70 }];
const 행 = (웨이브: string, 지킬것: number, 처치: number, 재화: number, 근거 = '손이 가운데서 잡는다') => ({ 웨이브, 지킬것, 처치, 재화, 근거 });

describe('규칙빠짐', () => {
  const 들 = [줄('RULE', 'rule:간격'), 줄('RULE', 'rule:뒤집힘', 'OVERTURNED'), 줄('RULE', 'rule:다른곳', 'GUESS', { 곳: 'stage:둘' }), 줄('RULE', 'rule:이곳', 'GUESS', { 곳: 'stage:하나' }), 줄('RULE', 'rule:안배움'), { kind: 'RULE', key: 'rule:없음', learned: null }, 줄('STAGE', 'stage:하나')];

  it('뒤집힌 줄 · 다른 곳 줄 · 배움 없는 줄 · RULE 이 아닌 줄은 대상이 아니고, 규칙커버에 없거나 빈 글이면 빠진 것이다', () => {
    expect(규칙빠짐({ 곳: 'stage:하나' }, 들)).toEqual(['rule:간격', 'rule:이곳', 'rule:안배움']);
    expect(규칙빠짐({ 곳: 'stage:하나', 규칙커버: { 'rule:간격': '탑 간격에 넣음', 'rule:이곳': '  ', 'rule:안배움': '작전과 무관' } }, 들)).toEqual(['rule:이곳']);
    expect(규칙빠짐({ 곳: 'stage:둘', 규칙커버: {} }, 들)).toEqual(['rule:간격', 'rule:다른곳', 'rule:안배움']);
  });
});

describe('작전표어긋남', () => {
  it('작전표가 없거나 배열이 아니면 null 이다', () => {
    expect(작전표어긋남({}, m, 시뮬, undefined)).toBeNull();
    expect(작전표어긋남({ 작전표: {} }, m, 시뮬, undefined)).toBeNull();
  });

  it('허용 차이 안이면 맞고 밖이면 웨이브 · 항목 · 두 값을 남긴다', () => {
    expect(작전표어긋남({ 작전표: [행('1웨이브', 17, 12, 105), 행('2웨이브', 8, 10, 230)] }, m, 시뮬, undefined)).toEqual([]);
    expect(작전표어긋남({ 작전표: [행('1웨이브', 40, 10, 100), 행('2웨이브', 10, 20, 100)] }, m, 시뮬, undefined)).toEqual(['1웨이브 지킬것 작전표 40 · 시뮬 18', '2웨이브 처치 작전표 20 · 시뮬 12', '2웨이브 재화 작전표 100 · 시뮬 200']);
  });

  it('웨이브 작전표 · 근거가 없거나 숫자가 아니면 · 시뮬이 앞에서 졌으면 그렇게 알린다', () => {
    expect(작전표어긋남({ 작전표: [행('1웨이브', 18, 10, 100, ' ')] }, m, 시뮬, undefined)).toEqual(['1웨이브 근거 없음', '2웨이브 작전표 없음']);
    expect(작전표어긋남({ 작전표: [{ ...행('1웨이브', 18, 10, 100), 처치: '많이' }, 행('2웨이브', 10, 12, 200)] }, m, 시뮬, undefined)).toEqual(['1웨이브 처치 작전표 값이 숫자가 아니다']);
    expect(작전표어긋남({ 작전표: [행('1웨이브', 18, 10, 100), 행('2웨이브', 10, 12, 200)] }, m, 시뮬.slice(0, 1), '1웨이브')).toEqual(['2웨이브 시뮬은 1웨이브 에서 짐 · 작전표는 끝까지 예측']);
  });
});

describe('학습검사하기', () => {
  it('결과 형태와 줄글 — 자동 채움 · 다름 · 작전표 vs 시뮬 · 규칙 빠짐', () => {
    const 입력 = { 곳: 'stage:하나', 작전표: [행('1웨이브', 18, 10, 100), 행('2웨이브', 30, 12, 200)] };
    const r = 학습검사하기(입력, m as never, [줄('RULE', 'rule:간격')], { 채움: ['a', 'b'], 다름: ['a AI 1 → 데이터 2'] }, 시뮬, undefined);
    expect(r.검사).toEqual({ 연결안함: [], 연결다름: ['a AI 1 → 데이터 2'], 규칙빠짐: ['rule:간격'], 작전표어긋남: ['2웨이브 지킬것 작전표 30 · 시뮬 10'] });
    expect(r.줄글).toEqual(['값 자동 채움 2칸', 'AI 가 적은 숫자와 데이터가 다른 칸 1(a AI 1 → 데이터 2)', '  작전표 vs 시뮬 1웨이브 · 지킬것 18 vs 18 · 처치 10 vs 10 · 재화 100 vs 100', '  작전표 vs 시뮬 2웨이브 · 지킬것 30 vs 10 · 처치 12 vs 12 · 재화 200 vs 200', expect.stringContaining('규칙 빠짐 1건(rule:간격)'), expect.stringContaining('작전표가 시뮬과 어긋난다 1건')]);
  });

  it('지도를 못 본 입력(줄들 없음)은 규칙빠짐 · 연결안함이 빈 배열이고 규칙 줄을 안 낸다', () => {
    const r = 학습검사하기({ 곳: 'stage:하나' }, m as never, undefined, { 채움: [], 다름: [] }, 시뮬, undefined);
    expect(r).toEqual({ 검사: { 연결안함: [], 연결다름: [], 규칙빠짐: [], 작전표어긋남: null }, 줄글: [] });
  });
});
