// 나누기 계획 검사 — AI 가 만든 계정 · 계획 줄로 묶기 · 묶음 계정 · 디바이스 담기 · 계획 틀림 · 멀티 디바이스 · 고른 디바이스 잡기 (도메인/작성 §3.6 "★ 멀티 디바이스")
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { 고른폰들, 고른폰잡기 } from './authoring-phone-farm.js';
import {
  같이돈파일들, 같이실패들, 계획틀림더하기, 계획틀림이름인가, 두대고르기, 멀티인가, 묶음계정들, 묶음으로, 사건읽기, 사건적기, 없는역할들, 통들짜기, 통짜기, 파일묶기, 피해담기,
} from './authoring-phone-plan.js';
import { 만든계정붙이기, 만든계정읽기, 일반회원있나 } from './authoring-role-accounts.js';

const 주소 = 'http://qa.app.test';
const 계정 = (role: string, loginId: string, baseUrl = 주소, loginPassword = 'pw-123456') => ({ baseUrl, role, loginId, loginPassword });
const 줄 = (id: string, reads: string[] = [], writes: string[] = [], seed = false) => ({ id, reads, writes, seed });

let 폴더들: string[] = [];
afterEach(() => {
  for (const d of 폴더들) rmSync(d, { recursive: true, force: true });
  폴더들 = [];
});
const 새폴더 = () => {
  const d = mkdtempSync(join(tmpdir(), 'phone-plan-'));
  폴더들.push(d);
  return d;
};

describe('만든계정읽기 · 만든계정붙이기 — AI 가 만든 계정도 일반 회원 N 처럼 나눠 쓴다', () => {
  it('자료 폴더 out/accounts-made.json 에서 아이디 · 비밀번호가 다 찬 줄만 읽고, 파일이 없거나 깨졌으면 빈 목록', () => {
    const 자료 = 새폴더();
    expect(만든계정읽기(자료)).toEqual([]);
    mkdirSync(join(자료, 'out'));
    writeFileSync(join(자료, 'out', 'accounts-made.json'), JSON.stringify([{ loginId: 'ai1', password: 'pw-ai-111' }, { loginId: '', password: 'x' }, { loginId: 'ai2' }]));
    expect(만든계정읽기(자료)).toEqual([{ loginId: 'ai1', password: 'pw-ai-111' }]);
    writeFileSync(join(자료, 'out', 'accounts-made.json'), '깨짐');
    expect(만든계정읽기(자료)).toEqual([]);
    expect(만든계정읽기(undefined)).toEqual([]);
  });

  it('그 앱 줄에서 비어 있는 번호부터 일반 회원 N 으로 붙이고, 이미 있는 아이디는 건너뛴다', () => {
    const 글 = JSON.stringify([계정('일반 회원', 'qa_user1'), 계정('일반 회원 2', 'qa_par2'), 계정('일반 회원 2', 'web2', 'http://web.test')]);
    const 붙인 = JSON.parse(만든계정붙이기(글, 주소, [{ loginId: 'qa_par2', password: 'p' }, { loginId: 'ai1', password: 'pw-ai-111' }, { loginId: 'ai2', password: 'pw-ai-222' }])!) as { role: string; loginId: string; loginPassword: string; baseUrl: string }[];
    expect(붙인.slice(3)).toEqual([
      { baseUrl: 주소, role: '일반 회원 3', loginId: 'ai1', loginPassword: 'pw-ai-111' },
      { baseUrl: 주소, role: '일반 회원 4', loginId: 'ai2', loginPassword: 'pw-ai-222' },
    ]);
    expect(만든계정붙이기(글, 주소, [])).toBe(글);
    expect(만든계정붙이기('깨짐', 주소, [{ loginId: 'ai1', password: 'p' }])).toBe('깨짐');
  });

  it('일반회원있나 — 그 앱 줄에 원래 일반 회원 아이디가 있어야 계정에 묶는다', () => {
    expect(일반회원있나(JSON.stringify([계정('일반 회원', 'qa_user1')]), `${주소}/api`)).toBe(true);
    expect(일반회원있나(JSON.stringify([계정('일반 회원', 'qa_user1', 'http://other.test')]), 주소)).toBe(false);
    expect(일반회원있나(undefined, 주소)).toBe(false);
  });
});

