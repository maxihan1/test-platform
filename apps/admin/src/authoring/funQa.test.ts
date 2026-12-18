// fun QA 리포트 모양 검사 — 맞는 리포트는 받고 틀린 칸은 고칠 수 있는 까닭으로 거절한다
import { describe, expect, it } from 'vitest';

import { 리포트검사, 시뮬근거읽기, 펀QA인가 } from './funQa.js';

const 항목 = (덮을: Record<string, unknown> = {}) => ({
  id: 'CGP-FQ-001', stage: 's1', name: '보스 웨이브 버틴 시간', value: '37초', plays: 2, ai: '보스에서 37초 만에 졌어요',
  where: '세계수 체력', unit: '초', span: '6웨이브 시작 → 세계수 0', agg: '판마다 그대로', ...덮을,
});
const 리포트 = (덮을: Record<string, unknown> = {}) => ({
  summary: '두 맵 모두 못 깼어요', stages: [{ key: 's1', name: '첫 맵', plays: 12, cleared: 0 }, { key: 's3', name: '셋째 맵', plays: 0, cleared: 0, note: '들어가 보기만 1번' }],
  items: [항목({ bars: [{ label: '6웨이브', value: 5, text: '5판', hot: true }], log: { head: ['판 시간', '무슨 일'], rows: [['7:47', '세계수 0']] } })], ...덮을,
});
const 까닭 = (v: unknown, 접두사?: string) => {
  const r = 리포트검사(v, 접두사);
  return '까닭' in r ? r.까닭 : null;
};

