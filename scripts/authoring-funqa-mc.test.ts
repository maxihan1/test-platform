import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { afterAll, afterEach, describe, expect, it } from 'vitest';

import { 리포트검사 } from '../apps/admin/src/authoring/funQa.js';
import type { 시뮬배움 } from '../apps/admin/src/authoring/funQaSim.js';
import { 리포트만들기 } from './authoring-funqa-report.js';
import { type 손표본, 몬테실행, 손파일, 손표본읽기, 측정폴더 } from './authoring-funqa-mc.js';
import { type 작전, type 팀결과, 캐릭터작전만들기, 맵시뮬, 몬테씨, 이웃다시찾기, 이웃작전, 탐색값, 틀만들기, 팀휴리스틱팀, 휴리스틱팀 } from './authoring-funqa-sim.js';
import { type 시간기록, 시간글 } from './authoring-funqa-sim-team.js';
import { 맵, 설계본, 자료만들기, 자료지우기 } from './authoring-funqa.fixture.js';

// 긴 계산이 이어지면 vitest worker 가 60초 안에 답하지 못해 실행 전체가 "Timeout calling onTaskUpdate" 로 Fail 이 된다. 테스트마다 한 번 쉬어 답할 틈을 준다
afterEach(() => new Promise<void>((r) => { setImmediate(r); }));

afterAll(자료지우기);

const 손 = (끝: number, 됨 = true): 손표본['판들'][number]['행동들'][number] => ({ 초: 0, 행동: '놓기', 도착초: 0, 끝초: 끝, 됨 });
const 표본쓰기 = (d: string, 판들: unknown): void => {
  mkdirSync(join(d, 측정폴더), { recursive: true });
  writeFileSync(손파일(d), JSON.stringify({ 판들 }));
};