describe('파일묶기 · 묶음계정들 — 계획 줄로 묶고 묶음마다 계정 하나', () => {
  const 번호 = (f: string) => /([A-Z]+-\d+)/.exec(f)?.[1] ?? null;

  it('같은 데이터를 바꾸는 줄은 한 묶음, 시드 줄은 모두 한 묶음, 계획 밖 파일은 맨 끝 한 묶음이다', () => {
    const 계획 = { data: [{ name: '팔로우', note: '' }], units: [줄('T-1', [], ['팔로우']), 줄('T-2', ['팔로우']), 줄('T-3'), 줄('T-4', [], [], true), 줄('T-5', [], [], true)] };
    const { 묶음, 시드 } = 파일묶기(['x/T-5.spec.ts', 'x/T-1.spec.ts', 'x/T-2.spec.ts', 'x/T-3.spec.ts', 'x/T-4.spec.ts', 'x/T-9.spec.ts', 'x/helper.spec.ts'], 번호, 계획);
    const 같은 = (a: string, b: string) => 묶음.get(`x/${a}.spec.ts`) === 묶음.get(`x/${b}.spec.ts`);
    expect(같은('T-1', 'T-2')).toBe(true);
    expect(같은('T-1', 'T-3')).toBe(false);
    expect(같은('T-4', 'T-5')).toBe(true);
    expect(같은('T-9', 'helper')).toBe(true);
    expect(묶음.get('x/T-9.spec.ts')).toBe(시드.length - 1);
    expect(시드[묶음.get('x/T-4.spec.ts')!]).toBe(true);
    expect(시드.filter(Boolean)).toHaveLength(1);
  });

  it('계획이 없으면 모두 한 묶음이다', () => {
    const { 묶음, 시드 } = 파일묶기(['x/T-1.spec.ts', 'x/T-2.spec.ts'], 번호, null);
    expect(new Set(묶음.values())).toEqual(new Set([0]));
    expect(시드).toEqual([false]);
  });

  it('시드 묶음은 원래 계정(1), 나머지는 남은 계정을 돌려 받고, 계정이 하나면 모두 1', () => {
    expect(묶음계정들([false, false, false], [1, 2])).toEqual([1, 2, 1]);
    expect(묶음계정들([false, true, false], [1, 2, 3])).toEqual([2, 1, 3]);
    expect(묶음계정들([true, false], [1])).toEqual([1, 1]);
  });
});

