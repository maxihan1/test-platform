// 정식 실행 멀티 디바이스의 순수 규칙 — 대수 정하기 · 줄 모으기 · 묶음과 계정 · 계정 목록 · 멀티 디바이스 케이스의 두 계정 (도메인/실행 §3.2 "멀티 디바이스 실행")

import type { Platform } from '@platform/kit';
import { describe, expect, it } from 'vitest';

import { 계정목록들, 나누기, 디바이스정하기, 멀티계정까닭, 멀티를뺀다, 줄정보들, 폰항목표시, type 줄정보 } from './multiDevice.js';
import type { CaseRow } from './runExec.js';
import type { PendingItem } from './store.js';

const 칸 = (account?: string) => ({ type: 'string', secret: true, ...(account !== undefined && { account }) });
const 회원스키마 = { type: 'object', properties: { loginId: 칸(), password: 칸() } };
const 케이스 = (tc_id: string, 더: Partial<Parameters<typeof 줄정보들>[0][number]> = {}) => ({
  tc_id,
  proc_id: null,
  devices: null,
  plan_reads: null,
  plan_writes: null,
  plan_seed: null,
  param_schema: {},
  ...더,
});
const 줄 = (열쇠: string, 더: Partial<줄정보> = {}): 줄정보 => ({ 열쇠, 계획: null, 회원칸: false, 혼자: false, 멀티: false, ...더 });

describe('디바이스정하기', () => {
  it('안 오면 선택 없이 1대이고 멀티 디바이스 케이스가 들면 2대다', () => {
    expect(디바이스정하기(undefined, false)).toEqual({ 대수: 1, 고른: [] });
    expect(디바이스정하기(undefined, true)).toEqual({ 대수: 2, 고른: [] });
  });

  it('선택한 serial 수가 대수다 — 빈 목록 · 20대 넘음 · serial 형식 아님 · 중복은 RANGE, 멀티 디바이스 케이스가 들었는데 1대면 MIN_2 다', () => {
    const 스물하나 = Array.from({ length: 21 }, (_, i) => `R${String(i)}`);
    expect([[], 스물하나, ['R1', 'R1'], ['R1', 3], ['a b'], 'R1', 2].map((x) => 디바이스정하기(x, false))).toEqual(Array(7).fill('RANGE'));
    expect(디바이스정하기(['R3CR10TCVCD'], true)).toBe('MIN_2');
    expect(디바이스정하기(['R3CR10TCVCD', 'RF9R408GKRR'], true)).toEqual({ 대수: 2, 고른: ['R3CR10TCVCD', 'RF9R408GKRR'] });
    expect(디바이스정하기(['R3CR10TCVCD'], false)).toEqual({ 대수: 1, 고른: ['R3CR10TCVCD'] });
  });
});

describe('멀티를뺀다', () => {
  it('android 멀티 디바이스 케이스와 그 케이스가 든 프로시저의 케이스를 빼고 뺀 케이스 수를 센다. 다른 프로시저 · 브라우저 항목은 남는다', () => {
    const 표 = new Map([
      ['A-FN-001', { devices: null, proc_id: null }],
      ['A-FN-002', { devices: 2, proc_id: null }],
      ['A-FN-003', { devices: null, proc_id: 'P1' }],
      ['A-FN-004', { devices: 2, proc_id: 'P1' }],
      ['A-FN-005', { devices: null, proc_id: 'P2' }],
      ['A-FN-006', { devices: 2, proc_id: null }],
    ]);
    const 항목 = (tcId: string, platforms: Platform[] = ['android']) => ({ tcId, platforms, params: {}, expected: {} });
    const { 남은, 뺀수 } = 멀티를뺀다([항목('A-FN-001'), 항목('A-FN-002'), 항목('A-FN-003'), 항목('A-FN-004'), 항목('A-FN-005'), 항목('A-FN-006', ['desktop'])], 표);
    expect([남은.map((i) => i.tcId), 뺀수]).toEqual([['A-FN-001', 'A-FN-005', 'A-FN-006'], 3]);
  });
});