describe('fun QA 몬테카를로 (결정 48)', () => {
  const d = 자료만들기();
  const 설 = 설계본();
  const 없이 = 맵시뮬(d, 설, 맵, [1]);
  const 최선 = 없이.칸들[0]!.팀들.find((t) => t.작전 !== undefined)!;
  const t = 틀만들기(d, 설, 맵);
  const 팀 = (m: Parameters<typeof 캐릭터작전만들기>[1], 배: number) => 최선.팀.map((c, k) => ({ ...캐릭터작전만들기(t, m, c, 최선.작전![k]!), 걷기속도: 설.캐릭터들[0]!.걷기속도 * 배 }));

  it('손 표본이 없으면 칸에 몬테카를로가 없고(도우미 실력을 재지 못한 측정), 있으면 최선 작전을 정해진 회수만큼 실행해 이긴 수와 웨이브마다 진 수를 낸다', () => {
    expect(없이.칸들[0]!.몬테).toBeNull();
    const 판들 = [{ 맵, 행동들: [손(0.5), 손(0.6), 손(0.7), 손(3, false)] }];
    const 있게 = 맵시뮬(d, 설, 맵, [1], undefined, 판들).칸들[0]!.몬테!;
    expect(있게.회수).toBe(탐색값.몬테);
    expect(있게.이김 + 있게.웨이브짐.reduce((a, x) => a + x, 0)).toBe(탐색값.몬테);
    expect(있게.웨이브짐).toHaveLength(없이.칸들[0]!.웨이브수);
    expect(맵시뮬(d, 설, 맵, [1], undefined, 판들).칸들[0]!.몬테).toEqual(있게);
  });

  it('시뮬 한 번에 쓴 탐색 · 몬테카를로 시간이 0 이상의 수로 나오고, 결과(맵결과)와 그것으로 만든 리포트에는 들어 있지 않다. 시간 값이 없으면 같은 입력의 결과가 그대로다', () => {
    const 판들 = [{ 맵, 행동들: [손(0.5), 손(0.6), 손(0.7)] }];
    const 시간: 시간기록 = { 탐색초: -1, 몬테초: -1 };
    const 시작 = performance.now();
    const 결과 = 맵시뮬(d, 설, 맵, [1], undefined, 판들, 시간);
    const 걸린초 = (performance.now() - 시작) / 1000;
    expect(시간.몬테초).toBeGreaterThan(0);
    expect(시간.탐색초).toBeGreaterThanOrEqual(0);
    // 탐색 시간은 몬테카를로를 뺀 나머지다 — 빼지 않으면 두 시간의 합이 전체 시간을 몬테카를로만큼 넘는다
    expect(시간.탐색초 + 시간.몬테초).toBeLessThanOrEqual(걸린초);
    expect(맵시뮬(d, 설, 맵, [1], undefined, 판들)).toEqual(결과);
    expect(JSON.stringify(결과)).not.toContain('몬테초');
    const r = 리포트만들기([결과], 설, [], 'TST');
    expect(JSON.stringify(r)).not.toMatch(/탐색초|몬테초/);
    expect('리포트' in 리포트검사(r, 'TST')).toBe(true);
    const 몬테없이: 시간기록 = { 탐색초: -1, 몬테초: -1 };
    맵시뮬(d, 설, 맵, [1], undefined, [], 몬테없이);
    expect(몬테없이.몬테초).toBe(0);
    expect(몬테없이.탐색초).toBeGreaterThan(0);
  });

  it('맵 완료 알림 끝에 탐색 · 몬테카를로 분(소수 한 자리)이 붙고, 시간 파일이 없거나 값이 수가 아니면 붙지 않는다', () => {
    expect(시간글({ 탐색초: 90, 몬테초: 1230 })).toBe(' · 탐색 1.5분 · 몬테카를로 20.5분');
    expect(시간글(null)).toBe('');
    expect(시간글({ 탐색초: 3 })).toBe('');
    expect(시간글({ 탐색초: '3', 몬테초: 4 } as unknown as 시간기록)).toBe('');
  });

  it('손이 느린 표본은 빠른 표본보다 덜 이긴다 — 측정한 손 시간이 회차마다 시뮬에 들어간다', () => {
    const 빠름 = 몬테실행(t.m, 맵, [{ 맵, 행동들: [손(0.1), 손(0.1), 손(0.1)] }], 50, 1, 2, 팀);
    const 느림 = 몬테실행(t.m, 맵, [{ 맵, 행동들: [손(60), 손(60), 손(60)] }], 50, 1, 2, 팀);
    expect(빠름.이김).toBeGreaterThan(느림.이김);
  });

  it('손 표본 파일이 없거나 행동이 빈 판은 읽지 않는다', () => {
    const e = 자료만들기();
    expect(손표본읽기(e)).toEqual([]);
    표본쓰기(e, [{ 맵, 행동들: [] }, { 맵, 행동들: [손(1)] }, { 행동들: [손(1)] }]);
    expect(손표본읽기(e)).toEqual([{ 맵, 행동들: [손(1)] }]);
  });

  it('몬테카를로가 있는 칸은 플레이 · 클리어 횟수가 그 회차 수이고, 요약 첫 문장과 주의가 측정한 도우미 실력 · 엔진 싱크 미만으로 시뮬레이션하지 않은 맵 · 멀티 낙관을 말한다. 그 맵의 맵 · 규칙 줄은 상세에서 빠진다 (결정 51)', () => {
    const 판들 = [{ 맵, 행동들: [손(0.5), 손(0.6), 손(0.7)] }];
    const 결과 = 맵시뮬(d, 설, 맵, [1, 2], undefined, 판들);
    const 배움: 시뮬배움 = { rules: [{ map: 'stage:빠진', text: '거점은 2초마다 1 깎인다', source: '측정', status: 'assumed' }], hand: [{ action: '놓기', tries: 3, ok: 2, sec: 1 }, { action: '먹이', tries: 4, ok: 0, sec: 2 }], maps: [{ map: 맵, sync: 1, why: null, refSync: null }, { map: 'stage:빠진', sync: 0.5, why: null, refSync: null }], reference: [{ stage: `${맵}@1P`, clear: 0.5, plan: '사람' }, { stage: `${맵}@9P`, clear: 1, plan: '시뮬에 없는 칸' }] };
    const r = 리포트만들기([결과], 설, [], 'TST', new Map(), 배움);
    expect(r.sim?.learn?.reference).toEqual([{ stage: `${맵}@1P`, clear: 0.5, plan: '사람' }]);
    expect(r.sim?.learn?.maps).toEqual([{ map: 맵, sync: 1, why: null, refSync: null }]);
    expect(r.sim?.learn?.rules).toEqual([]);
    expect('리포트' in 리포트검사(r, 'TST')).toBe(true);
    const 몬 = 결과.칸들[0]!.몬테!;
    expect(r.stages[0]).toMatchObject({ plays: 탐색값.몬테, cleared: 몬.이김 });
    expect(r.sim?.cells[0]?.mc).toEqual({ runs: 탐색값.몬테, wins: 몬.이김, waveLoss: 몬.웨이브짐.map((x) => x / 탐색값.몬테) });
    expect(r.summary).toContain('지도 값과 게임 규칙, 측정한 도우미 실력으로 시뮬레이션했습니다');
    expect(r.caveat).toContain('시뮬레이션 결과이고 실제 플레이로 확인하지 않았습니다. 엔진 싱크가 95% 미만이라 시뮬레이션 · 실제 플레이를 하지 않은 맵: 빠진 50%.');
    expect(r.caveat).toContain('조작 도우미 수정 대상(측정에서 한 번도 되지 않은 행동): 먹이.');
    expect(r.caveat).toContain('2P 이상도 1P 측정에서 잰 도우미 실력을 써서');
    expect(r.caveat).toContain(`몬테카를로 횟수(${탐색값.몬테}번)`);
  });

  it('도우미 실력을 재지 못한 측정은 지금처럼 흔든 클리어율이고, 주의에 측정하지 못한 이유와 그 가정을 싣는다', () => {
    const 배움: 시뮬배움 = { rules: [], hand: [], maps: [{ map: 맵, sync: null, why: 'Windows PC 게임만 실제로 플레이합니다', refSync: null }], reference: [] };
    const r = 리포트만들기([없이], 설, [], 'TST', new Map(), 배움);
    expect(r.stages[0]!.plays).toBe(탐색값.견고수);
    expect(r.sim?.cells[0]?.mc).toBeUndefined();
    expect(r.summary).toContain('지도 값과 게임 규칙으로 시뮬레이션했습니다');
    expect(r.caveat).toContain('규칙 확인 측정을 하지 못한 맵 시험: Windows PC 게임만 실제로 플레이합니다. 도우미 실력을 재지 못해');
    expect(리포트만들기([없이], 설, [], 'TST').summary).toContain('지도 값으로 시뮬레이션했습니다');
  });
});