describe('통짜기 · 통들짜기 — 같은 묶음 · 같은 계정은 한 디바이스에서 차례로', () => {
  const 일 = (파일: string, 계정: number | null = null, 뺄폰: string | null = null, 혼자 = false, 멀티 = false) => ({ 파일, 계정, 뺄폰, 혼자, 멀티 });
  const 묶음 = new Map([['a', 0], ['b', 1], ['c', 2], ['d', 0]]);

  it('계정에 묶이면 같은 계정을 쓰는 묶음끼리 한 덩어리, 안 묶이면 묶음마다 덩어리다', () => {
    const 덩어리 = (계정묶임: boolean) => 통짜기([일('a'), 일('b'), 일('c'), 일('d')], 묶음, [1, 2, 1], 계정묶임).map((t) => t.map((j) => `${j.파일}${j.계정}`).sort());
    expect(덩어리(true)).toEqual([['a1', 'c1', 'd1'], ['b2']]);
    expect(덩어리(false)).toEqual([['a1', 'd1'], ['b2'], ['c1']]);
  });

  it('다시 보기가 정한 계정 · 뺄 폰은 그대로 가져간다', () => {
    expect(통짜기([일('b', 1, 'A32')], 묶음, [1, 2, 1], true)).toEqual([[{ 파일: 'b', 계정: 1, 뺄폰: 'A32' }]]);
  });

  it('같이 도는 일이 남으면 그것만, 다 끝나면 혼자 도는 일, 그다음 멀티 디바이스 케이스다', () => {
    const 들 = [일('관리', null, null, true), 일('두대', null, null, false, true), 일('a')];
    expect(통들짜기(들, 묶음, [false, false, false], [1, 2], true)).toMatchObject({ 단계: '같이', 통들: [[{ 파일: 'a' }]] });
    expect(통들짜기(들.slice(0, 2), 묶음, [false], [1, 2], true)).toEqual({ 단계: '혼자', 통들: [[{ 파일: '관리', 계정: 1, 뺄폰: null }]] });
    expect(통들짜기(들.slice(1, 2), 묶음, [false], [1, 2], true)).toEqual({ 단계: '멀티', 통들: [[{ 파일: '두대', 계정: 1, 뺄폰: null }]] });
    expect(통들짜기([], 묶음, [], [1], true)).toEqual({ 단계: '같이', 통들: [] });
  });
});