describe('줄정보들', () => {
  it('프로시저 안 케이스는 한 줄로 모으고 계획 · 회원 칸 · 혼자 · 멀티를 그 줄의 케이스로 정한다', () => {
    const 관리자스키마 = { type: 'object', properties: { adminId: 칸('관리자'), adminPw: 칸('관리자') } };
    const 줄들 = 줄정보들([
      케이스('X-FN-1', { proc_id: 'X-TP-1', plan_reads: ['피드'], plan_writes: ['글'], plan_seed: false, param_schema: 회원스키마 }),
      케이스('X-FN-2', { proc_id: 'X-TP-1', plan_reads: ['피드'], plan_writes: ['글'], plan_seed: false, param_schema: 관리자스키마 }),
      케이스('X-FN-3', { devices: 2 }),
      // 일회용 역할은 혼자 도는 까닭이 아니다
      케이스('X-FN-4', { param_schema: { type: 'object', properties: { a: 칸('일회용 회원') } } }),
      // 멀티 디바이스 케이스가 아닌데 "일반 회원 N" 을 쓰면 혼자 돈다 — 그 계정을 받은 묶음과 나란히 돌지 않게
      케이스('X-FN-5', { param_schema: { type: 'object', properties: { b: 칸('일반 회원 2') } } }),
    ]);
    expect(줄들).toEqual([
      { 열쇠: 'X-TP-1', 계획: { reads: ['피드'], writes: ['글'], seed: false }, 회원칸: true, 혼자: true, 멀티: false },
      { 열쇠: 'X-FN-3', 계획: null, 회원칸: false, 혼자: false, 멀티: true },
      { 열쇠: 'X-FN-4', 계획: null, 회원칸: false, 혼자: false, 멀티: false },
      { 열쇠: 'X-FN-5', 계획: null, 회원칸: false, 혼자: true, 멀티: false },
    ]);
  });
});

describe('나누기', () => {
  const 계획 = (reads: string[], writes: string[], seed = false) => ({ 계획: { reads, writes, seed } });

  it('같은 데이터를 바꾸는 줄끼리 묶고 계정 칸을 쓰는 묶음마다 계정을 차례로 준다 — 계획 없는 줄은 한 묶음이다', () => {
    const 나눈 = 나누기(
      [
        줄('A', { ...계획([], ['글']), 회원칸: true }),
        줄('B', { ...계획(['글'], []), 회원칸: true }),
        줄('C', { ...계획([], ['북마크']), 회원칸: true }),
        줄('D', { ...계획(['피드'], []) }),
        줄('E', { 회원칸: true }),
        줄('F'),
      ],
      3,
    );
    expect(Object.fromEntries(나눈.묶음)).toEqual({ A: 0, B: 0, C: 1, D: 2, E: 3, F: 3 });
    expect(Object.fromEntries(나눈.계정)).toEqual({ A: 0, B: 0, C: 1, E: 2, F: 2 });
    expect(나눈.묶음수).toBe(4);
  });

  it('계정이 묶음보다 적으면 같은 계정을 받은 묶음끼리 합친다 — 같은 계정으로 나란히 돌지 않는다', () => {
    const 나눈 = 나누기([줄('A', { ...계획([], ['글']), 회원칸: true }), 줄('B', { ...계획([], ['북마크']), 회원칸: true }), 줄('C', { ...계획([], ['댓글']), 회원칸: true })], 2);
    expect(Object.fromEntries(나눈.묶음)).toEqual({ A: 0, B: 1, C: 0 });
    expect(Object.fromEntries(나눈.계정)).toEqual({ A: 0, B: 1, C: 0 });
    expect(나눈.묶음수).toBe(2);
  });

  it('시드 묶음은 원래 계정이고 다른 묶음은 원래 계정을 받지 않는다 — 원래 계정 하나뿐이면 모두 한 묶음이다', () => {
    const 줄들 = [줄('S', { ...계획([], ['팔로워'], true), 회원칸: true }), 줄('A', { ...계획([], ['글']), 회원칸: true }), 줄('B', { ...계획([], ['북마크']), 회원칸: true })];
    const 둘 = 나누기(줄들, 2);
    expect(Object.fromEntries(둘.계정)).toEqual({ S: 0, A: 1, B: 1 });
    expect(Object.fromEntries(둘.묶음)).toEqual({ S: 0, A: 1, B: 1 });
    const 하나 = 나누기(줄들, 1);
    expect(new Set(하나.묶음.values())).toEqual(new Set([0]));
    expect(하나.묶음수).toBe(1);
  });

  it('계정 칸이 없는 묶음은 계정 수에 안 묶인다 — 혼자 · 멀티 줄은 묶음도 계정도 없다', () => {
    const 나눈 = 나누기([줄('A', 계획([], ['글'])), 줄('B', 계획([], ['북마크'])), 줄('C', 계획([], ['댓글'])), 줄('H', { 혼자: true }), 줄('M', { 멀티: true })], 1);
    expect(Object.fromEntries(나눈.묶음)).toEqual({ A: 0, B: 1, C: 2 });
    expect(나눈.계정.size).toBe(0);
  });
});