describe('2P 이상 칸의 최선 팀 (#16831)', () => {
  const d = 자료만들기();
  const 설 = 설계본({ 캐릭터들: [...설계본().캐릭터들, { 이름: '나', 걷기속도: 0.2, 공격: { 사거리: 1, 공격력: 1, 간격: 5 }, 근거: ['stage:캐릭터'] }] });
  const 판들 = [{ 맵, 행동들: [손(0.5), 손(0.6), 손(0.7)] }];
  const 결과 = 맵시뮬(d, 설, 맵, [1, 2], undefined, 판들);

  it('작은 팀이 이긴 조합을 품은 큰 팀도 건너뛰지 않고 계산해, 2P 칸의 값이 약한 팀만으로 정해지지 않는다(#16831 메리 크리스마스 1P 97% · 3P 12%)', () => {
    const [한, 둘] = 결과.칸들;
    expect(한!.최선).toMatchObject({ 팀: ['가'], 이김: true });
    expect(둘!.팀들.filter((t) => t.건너뜀 !== undefined)).toEqual([]);
    expect(둘!.최선!.팀).toContain('가');
    expect(둘!.몬테!.이김).toBeGreaterThanOrEqual(한!.몬테!.이김);
  });

  it('리포트의 최선 팀 · 팀 구성 티어는 순위 1등이 아니라 칸의 최선(몬테카를로로 선택한 팀)이다', () => {
    const [한, 둘] = 결과.칸들;
    const 이등 = 둘!.팀들.find((t) => t.작전 !== undefined && t.팀.join('+') !== 둘!.최선!.팀.join('+'))!;
    const r = 리포트만들기([{ ...결과, 칸들: [한!, { ...둘!, 최선: { ...둘!.최선!, 팀: 이등.팀 } }] }], 설, [], 'TST');
    expect(r.stages[1]!.line).toContain(`최선 ${이등.팀.join('+')} ·`);
    expect(r.items.find((x) => x.stage === `${맵}@2P` && x.name === '팀 구성 티어 (Team Comp Tier)')?.value).toBe(이등.팀.join('+'));
  });

  it('칸의 최선은 순위 상위 몇 팀 가운데 몬테카를로로 가장 많이 이긴 팀이다', () => {
    const 둘 = 결과.칸들[1]!;
    const 후보 = 둘.팀들.filter((t) => t.작전 !== undefined).sort((x, y) => Number(y.이김) - Number(x.이김) || y.견고 - x.견고 || (x.배수 ?? 999) - (y.배수 ?? 999) || y.점 - x.점).slice(0, 탐색값.몬테후보);
    const t = 틀만들기(d, 설, 맵);
    const 이긴수 = 후보.map((c) => 몬테실행(t.m, 맵, 판들, 탐색값.몬테, 몬테씨(맵, 2), 설.캐릭터들[0]!.걷기속도, (m, 배) => c.팀.map((x, k) => { const a = 캐릭터작전만들기(t, m, x, c.작전![k]!); return { ...a, 걷기속도: a.걷기속도 * 배 }; })).이김);
    expect(둘.몬테!.이김).toBe(Math.max(...이긴수));
    expect(둘.최선!.팀).toEqual(후보[이긴수.indexOf(Math.max(...이긴수))]!.팀);
  });
});