describe('피해담기 · 묶음으로 — 긴 덩어리부터 비켜 갈 디바이스를 피해 담는다', () => {
  it('뺄 디바이스를 피하고, 피할 곳이 없으면 그냥 담고 못피함에 센다', () => {
    const 시간 = (t: { n: number }) => t.n;
    const { 담음, 못피함 } = 피해담기([{ n: 5, 피할: ['S21'] }, { n: 3, 피할: [] }, { n: 1, 피할: [] }], ['S21', 'A32'], 시간, (t) => new Set(t.피할));
    expect(담음.get('A32')!.map((t) => t.n)).toEqual([5]);
    expect(담음.get('S21')!.map((t) => t.n)).toEqual([3, 1]);
    expect(못피함).toEqual([]);
    expect(피해담기([{ n: 1, 피할: ['S21'] }], ['S21'], 시간, (t) => new Set(t.피할)).못피함).toHaveLength(1);
  });

  it('최종 확인은 묶음마다 첫 바퀴 디바이스를 비켜 가고 계정은 그대로, 한 디바이스에 담긴 덩어리는 계정마다 따로 띄운다', () => {
    const 처음 = new Map([['a', 'S21'], ['b', 'A32']]);
    const { 묶음들, 못피함 } = 묶음으로([[{ 파일: 'a', 계정: 1, 뺄폰: null }], [{ 파일: 'b', 계정: 2, 뺄폰: null }, { 파일: 'c', 계정: 3, 뺄폰: null }]], ['S21', 'A32'], () => 1, (f) => 처음.get(f) ?? null);
    expect(묶음들).toEqual([
      { 폰: 'S21', 계정: 2, 파일들: ['b'] },
      { 폰: 'S21', 계정: 3, 파일들: ['c'] },
      { 폰: 'A32', 계정: 1, 파일들: ['a'] },
    ]);
    expect(못피함).toEqual([]);
    expect(묶음으로([[{ 파일: 'a', 계정: 1, 뺄폰: null }]], ['S21'], () => 1, (f) => 처음.get(f) ?? null).못피함).toEqual(['a']);
  });

  it('최종 확인에서 같은 계정으로 이어진 묶음들의 앞 디바이스가 할당한 디바이스를 모두 차지하면 실행 시간이 긴 앞 디바이스의 묶음만 담고 나머지 묶음은 다음 부름으로 미룬다', () => {
    const 처음 = new Map([['a', 'S21'], ['b', 'S21'], ['c', 'A32']]);
    const 시간 = (f: string) => ({ a: 10, b: 10, c: 5 })[f] ?? 1;
    const 묶음 = (f: string) => ({ a: 1, b: 1, c: 2 })[f] ?? 3;
    const 통 = ['a', 'b', 'c', 'd'].map((파일) => ({ 파일, 계정: 1, 뺄폰: null }));
    expect(묶음으로([통], ['S21', 'A32'], 시간, (f) => 처음.get(f) ?? null, 묶음)).toEqual({ 묶음들: [{ 폰: 'A32', 계정: 1, 파일들: ['a', 'b', 'd'] }], 못피함: [], 미룸: ['c'] });
  });

  it('앞 디바이스가 이번에 할당하지 않은 디바이스인 묶음은 미루지 않고, 이번에 실행할 앞 디바이스도 할당한 디바이스 가운데서만 정한다', () => {
    const 처음 = (f: string) => new Map([['x', 'Z9'], ['y', 'S21'], ['w', 'A32']]).get(f) ?? null;
    const 시간 = (f: string) => ({ x: 30, y: 10, w: 5 })[f] ?? 1;
    const 통 = ['w', 'x', 'y'].map((파일) => ({ 파일, 계정: 1, 뺄폰: null }));
    expect(묶음으로([통], ['S21', 'A32'], 시간, 처음, (f) => ({ x: 1, y: 2, w: 3 })[f] ?? 0)).toEqual({ 묶음들: [{ 폰: 'A32', 계정: 1, 파일들: ['x', 'y'] }], 못피함: [], 미룸: ['w'] });
  });

  it('같은 데이터를 쓰는 묶음은 나누지 않는다. 묶음 안 파일마다 앞 디바이스가 달라 피할 곳이 없으면 그 묶음이 앞에서 덜 실행한 디바이스에 담는다', () => {
    const 처음 = (f: string) => new Map([['a', 'A32'], ['b', 'S21']]).get(f) ?? null;
    const 시간 = (f: string) => ({ a: 10, b: 5, e: 20 })[f] ?? 1;
    const 통 = ['a', 'b'].map((파일) => ({ 파일, 계정: 1, 뺄폰: null }));
    expect(묶음으로([통, [{ 파일: 'e', 계정: 2, 뺄폰: null }]], ['S21', 'A32'], 시간, 처음)).toEqual({
      묶음들: [
        { 폰: 'S21', 계정: 2, 파일들: ['e'] },
        { 폰: 'S21', 계정: 1, 파일들: ['a', 'b'] },
      ],
      못피함: ['a', 'b'],
      미룸: [],
    });
  });

  it('미룬 파일만 남은 다음 부름은 그 앞 디바이스를 피하고, 디바이스가 한 대이거나 비켜 갈 디바이스가 남으면 나누지 않는다', () => {
    const 처음 = (f: string) => new Map([['a', 'S21'], ['c', 'A32']]).get(f) ?? null;
    const 통 = ['a', 'c'].map((파일) => ({ 파일, 계정: 1, 뺄폰: null }));
    expect(묶음으로([[통[1]!]], ['S21', 'A32'], () => 1, 처음)).toEqual({ 묶음들: [{ 폰: 'S21', 계정: 1, 파일들: ['c'] }], 못피함: [], 미룸: [] });
    expect(묶음으로([통], ['S21'], () => 1, 처음)).toEqual({ 묶음들: [{ 폰: 'S21', 계정: 1, 파일들: ['a', 'c'] }], 못피함: ['a', 'c'], 미룸: [] });
    expect(묶음으로([통], ['S21', 'A32', 'Z9'], () => 1, 처음)).toEqual({ 묶음들: [{ 폰: 'Z9', 계정: 1, 파일들: ['a', 'c'] }], 못피함: [], 미룸: [] });
  });

  it('다시 보기가 쓸폰을 정했으면 디바이스가 셋 이상이어도 그 디바이스에 담는다 — 지금 없으면 뺄폰만 비켜 간다', () => {
    const 일 = [{ 파일: 'a', 계정: 1, 뺄폰: 'A32', 쓸폰: 'S21' }];
    expect(묶음으로([일], ['Z9', 'A32', 'S21'], () => 1, () => null).묶음들).toEqual([{ 폰: 'S21', 계정: 1, 파일들: ['a'] }]);
    expect(묶음으로([일], ['Z9', 'A32'], () => 1, () => null).묶음들).toEqual([{ 폰: 'Z9', 계정: 1, 파일들: ['a'] }]);
  });

  it('하나씩이면 파일마다 따로 띄운다', () => {
    expect(묶음으로([[{ 파일: 'a', 계정: 1, 뺄폰: null }, { 파일: 'b', 계정: 1, 뺄폰: null }]], ['S21'], () => 1, () => null, () => 0, true).묶음들).toEqual([
      { 폰: 'S21', 계정: 1, 파일들: ['a'] },
      { 폰: 'S21', 계정: 1, 파일들: ['b'] },
    ]);
  });
});