describe('리포트검사', () => {
  it('맞는 리포트를 받는다 — 항목이 없는 리포트도 된다', () => {
    expect(까닭(리포트(), 'CGP')).toBeNull();
    expect(까닭(리포트({ items: [] }))).toBeNull();
  });

  it('모르는 칸 · 빈 요약 · 빈 스테이지는 거절한다', () => {
    expect(까닭(리포트({ extra: 1 }))).toContain('extra');
    expect(까닭(리포트({ summary: '' }))).toContain('summary');
    expect(까닭(리포트({ stages: [] }))).toContain('stages');
  });

  it('깬 판이 해 본 판보다 많거나 스테이지 key 가 겹치면 거절한다', () => {
    expect(까닭(리포트({ stages: [{ key: 's1', name: '첫 맵', plays: 1, cleared: 2 }] }))).toContain('cleared');
    expect(까닭(리포트({ stages: [{ key: 's1', name: 'a', plays: 0, cleared: 0 }, { key: 's1', name: 'b', plays: 0, cleared: 0 }] }))).toContain('겹치지');
  });

  it('시뮬 상세(sim)를 받고, 없는 칸을 가리키거나 모양이 틀리면 거절한다', () => {
    const 칸 = { stage: 'stage:A@1P', waves: 3, reached: 3, hp: [10, 9, 8], teams: [{ team: ['캣피'], result: 'clear', rate: 90, reached: 3, power: 0.5 }], plants: [{ cat: 0, kind: '불 꽃', level: 2, at: [1, 2] }], actions: [{ cat: 0, name: '캣피', role: '둘다', lane: '가', attack: 3, plant: 1, grow: 1, feed: 0, pick: 2 }], loadouts: [{ cat: 0, name: '캣피', ranks: [{ loadout: '불 꽃', clear: true, rate: 90, reached: 3 }] }], shared: null };
    const 리포트 = (sim: unknown) => ({ summary: '요약', stages: [{ key: 'stage:A@1P', name: 'A 1P', plays: 50, cleared: 45 }], items: [], sim });
    const 맵 = { key: 'stage:A', baseHp: 10, base: [0, 0], paths: [{ name: '가', points: [[0, 0], [5, 0]] }] };
    expect('리포트' in 리포트검사(리포트({ maps: [맵], cells: [칸] }))).toBe(true);
    expect(리포트검사(리포트({ maps: [맵], cells: [{ ...칸, stage: 'stage:B@1P' }] }))).toEqual({ 까닭: 'sim.cells 의 stage 는 stages 의 key 이고 겹치지 않는다(stage:B@1P)' });
    expect(리포트검사(리포트({ maps: [맵], cells: [{ ...칸, teams: [{ ...칸.teams[0], result: 'win' }] }] }))).toEqual({ 까닭: 'sim.cells stage:A@1P — teams 줄은 team · result(clear|fail|skip) · rate · reached · power(수 | null) 다' });
    expect(리포트검사(리포트({ maps: [{ ...맵, baseHp: 0 }], cells: [] }))).toEqual({ 까닭: 'sim.maps 줄은 key · baseHp(0 보다 큰 수) · base([x, z] | null) · paths 다' });
  });

  it('시뮬 칸의 실제 플레이 결과(actual)는 없어도 되고, 있으면 결과 · 넘긴 웨이브 · 거점 HP · 초 · 이유 · 영상 위치 모양만 받는다', () => {
    const 칸 = { stage: 'stage:A@1P', waves: 3, reached: 3, hp: [10, 9, 8], teams: [], plants: [], actions: [], loadouts: [], shared: null };
    const 리포트 = (actual: unknown) => ({ summary: '요약', stages: [{ key: 'stage:A@1P', name: 'A 1P', plays: 50, cleared: 45 }], items: [], sim: { maps: [], cells: [{ ...칸, actual }] } });
    expect('리포트' in 리포트검사(리포트({ result: 'fail', reached: 1, hp: [9, 0], sec: 120.5, why: '2웨이브에서 거점이 무너졌다' }))).toBe(true);
    expect('리포트' in 리포트검사(리포트({ result: 'none', reached: 0, hp: [], sec: 0, why: 'PC 를 쥐지 못했다' }))).toBe(true);
    expect('리포트' in 리포트검사(리포트({ result: 'clear', reached: 3, hp: [10, 9, 8], sec: 90, why: null, video: { session: 'hold-1', from: 10, to: 130 } }))).toBe(true);
    const 틀림 = { 까닭: 'sim.cells stage:A@1P — actual 은 { result(clear|fail|none), reached, hp, sec(0 이상), why(~300자 | null), video?({ session, from(0 이상), to(from 이상) }) } 이다' };
    expect(리포트검사(리포트({ result: 'win', reached: 1, hp: [], sec: 0, why: null }))).toEqual(틀림);
    expect(리포트검사(리포트({ result: 'clear', reached: 3, hp: [], sec: -1, why: null }))).toEqual(틀림);
    expect(리포트검사(리포트({ result: 'clear', reached: 3, hp: [], sec: 1, why: null, extra: 1 }))).toEqual(틀림);
    for (const video of [{ session: 'hold-1', from: 10 }, { session: 'hold-1', from: 10, to: 9 }, { session: '../x', from: 1, to: 2 }]) expect(리포트검사(리포트({ result: 'clear', reached: 3, hp: [], sec: 1, why: null, video }))).toEqual(틀림);
  });

  it('시뮬 칸의 몬테카를로(mc)를 받고, stages 의 plays · cleared 가 runs · wins 와 다르거나 모양이 틀리면 거절한다', () => {
    const 칸 = { stage: 'stage:A@1P', waves: 2, reached: 2, hp: [10, 9], teams: [], plants: [], actions: [], loadouts: [], shared: null };
    const 리포트 = (mc: unknown, plays = 1000, cleared = 870) => ({ summary: '요약', stages: [{ key: 'stage:A@1P', name: 'A 1P', plays, cleared }], items: [], sim: { maps: [], cells: [{ ...칸, mc }] } });
    expect('리포트' in 리포트검사(리포트({ runs: 1000, wins: 870, waveLoss: [0.1, 0.03] }))).toBe(true);
    expect(리포트검사(리포트({ runs: 1000, wins: 870, waveLoss: [0.1, 0.03] }, 50, 45))).toEqual({ 까닭: 'stages stage:A@1P 의 plays · cleared 는 sim 의 mc.runs · mc.wins 와 같다' });
    const 틀림 = { 까닭: 'sim.cells stage:A@1P — mc 는 { runs(1 이상 정수), wins(0 ~ runs), waveLoss(웨이브 수만큼 0~1 · 합은 진 비율 이하) } 이다' };
    expect(리포트검사(리포트({ runs: 0, wins: 0, waveLoss: [0, 0] }, 0, 0))).toEqual(틀림);
    expect(리포트검사(리포트({ runs: 10, wins: 11, waveLoss: [0, 0] }, 10, 10))).toEqual(틀림);
    expect(리포트검사(리포트({ runs: 10, wins: 5, waveLoss: [1.5, 0] }, 10, 5))).toEqual(틀림);
    expect(리포트검사(리포트({ runs: 10, wins: 5, waveLoss: [0.5] }, 10, 5))).toEqual(틀림);
    expect(리포트검사(리포트({ runs: 10, wins: 5, waveLoss: [0.4, 0.4] }, 10, 5))).toEqual(틀림);
  });

  it('시뮬 상세의 배운 것(learn)을 받고, 없는 맵 · 칸을 가리키거나 sync 와 why 가 같이 있으면 거절한다', () => {
    const 맵 = { key: 'stage:A', baseHp: 10, base: null, paths: [] };
    const 배움 = { rules: [{ map: null, text: '1웨이브 92마리가 8.75초에 다 나온다', source: 'MonsterSpawner.SpawnInverval', status: 'measured' }], hand: [{ action: '놓기', tries: 86, ok: 19, sec: 6 }], maps: [{ map: 'stage:A', sync: 0.97, why: null, refSync: null }], reference: [{ stage: 'stage:A@1P', clear: 0.9, plan: 'best_upgrade_focus_lumi' }] };
    const 리포트 = (learn: unknown) => ({ summary: '요약', stages: [{ key: 'stage:A@1P', name: 'A 1P', plays: 50, cleared: 45 }], items: [], sim: { maps: [맵], cells: [], learn } });
    expect('리포트' in 리포트검사(리포트(배움))).toBe(true);
    expect('리포트' in 리포트검사(리포트({ ...배움, maps: [{ map: 'stage:A', sync: null, why: 'Windows PC 게임이 아니라 측정하지 못했다', refSync: 0.9 }], reference: [] }))).toBe(true);
    expect(리포트검사(리포트({ ...배움, maps: [{ map: 'stage:A', sync: 0.97, why: '이유', refSync: null }] }))).toEqual({ 까닭: 'sim.learn — maps stage:A 의 sync · refSync 는 0~1 | null 이고 why(1~300자)는 sync 가 null 일 때만 있다' });
    expect(리포트검사(리포트({ ...배움, maps: [{ map: 'stage:B', sync: 1, why: null, refSync: null }] }))).toEqual({ 까닭: 'sim.learn — maps 의 map 은 sim.maps 의 key 이고 겹치지 않는다(stage:B)' });
    expect(리포트검사(리포트({ ...배움, reference: [{ stage: 'stage:B@1P', clear: 0.5, plan: 'x' }] }))).toEqual({ 까닭: 'sim.learn — reference 줄은 stage(stages 의 key · 겹치지 않음) · clear(0~1) · plan(1~100자) 다(stage:B@1P)' });
    expect(리포트검사(리포트({ ...배움, rules: [{ ...배움.rules[0], status: 'guess' }] }))).toEqual({ 까닭: 'sim.learn — rules 줄은 map(sim.maps 의 key | null) · text · source(1~300자) · status(code|measured|assumed) 다' });
    expect(리포트검사(리포트({ ...배움, hand: [{ action: '놓기', tries: 1, ok: 2, sec: 6 }] }))).toEqual({ 까닭: 'sim.learn — hand 줄은 action(1~50자) · tries · ok(0 ~ tries 정수) · sec(0 이상) 다' });
  });

  it('시뮬 근거는 요약 첫 문장과 같은 기준이다 — learn 없으면 map · learn 만 있으면 rules · learn 과 mc 가 있으면 skill', () => {
    const 맵 = { key: 'stage:A', baseHp: 10, base: null, paths: [] };
    const 칸 = { stage: 'stage:A@1P', waves: 2, reached: 2, hp: [10, 9], teams: [], plants: [], actions: [], loadouts: [], shared: null };
    const 배움 = { rules: [], hand: [], maps: [], reference: [] };
    const 읽기 = (sim: unknown) => {
      const r = 리포트검사({ summary: '요약', stages: [{ key: 'stage:A@1P', name: 'A 1P', plays: 1000, cleared: 870 }], items: [], ...(sim === undefined ? {} : { sim }) });
      if (!('리포트' in r)) throw new Error(r.까닭);
      return 시뮬근거읽기(r.리포트);
    };
    const mc = { runs: 1000, wins: 870, waveLoss: [0.1, 0.03] };
    expect(읽기(undefined)).toBe('map');
    expect(읽기({ maps: [맵], cells: [{ ...칸, mc }] })).toBe('map');
    expect(읽기({ maps: [맵], cells: [칸], learn: 배움 })).toBe('rules');
    expect(읽기({ maps: [맵], cells: [{ ...칸, mc }], learn: 배움 })).toBe('skill');
    const 상세없이 = (summary: string) => {
      const r = 리포트검사({ summary, stages: [{ key: 'stage:A@1P', name: 'A 1P', plays: 1000, cleared: 870 }], items: [] });
      if (!('리포트' in r)) throw new Error(r.까닭);
      return 시뮬근거읽기(r.리포트);
    };
    expect(상세없이('맵 10곳 × 인원 4개(40칸)를 지도 값과 게임 규칙, 측정한 도우미 실력으로 시뮬레이션했습니다.')).toBe('skill');
    expect(상세없이('맵 10곳 × 인원 4개(40칸)를 지도 값과 게임 규칙으로 시뮬레이션했습니다.')).toBe('rules');
    expect(상세없이('맵 10곳 × 인원 4개(40칸)를 지도 값으로 시뮬레이션했습니다.')).toBe('map');
  });

  it('시뮬 칸의 level · power 를 받는다 — power 는 0 보다 큰 수이거나 null 이다', () => {
    const 칸 = (덧: Record<string, unknown>) => ({ summary: '요약', stages: [{ key: 'stage:A@1P', name: 'A 1P', plays: 50, cleared: 0, ...덧 }], items: [] });
    expect('리포트' in 리포트검사(칸({ level: '쉬움', power: 1.5 }))).toBe(true);
    expect('리포트' in 리포트검사(칸({ power: null }))).toBe(true);
    expect(리포트검사(칸({ power: 0 }))).toEqual({ 까닭: 'stages stage:A@1P 의 power 는 0 보다 큰 수이거나 null 이다' });
    expect(리포트검사(칸({ level: '' }))).toEqual({ 까닭: 'stages stage:A@1P 의 level 은 1~20자다' });
  });

  it('항목 번호는 그 접두사의 FQ 번호이고 겹치지 않는다', () => {
    expect(까닭(리포트({ items: [항목({ id: 'CGP-FN-001' })] }))).toContain('FQ');
    expect(까닭(리포트(), 'ARG')).toContain('FQ');
    expect(까닭(리포트({ items: [항목(), 항목()] }))).toContain('겹치지');
  });

  it('없는 스테이지 · 판 0 · 빈 기록지 칸은 거절한다', () => {
    expect(까닭(리포트({ items: [항목({ stage: 'zz' })] }))).toContain('stage');
    expect(까닭(리포트({ items: [항목({ plays: 0 })] }))).toContain('plays');
    expect(까닭(리포트({ items: [항목({ span: '' })] }))).toContain('span');
  });

  it('JSON 이 바이트 상한을 넘으면 log 를 줄이라고 거절한다', () => {
    const 줄 = Array.from({ length: 200 }, () => ['가'.repeat(300), '나'.repeat(300), '다'.repeat(300)]);
    const 큰 = Array.from({ length: 2 }, (_, i) => 항목({ id: `CGP-FQ-00${i + 1}`, log: { head: ['a', 'b', 'c'], rows: 줄 } }));
    expect(까닭(리포트({ items: 큰 }))).toContain('log 줄을 줄인다');
  });

  it('막대 · 로그 모양이 틀리면 거절한다', () => {
    expect(까닭(리포트({ items: [항목({ bars: [{ label: 'a', value: -1, text: '' }] })] }))).toContain('bars');
    expect(까닭(리포트({ items: [항목({ log: { head: ['a', 'b'], rows: [['한 칸']] } })] }))).toContain('log.rows');
  });
});

describe('펀QA인가', () => {
  it('params.funQa 가 true 일 때만 참이다', () => {
    expect(펀QA인가({ funQa: true })).toBe(true);
    expect(펀QA인가({ funQa: 'true' })).toBe(false);
    expect(펀QA인가(null)).toBe(false);
  });
});