describe('1P 휴리스틱 작전 (FQS-F3-01)', () => {
  const d = 자료만들기();
  const 설 = 설계본();
  const 판들 = [{ 맵, 행동들: [손(0.5), 손(0.6), 손(0.7)] }];
  const t = 틀만들기(d, 설, 맵);
  const 결과 = 맵시뮬(d, 설, 맵, [1], undefined, 판들);
  const 칸 = 결과.칸들[0]!;
  const 이긴수 = (c: 팀결과): number => 몬테실행(t.m, 맵, 판들, 탐색값.몬테, 몬테씨(맵, 1), 설.캐릭터들[0]!.걷기속도, (m, 배) => c.팀.map((x, k) => { const a = 캐릭터작전만들기(t, m, x, c.작전![k]!); return { ...a, 걷기속도: a.걷기속도 * 배 }; })).이김;

  it('휴리스틱 팀은 찾은 작전의 다른 값을 두고 정책 · 이름 · 고른 설치물을 담은 조합만 바꾸고, 캐릭터 작전은 그 정책으로 실행한다', () => {
    const 팀 = 칸.팀들.find((x) => x.작전 !== undefined && x.휴리스틱 === undefined) ?? 칸.팀들[0]!;
    const 찾은 = { ...팀, 작전: 팀.작전!.map(({ 정책: _, ...a }) => a) };
    // 둔탑을 쓰는 정책만 이긴다고 치는 평가 — 평가가 고른 안이 들어간다
    const h = 휴리스틱팀(t, 찾은, (x, 회수) => (x.작전![0]!.정책!.some((r) => r.행동.무엇 === '놓기' && r.행동.대상 === '둔탑') ? 회수 : 0) / 회수)!;
    expect(h.휴리스틱).toContain('둔탑');
    expect(h.작전![0]).toMatchObject({ 담당: 찾은.작전![0]!.담당, 자리무게: 찾은.작전![0]!.자리무게, 줍기순서: 찾은.작전![0]!.줍기순서 });
    expect(t.조합들[h.작전![0]!.조합]).toEqual(['둔탑']);
    expect(h.역할[0]!.설치물).toBe('둔탑');
    // 캐릭터당설치물 1 이라 보조를 붙이지 않는다
    expect(h.작전![0]!.정책!.filter((r) => r.행동.무엇 === '놓기').every((r) => r.행동.대상 === '둔탑')).toBe(true);
    expect(캐릭터작전만들기(t, t.m, h.팀[0]!, h.작전![0]!).정책).toEqual(h.작전![0]!.정책);
  });

  it('1P 칸의 최선은 상위 팀의 찾은 작전 · 휴리스틱 작전 가운데 몬테카를로로 가장 많이 이긴 것이고, 팀 목록의 그 팀 작전이 최선과 같다(실제 플레이가 팀 목록에서 읽는다)', () => {
    const 팀 = 칸.팀들.find((x) => x.팀.join('+') === 칸.최선!.팀.join('+') && x.작전 !== undefined)!;
    expect(칸.몬테!.이김).toBe(이긴수(팀));
    const 찾은만 = 칸.팀들.filter((x) => x.작전 !== undefined).map((x) => (x.휴리스틱 === undefined ? x : null)).filter((x): x is 팀결과 => x !== null);
    for (const x of 찾은만) expect(칸.몬테!.이김).toBeGreaterThanOrEqual(이긴수(x));
  });
});