describe('같이실패들 · 같이돈파일들 · 계획틀림더하기 — 같이 돌면 실패하고 혼자 통과하면 계획을 고친다', () => {
  const 판 = (기록: string, 빨강: boolean, 구간?: [number, number]) => ({ 기록, 시작: 0, 느림: false, 끝: false, 상태들: [빨강 ? 'unexpected' : 'expected'], 시간들: [1], 오류: null, ...(구간 === undefined ? {} : { 구간들: [구간], ...(빨강 ? { 빨간구간: 구간 } : {}) }) });
  const 배치 = [
    { 폰: 'S21', 계정: 1, 기록: 's.json', 파일들: ['a', 'b'], 시작: '' },
    { 폰: 'A32', 계정: 2, 기록: 'x.json', 파일들: ['c', 'd'], 시작: '' },
  ];
  const 판들 = new Map([
    ['a', [판('s.json', false, [0, 10])]],
    ['b', [{ ...판('s.json', true, [10, 20]), 구간들: [[10, 20], [40, 50]] as [number, number][] }]],
    ['c', [판('x.json', false, [0, 12])]],
    ['d', [판('x.json', false, [25, 30])]],
  ]);

  it('두 대 이상이 같이 돈 차례의 빨간 파일만 고르고, 빨간 회차와 시간이 겹친 다른 디바이스의 파일을 댄다', () => {
    const 실패 = 같이실패들(배치, 판들);
    expect(실패.map((s) => [s.파일, s.구간])).toEqual([['b', [[10, 20]]]]);
    expect(같이돈파일들(실패[0]!, 배치, 판들)).toEqual(['c']);
    expect(같이돈파일들({ ...실패[0]!, 구간: null }, 배치, 판들)).toEqual(['c', 'd']);
    expect(같이실패들(배치.slice(0, 1), 판들)).toEqual([]);
  });

  it('프로시저는 빨간 케이스가 돈 시각으로 겹친 줄을 고른다 — 프로시저 전체 시간으로 보면 상관없는 줄까지 묶음을 합친다', () => {
    const 케이스 = (tcId: string, 빨강: boolean, 구간: [number, number]) => ({ tcId, 상태: 빨강 ? ('빨강' as const) : ('초록' as const), 오류: 빨강 ? '검증 실패: 맞다' : null, 구간 });
    const 프판들 = new Map([
      ['b', [{ ...판('s.json', true, [0, 30]), 케이스들: [케이스('K-1', false, [0, 20]), 케이스('K-2', true, [20, 30])] }]],
      ['c', [판('x.json', false, [0, 12])]],
      ['d', [판('x.json', false, [25, 30])]],
    ]);
    const 실패 = 같이실패들(배치, 프판들);
    expect(실패.map((s) => [s.파일, s.구간])).toEqual([['b', [[20, 30]]]]);
    expect(같이돈파일들(실패[0]!, 배치, 프판들)).toEqual(['d']);
  });

  it('data 에 같이 돌면 실패 #요청-N 을 더하고 그 줄들의 writes 에 넣는다 — 줄이 없으면 새로 더하고 번호는 그 요청 것만 이어 간다', () => {
    const 앞 = { data: [{ name: '같이 돌면 실패 1', note: '앞' }, { name: '같이 돌면 실패 #77-1', note: '앞' }, { name: '같이 돌면 실패 #8-4', note: '남' }], units: [줄('T-1', ['팔로우']), 줄('T-2')] };
    expect(계획틀림더하기(앞, ['T-1', 'T-3', 'T-1'], 'T-1', '77')).toEqual({
      data: [...앞.data, { name: '같이 돌면 실패 #77-2', note: 'T-1 가 같이 돌다 실패하고 혼자 통과 · 작성 #77' }],
      units: [줄('T-1', ['팔로우'], ['같이 돌면 실패 #77-2']), 줄('T-2'), 줄('T-3', [], ['같이 돌면 실패 #77-2'])],
    });
    expect(계획틀림더하기(앞, ['T-1', 'T-2'], 'T-1', undefined).data.at(-1)).toEqual({ name: '같이 돌면 실패 2', note: 'T-1 가 같이 돌다 실패하고 혼자 통과' });
  });

  it('같은 계획에서 출발한 두 요청은 다른 이름을 쓴다 — 반영 때 같은 이름 · 다른 note 로 충돌하지 않게 (AFX 2-1)', () => {
    const 바탕 = { data: [], units: [줄('T-1'), 줄('T-2')] };
    const [가, 나] = [계획틀림더하기(바탕, ['T-1', 'T-2'], 'T-1', '101'), 계획틀림더하기(바탕, ['T-1', 'T-2'], 'T-1', '102')];
    expect(가.data[0]!.name).not.toBe(나.data[0]!.name);
    expect([가, 나, 계획틀림더하기(바탕, ['T-1', 'T-2'], 'T-1', 'r7')].map((p) => 계획틀림이름인가(p.data[0]!.name))).toEqual([true, true, true]);
    expect(계획틀림이름인가('같이 돌면 실패 팔로우')).toBe(false);
  });

  it('고친 계획으로 다시 묶으면 두 줄이 한 묶음이다', () => {
    const 고친 = 계획틀림더하기({ data: [], units: [줄('T-1'), 줄('T-2')] }, ['T-2', 'T-1'], 'T-2', undefined);
    const { 묶음 } = 파일묶기(['T-1', 'T-2'], (f) => f, 고친);
    expect(묶음.get('T-1')).toBe(묶음.get('T-2'));
  });
});