describe('계정목록들', () => {
  const 원래 = { role: '일반 회원', loginId: 'kim', loginPassword: 'pw-kim' };
  const 관리자 = { role: '관리자', loginId: 'root', loginPassword: 'pw-root' };

  it('차례 k 는 일반 회원 자리에 k 번째 "일반 회원 N" 을 넣는다 — 번호 차례이고 아이디가 같거나 빈 계정은 안 쓴다', () => {
    const 목록 = 계정목록들([
      원래,
      { role: '일반 회원 3', loginId: 'park', loginPassword: 'pw-park' },
      관리자,
      { role: '일반회원2', loginId: 'lee', loginPassword: 'pw-lee' },
      { role: '일반 회원 4', loginId: 'kim', loginPassword: 'pw-x' },
      { role: '일반 회원 5', loginId: 'choi', loginPassword: '' },
    ]);
    expect(목록.map((l) => l.find((a) => a.role === '일반 회원')?.loginId)).toEqual(['kim', 'lee', 'park']);
    expect(목록[1]![0]).toEqual({ role: '일반 회원', loginId: 'lee', loginPassword: 'pw-lee' });
    expect(목록[1]).toContainEqual(관리자);
  });

  it('원래 일반 회원이 없으면 목록 하나뿐이다', () => {
    expect(계정목록들([{ role: '일반 회원', loginId: null, loginPassword: null }, { role: '일반 회원 2', loginId: 'lee', loginPassword: 'pw' }])).toHaveLength(1);
  });
});

describe('멀티계정까닭', () => {
  const 스키마 = { type: 'object', properties: { loginId: 칸(), password: 칸(), id2: 칸('일반 회원 2'), pw2: 칸('일반 회원 2') } };

  it('두 역할이 다 차고 아이디가 다르면 null 이다', () => {
    expect(멀티계정까닭(스키마, { loginId: 'kim', password: 'a', id2: 'lee', pw2: 'b' })).toBeNull();
  });

  it('한 역할의 칸이 비었으면 그 역할이 대상 서버에 없다는 까닭이다', () => {
    expect(멀티계정까닭(스키마, { loginId: 'kim', password: 'a', id2: 'lee' })).toBe('멀티 디바이스 케이스의 일반 회원 2 계정이 대상 서버에 등록되어 있지 않습니다');
  });

  it('두 역할의 아이디가 같으면 그 까닭이다', () => {
    expect(멀티계정까닭(스키마, { loginId: 'kim', password: 'a', id2: 'kim', pw2: 'b' })).toBe('멀티 디바이스 케이스의 두 계정 아이디가 같습니다');
  });
});

describe('폰항목표시', () => {
  const 스키마 = { type: 'object', properties: { loginId: 칸(), password: 칸(), id2: 칸('일반 회원 2'), pw2: 칸('일반 회원 2'), note: { type: 'string' } } };
  const 항목 = (tcId: string, platform: PendingItem['platform'], params: Record<string, unknown>) =>
    ({ historyId: 1, execId: 1, tcId, platform, filePath: 'x.spec.ts', baseUrl: 'https://qa.example.com', params, expected: {}, timeoutMs: 1000 }) as PendingItem;
  const 케이스들 = new Map<string, Pick<CaseRow, 'param_schema'>>([['XME-001', { param_schema: 스키마 }]]);

  it('android 항목에 선택한 디바이스와 로그인하는 아이디(계정 칸 가운데 아이디 칸의 값)를 붙이고 다른 항목은 그대로 둔다', () => {
    const 웹 = 항목('XME-001', 'desktop', { loginId: 'kim' });
    expect(폰항목표시([항목('XME-001', 'android', { loginId: 'kim', password: 'a', id2: 'lee', pw2: 'b', note: 'x' }), 웹], 케이스들, ['R1'])).toEqual([
      { ...항목('XME-001', 'android', { loginId: 'kim', password: 'a', id2: 'lee', pw2: 'b', note: 'x' }), 고른: ['R1'], 로그인: ['kim', 'lee'] },
      웹,
    ]);
  });

  it('선택한 디바이스가 없고 빈 아이디면 붙이지 않는다', () => {
    expect(폰항목표시([항목('XME-001', 'android', { loginId: '' })], 케이스들, [])).toEqual([항목('XME-001', 'android', { loginId: '' })]);
  });
});
