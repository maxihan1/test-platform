// 탐색 목표 재료를 상한 안으로 줄이는 순서와, AI 가 낸 후보 · 검토를 다듬는 규칙 (도메인/탐색적테스트 §3.18 "목표")

import { describe, expect, it } from 'vitest';

import { 결과다듬기 } from '../perf/ai.js';
import { 재료상한, 재료짓기, type 재료원본 } from './material.js';

const 맵들 = [
  { key: 'stage:Winter', name: '소심한 눈사람', lastChecked: '2026-12-20', unwalked: 3 },
  { key: 'stage:Village', name: '고양이 마을', lastChecked: null, unwalked: null },
  { key: 'stage:Beach', name: '들쑥날쑥 해변', lastChecked: '2026-12-21', unwalked: 0 },
];
const 원본 = (케이스수: number, 기대길이: number): 재료원본 => ({
  learned: ['[규칙] 고기: 웨이브마다 5 늘어난다 (확인)', '[조작] 폭탄: Q 로 던진다 (확인)'],
  data: ['슬라임', '미믹'],
  cases: Array.from({ length: 케이스수 }, (_, i) => ({ tcId: `CAT-FN-${String(i)}`, name: `케이스 ${String(i)}`, expected: ['가'.repeat(기대길이), '나'] })),
  explorations: [{ id: 9, goals: [{ title: '최근', notTried: [], findings: [] }] }, { id: 8, goals: [{ title: '오래된', notTried: [], findings: [] }] }],
  maps: 맵들,
});
const 글자 = (v: unknown) => JSON.stringify(v).length;

describe('재료짓기', () => {
  it('상한 안이면 아무것도 빼지 않고, 덤은 같이 실린다', () => {
    const r = 재료짓기(원본(2, 3), { goalId: 7, text: '폭탄' });
    expect(r).toMatchObject({ goalId: 7, text: '폭탄', truncated: [], data: ['슬라임', '미믹'], maps: 맵들 });
    expect(r.cases).toEqual(['CAT-FN-0 | 케이스 0 | 가가가 / 나', 'CAT-FN-1 | 케이스 1 | 가가가 / 나']);
  });

  it('120,000자를 넘으면 기대 결과부터 뒤에서 빼고, 모자라지 않으면 다른 것은 그대로 둔다', () => {
    const r = 재료짓기(원본(300, 500));
    expect(글자(r)).toBeLessThanOrEqual(재료상한);
    expect(글자(r)).toBeGreaterThan(재료상한 - 1_000);
    expect(r.truncated).toEqual(['expected']);
    expect(r.cases).toHaveLength(300);
    expect(r.cases[0]).toContain('가가');
    expect(r.cases[299]).toBe('CAT-FN-299 | 케이스 299');
    expect(r.explorations).toHaveLength(2);
    expect(r.learned).toHaveLength(2);
  });

  it('기대 결과를 다 빼도 넘으면 오래된 탐색부터 빼고 맵 목록은 남긴다', () => {
    const 큰 = 원본(3, 10);
    큰.explorations[1]!.goals[0]!.notTried = [{ text: '다'.repeat(2_000), why: '' }];
    const r = 재료짓기(큰, {}, 1_200);
    expect(글자(r)).toBeLessThanOrEqual(1_200);
    expect(r.truncated).toEqual(['expected', 'explorations']);
    expect(r.explorations.map((x) => x.id)).toEqual([9]);
    expect(r.data).toHaveLength(2);
    expect(재료짓기(큰, {}, 500).maps).toEqual(맵들);
  });
});

const 목표 = (title: string, 덮어 = {}) => ({ angle: 'TIMING', title, how: '해 봅니다', watch: '고기 수', why: '케이스가 없습니다', ...덮어 });
type 다듬은 = { output: { goals: { angle: string; mapKey: string | null; title: string; why: string }[] } } | { error: string };
const 다듬기 = (goals: unknown[], input: unknown = { maps: 맵들 }) => 결과다듬기('EXPLORE_GOALS', input, { goals }) as 다듬은;
const 줄들 = (r: 다듬은) => ('error' in r ? [r.error] : r.output.goals.map((g) => g.mapKey ?? g.title));

describe('탐색 목표 결과', () => {
  it('모르는 맵 · 두 번 낸 맵 · 같은 제목을 빼고, 적지 않은 맵을 뒤에 붙인다. 순서는 AI 가 낸 대로다', () => {
    const r = 다듬기([목표('가'), { map: 'stage:Village', why: '' }, { map: 'stage:없는맵', why: '모름' }, 목표('가'), 목표('나'), { map: 'stage:Village', why: '또' }]);
    expect(줄들(r)).toEqual(['가', 'stage:Village', '나', 'stage:Winter', 'stage:Beach']);
    expect(r).toMatchObject({
      output: {
        goals: [
          { angle: 'TIMING', mapKey: null },
          { angle: 'MAP', title: '고양이 마을 맵 점검', why: '맵 점검 기록이 없습니다' },
          {},
          { why: '2026-12-20 점검에서 3칸을 걷지 못했습니다' },
          { why: '2026-12-21 점검에서 갈 수 있는 칸을 모두 걸었습니다' },
        ],
      },
    });
  });

  it('플레이 목표가 12개를 넘으면 뒤에서 뺀다. 맵은 세지 않는다', () => {
    const r = 다듬기([...Array.from({ length: 14 }, (_, i) => 목표(`목표 ${String(i)}`)), { map: 'stage:Winter', why: '먼저' }]);
    expect(줄들(r)).toEqual([...Array.from({ length: 12 }, (_, i) => `목표 ${String(i)}`), 'stage:Winter', 'stage:Village', 'stage:Beach']);
  });

  it('플레이 목표가 하나도 없거나, 각도가 틀렸거나, 재료를 만들기 전의 일이면 실패다', () => {
    expect(줄들(다듬기([{ map: 'stage:Winter', why: '' }]))[0]).toContain('하나도 없습니다');
    expect(줄들(다듬기([목표('가', { angle: 'MINE' })]))[0]).toContain('결과 모양');
    expect(줄들(다듬기([목표('가', { how: ' ' })]))[0]).toContain('결과 모양');
    expect(줄들(다듬기([목표('가')], {}))[0]).toContain('재료를 만들기 전');
  });

  it('정한 길이를 넘은 글은 글자 단위로 자른다', () => {
    const r = 다듬기([목표('😺'.repeat(100), { why: '이'.repeat(300) })]);
    if ('error' in r) throw new Error(r.error);
    expect([...r.output.goals[0]!.title]).toHaveLength(80);
    expect(r.output.goals[0]!.why).toHaveLength(200);
  });

  it('검토는 맵 목록에 없는 맵이면 실패이고, 되묻는 글이 없는데 탐색 방법이 비면 실패다', () => {
    const 검토 = { title: '폭탄 던지기', how: '던집니다', watch: '쿨타임', overlap: '', question: null, map: null };
    const 보기 = (덮어: object) => 결과다듬기('EXPLORE_REVIEW', { maps: 맵들 }, { ...검토, ...덮어 });
    expect(보기({ question: '' })).toEqual({ output: 검토 });
    expect(보기({ map: 'stage:Winter' })).toMatchObject({ output: { map: 'stage:Winter' } });
    expect(보기({ map: 'stage:없음' })).toMatchObject({ error: expect.stringContaining('맵 목록에 없는 맵') });
    expect(보기({ how: '' })).toMatchObject({ error: expect.stringContaining('결과 모양') });
    expect(보기({ how: '', watch: '', question: '어느 맵입니까' })).toMatchObject({ output: { question: '어느 맵입니까' } });
  });
});