describe('멀티 디바이스 케이스 — 선언 · 둘째 계정 · 두 대 고르기', () => {
  const 글 = `defineCase({ tcId: 'G-FN-004', devices: 2, params: z.object({ a: z.string().meta({ secret: true, account: '일반 회원 2' }), b: z.string().meta({ secret: true, account: '길드장' }) }) }, async () => {});`;

  it('devices: 2 를 선언하면 멀티 디바이스 케이스다', () => {
    expect(멀티인가(글)).toBe(true);
    expect(멀티인가(`defineCase({ tcId: 'G-FN-001', platforms: ['android'] })`)).toBe(false);
  });

  it('계정 칸 역할 가운데 그 앱 줄에 아이디 · 비밀번호가 찬 계정이 없는 것', () => {
    const 계정글 = JSON.stringify([계정('일반 회원', 'qa_user1'), 계정('일반 회원 2', 'qa_par2'), 계정('길드장', 'g', 주소, '')]);
    expect(없는역할들(글, 계정글, 주소)).toEqual(['길드장']);
    expect(없는역할들(글, undefined, 주소)).toEqual(['일반 회원 2', '길드장']);
  });

  it('두 대가 있으면 앞 두 대, 역할을 바꿀 때 앞 쌍이 아직 있으면 거꾸로, 한 대면 null', () => {
    expect(두대고르기(['S21', 'A32', 'Z'], null, false)).toEqual(['S21', 'A32']);
    expect(두대고르기(['S21', 'A32'], 'S21+A32', true)).toEqual(['A32', 'S21']);
    expect(두대고르기(['S21', 'Z'], 'S21+A32', true)).toEqual(['S21', 'Z']);
    expect(두대고르기(['S21'], null, false)).toBeNull();
  });
});