describe('2P 이상 팀 휴리스틱 작전 (FQS-F3-02)', () => {
  const d = 자료만들기();
  const 설 = 설계본();
  const 판들 = [{ 맵, 행동들: [손(0.5), 손(0.6), 손(0.7)] }];
  const t = 틀만들기(d, 설, 맵);
  const 칸 = 맵시뮬(d, 설, 맵, [2], undefined, 판들).칸들[0]!;
  const 찾은 = ((팀: 팀결과) => ({ ...팀, 작전: 팀.작전!.map(({ 정책: _, ...a }) => a) }))(칸.팀들.find((x) => x.작전 !== undefined)!);
  const 놓나 = (a: 작전): boolean => a.정책!.some((r) => r.행동.무엇 === '놓기');

  it('고기 함께가 고르면 둘째 캐릭터는 심지 않고, 찾은 작전의 다른 값을 두고 정책 · 조합 · 이름만 바꾼다. 캐릭터 작전은 그 정책으로 실행한다', () => {
    const h = 팀휴리스틱팀(t, 찾은, (x, 회수) => (!놓나(x.작전![1]!) && x.작전![0]!.정책!.some((r) => r.행동.무엇 === '놓기' && r.행동.대상 === '둔탑') ? 회수 : 0) / 회수)!;
    expect(h.휴리스틱).toContain('고기 함께');
    expect(h.휴리스틱).toContain('둔탑');
    expect(h.작전!.map(놓나)).toEqual([true, false]);
    expect(h.작전!.map((a) => t.조합들[a.조합])).toEqual([['둔탑'], ['둔탑']]);
    expect(h.역할.map((x) => x.설치물)).toEqual(['둔탑', '둔탑']);
    expect(h.작전![1]).toMatchObject({ 담당: 찾은.작전![1]!.담당, 자리무게: 찾은.작전![1]!.자리무게, 줍기순서: 찾은.작전![1]!.줍기순서, 자리끔: 찾은.작전![1]!.자리끔 });
    h.작전!.forEach((a, k) => expect(캐릭터작전만들기(t, t.m, h.팀[k]!, a).정책).toEqual(a.정책));
  });

  it('길 나눔이 고르면 담당이 맡은 길 번호가 되고 역할의 담당도 그 길 이름이다', () => {
    // 길 둘 — 둘째 길 끝이 지킬것에서 떨어져 있어야 길 나눔이 담당 그대로와 다른 판이 된다(같은 판이면 중복으로 빠진다)
    const d2 = 자료만들기();
    const 파일 = join(d2, 'game-calc', 'm.json');
    const 원 = JSON.parse(readFileSync(파일, 'utf8')) as Record<string, unknown>;
    writeFileSync(파일, JSON.stringify({ ...원, 길: { 가: [[0, 0], [20, 0]], 나: [[20, 20], [20, 6]] }, 웨이브: [{ 이름: '1웨이브', 출현: [{ 종류: '슬라임', 수: 2, 간격: 3, 길: '가' }, { 종류: '슬라임', 수: 2, 간격: 3, 길: '나' }] }] }));
    const t2 = 틀만들기(d2, 설, 맵);
    const 팀 = 맵시뮬(d2, 설, 맵, [2], undefined, 판들).칸들[0]!.팀들.find((x) => x.작전 !== undefined)!;
    const 곁 = { ...팀, 작전: 팀.작전!.map(({ 정책: _, ...a }) => ({ ...a, 담당: -1 })) };
    const h = 팀휴리스틱팀(t2, 곁, (x, 회수) => (x.작전![1]!.담당 === 1 ? 회수 : 0) / 회수)!;
    expect(h.휴리스틱).toContain('길 나눔');
    expect(h.작전!.map((a) => a.담당)).toEqual([0, 1]);
    expect(h.역할.map((x) => x.담당)).toEqual(['가', '나']);
  });

  it('2P 칸은 1위 팀에만 팀 휴리스틱을 비교에 넣고, 칸의 최선은 그 가운데 몬테카를로로 가장 많이 이긴 것이다', () => {
    expect(칸.팀들.filter((x) => x.휴리스틱 !== undefined).length).toBeLessThanOrEqual(1);
    const 팀 = 칸.팀들.find((x) => x.팀.join('+') === 칸.최선!.팀.join('+') && x.작전 !== undefined)!;
    expect(칸.몬테!.이김).toBe(몬테실행(t.m, 맵, 판들, 탐색값.몬테, 몬테씨(맵, 2), 설.캐릭터들[0]!.걷기속도, (m, 배) => 팀.팀.map((x, k) => { const a = 캐릭터작전만들기(t, m, x, 팀.작전![k]!); return { ...a, 걷기속도: a.걷기속도 * 배 }; })).이김);
  });
});