describe('사건적기 · 사건읽기 — 끝 검사가 읽을 나누기 사건', () => {
  it('종류마다 파일을 겹치지 않게 모은다', () => {
    const 결과 = 새폴더();
    expect(사건읽기(결과).size).toBe(0);
    사건적기(결과, '계획틀림', ['a', 'b']);
    사건적기(결과, '계획틀림', ['a']);
    사건적기(결과, '끝같은폰', []);
    expect([...(사건읽기(결과).get('계획틀림') ?? [])]).toEqual(['a', 'b']);
    expect(사건읽기(결과).has('끝같은폰')).toBe(false);
  });
});

describe('고른폰들 · 고른폰잡기 — 작성에 쓸 디바이스 가운데서만 잡는다', () => {
  it('쉼표 목록에서 디바이스 번호 형태만 받는다', () => {
    expect(고른폰들(' R3CR10TCVCD, RF9R408GKRR ,,bad/x,R3CR10TCVCD')).toEqual(['R3CR10TCVCD', 'RF9R408GKRR']);
    expect(고른폰들(undefined)).toEqual([]);
  });

  it('번호마다 잡아 보고 남이 먼저 잡았으면(409) 다음 번호로 간다 · 잡은 폰은 held-<번호> 로 남긴다', async () => {
    const 폴더 = 새폴더();
    const 부르기 = vi.fn(async (주소값: string) => (주소값.includes('/BUSY/') ? new Response('{"refused":"사용 중"}', { status: 409 }) : new Response('{"held":{}}', { status: 200 })));
    const 잡은 = await 고른폰잡기({ 부르기: 부르기 as unknown as typeof fetch, 주소: 'http://farm.test' }, ['BUSY', 'R3CR10TCVCD', 'RF9R408GKRR'], 1, 폴더);
    expect(잡은).toEqual(['R3CR10TCVCD']);
    expect(부르기.mock.calls.map((c) => c[0])).toEqual(['http://farm.test/api/devices/BUSY/hold', 'http://farm.test/api/devices/R3CR10TCVCD/hold']);
    expect(rmSync(join(폴더, 'held-R3CR10TCVCD'))).toBeUndefined();
  });

  it('답을 못 받은 번호에는 반납을 한 번 보내고 다음 번호로 간다 — 거절(409)된 번호는 남의 할당이라 반납하지 않는다 (AFX-F8-01)', async () => {
    const 폴더 = 새폴더();
    const 부르기 = vi.fn(async (주소값: string, _설정?: RequestInit) => {
      if (주소값.includes('/SLOW/') && _설정?.method === 'POST') throw new Error('The operation was aborted due to timeout');
      return 주소값.includes('/BUSY/') ? new Response('{"refused":"사용 중"}', { status: 409 }) : new Response('{"held":{}}', { status: 200 });
    });
    const 잡은 = await 고른폰잡기({ 부르기: 부르기 as unknown as typeof fetch, 주소: 'http://farm.test' }, ['SLOW', 'BUSY', 'R3CR10TCVCD'], 1, 폴더);
    expect(잡은).toEqual(['R3CR10TCVCD']);
    expect(부르기.mock.calls.map((c) => `${c[1]?.method} ${c[0]}`)).toEqual([
      'POST http://farm.test/api/devices/SLOW/hold',
      'DELETE http://farm.test/api/devices/SLOW/hold',
      'POST http://farm.test/api/devices/BUSY/hold',
      'POST http://farm.test/api/devices/R3CR10TCVCD/hold',
    ]);
  });
});