describe('고양이 한 마리만 다른 팀 (#16831 57쌍)', () => {
  const 작 = (조합: number): 작전 => ({ 조합, 역할: '둘다', 담당: -1, 순서: [], 고르기: {}, 문턱: {}, 자리끔: [], 줍기순서: '줍기먼저', 자리무게: 1, 공반경: undefined });
  const 팀 = (구성: string[], 이김: boolean, 작전: 작전[]): 팀결과 => ({ 인원: 구성.length, 팀: 구성, 이김, 견고: 이김 ? 90 : 0, 배수: 이김 ? 1 : 2, 점: 이김 ? 1010 : 1, 무작위승률: 0, 무작위최고점: 0, 최선웨이브: 1, 짐: null, 실행수: 10, 역할: [], 작전 });

  it('이긴 작전을 한 마리만 다른 팀의 자리 순서로 옮기고, 둘 이상 다르면 옮기지 않는다', () => {
    const 이긴 = 팀(['가', '나'], true, [작(1), 작(2)]);
    expect(이웃작전(이긴, ['나', '다'])).toEqual([작(2), 작(1)]);
    expect(이웃작전(이긴, ['가', '가'])).toEqual([작(1), 작(2)]);
    expect(이웃작전(이긴, ['다', '다'])).toBeNull();
    expect(이웃작전(이긴, ['가', '나'])).toBeNull();
    expect(이웃작전(이긴, ['가'])).toBeNull();
  });

  it('진 팀은 이웃 이긴 팀의 작전으로 다시 찾고, 순위가 앞서면 그 결과로 변경한다. 이웃이 없는 팀은 다시 찾지 않는다', () => {
    const 결과들 = [팀(['가', '가'], true, [작(1), 작(2)]), 팀(['가', '나'], false, [작(3), 작(4)]), 팀(['나', '나'], false, [작(5), 작(6)])];
    const 불림: [string[], 작전[][]][] = [];
    const 새 = 이웃다시찾기(결과들, (구성, 씨앗들, 앞) => { 불림.push([구성, 씨앗들]); return { ...앞, 이김: true, 견고: 70, 배수: 1, 점: 1005, 실행수: 앞.실행수 + 5, 작전: 씨앗들[0] }; });
    expect(불림).toEqual([[['가', '나'], [[작(1), 작(2)]]]]);
    expect(새[1]).toMatchObject({ 이김: true, 견고: 70, 실행수: 15, 작전: [작(1), 작(2)] });
    expect(새[0]).toBe(결과들[0]);
    expect(새[2]).toBe(결과들[2]);
  });

  it('다시 찾은 결과가 순위로 앞서도 점이 무작위 기준선보다 낮으면 변경하지 않는다', () => {
    const 결과들 = [팀(['가'], true, [작(1)]), { ...팀(['나'], false, [작(2)]), 점: 45, 무작위최고점: 45, 배수: 8 }];
    const 새 = 이웃다시찾기(결과들, (_구성, _씨앗들, 앞) => ({ ...앞, 점: 30, 배수: 4, 실행수: 앞.실행수 + 3 }));
    expect(새[1]).toEqual({ ...결과들[1], 실행수: 13 });
  });

  it('다시 찾아도 순위가 앞서지 않으면 앞 결과를 두고 실행 수만 더한다', () => {
    const 결과들 = [팀(['가'], true, [작(1)]), 팀(['나'], false, [작(2)])];
    const 새 = 이웃다시찾기(결과들, (_구성, _씨앗들, 앞) => ({ ...앞, 점: 0, 실행수: 앞.실행수 + 7 }));
    expect(새[1]).toEqual({ ...결과들[1], 실행수: 17 });
  });
});

