import { describe, expect, it } from 'vitest';

import type { PrdItem } from '@platform/kit/types';

import type { 결과읽기, 덮는케이스 } from '../prd/trace.js';
import { 판 } from './prd.fixture.js';
import { 그래프셈, 나무세우기, 배치하기 } from './prdGraphView.js';

const 케이스 = (tcId: string, axis = '정상'): 덮는케이스 => ({ tcId, axis, techniques: [], platforms: ['desktop'] });
// 회원가입 — REQ-031 은 케이스 둘(한 케이스가 축 둘), REQ-032 는 케이스 없음. 로그인 — REQ-040 · REQ-041 은 케이스 하나씩
const 덮음: Record<string, 덮는케이스[]> = {
  'MKT-REQ-031': [케이스('MKT-FN-001'), 케이스('MKT-FN-001', '경계'), 케이스('MKT-FN-002')],
  'MKT-REQ-040': [케이스('MKT-FN-010')],
  'MKT-REQ-041': [케이스('MKT-FN-011')],
};
const 읽기 = (표: Record<string, 'PASS' | 'FAIL' | 'NA'>): 결과읽기 => (tcId) => 표[tcId];
const items = 판().items;

describe('기능 그래프 — 나무 세우기', () => {
  it('기능 묶음은 요구사항 표에 처음 나온 차례이고 같은 케이스는 한 번만 싣는다', () => {
    const 묶음들 = 나무세우기(items, 덮음, null);
    expect(묶음들.map((f) => f.이름)).toEqual(['회원가입', '로그인']);
    expect(묶음들[0]!.요구.map((r) => r.reqId)).toEqual(['MKT-REQ-031', 'MKT-REQ-032']);
    expect(묶음들[0]!.요구[0]!.케이스.map((c) => c.tcId)).toEqual(['MKT-FN-001', 'MKT-FN-002']);
  });

  it('요구사항 판정은 추적표와 같다 — 하나라도 Fail 이면 Fail, 다 Pass 여야 Pass, 케이스가 없으면 NONE', () => {
    const [회원가입, 로그인] = 나무세우기(items, 덮음, 읽기({ 'MKT-FN-001': 'PASS', 'MKT-FN-002': 'FAIL', 'MKT-FN-010': 'PASS' }));
    expect(회원가입!.요구.map((r) => r.판정)).toEqual(['FAIL', 'NONE']);
    expect(회원가입!.요구[0]!.케이스.map((c) => c.판정)).toEqual(['PASS', 'FAIL']);
    expect(로그인!.요구.map((r) => r.판정)).toEqual(['PASS', 'NA']);
    expect([회원가입!.실패, 로그인!.실패]).toEqual([1, 0]);
  });

  it('실행 보기 권한이 없으면 판정이 null 이다. 케이스가 없는 요구사항은 그래도 NONE 이다', () => {
    const [회원가입] = 나무세우기(items, 덮음, null);
    expect(회원가입!.요구.map((r) => r.판정)).toEqual([null, 'NONE']);
    expect(회원가입!.요구[0]!.케이스.map((c) => c.판정)).toEqual([null, null]);
    expect(회원가입!.실패).toBe(0);
  });

  it('케이스가 전부 못 읽음인 요구사항은 요구사항 목록 · 추적표처럼 커버로 그리지 않는다', () => {
    const [, 로그인] = 나무세우기(items, 덮음, (tcId) => (tcId === 'MKT-FN-010' ? 'UNREAD' : 'PASS'));
    expect(로그인!.요구.map((r) => r.판정)).toEqual(['NONE', 'PASS']);
  });

  it('부제의 케이스 수는 요구사항 여럿을 커버하는 케이스를 한 번만 센다', () => {
    const 묶음들 = 나무세우기(items, { ...덮음, 'MKT-REQ-032': [케이스('MKT-FN-001')] }, null);
    expect(그래프셈(묶음들)).toEqual({ 묶음: 2, 요구: 4, 케이스: 4 });
  });
});

describe('기능 그래프 — 둥근 배치', () => {
  const 묶음들 = 나무세우기(items, 덮음, null);

  it('접힌 묶음은 묶음 마디만 놓는다', () => {
    const { 자리, 반지름 } = 배치하기(묶음들, new Set());
    expect([...자리.keys()]).toEqual(['f:회원가입', 'f:로그인']);
    expect(반지름).toBe(190);
  });

  it('펼친 묶음만 요구사항 · 케이스를 놓고 고리는 안에서 밖으로 묶음 · 요구사항 · 케이스 차례다', () => {
    const { 자리, 반지름 } = 배치하기(묶음들, new Set(['회원가입']));
    expect([...자리.keys()].sort()).toEqual(['MKT-REQ-031', 'MKT-REQ-031/MKT-FN-001', 'MKT-REQ-031/MKT-FN-002', 'MKT-REQ-032', 'f:로그인', 'f:회원가입']);
    const 거리 = (키: string) => Math.round(Math.hypot(자리.get(키)!.x, 자리.get(키)!.y));
    expect([거리('f:회원가입'), 거리('MKT-REQ-031'), 거리('MKT-REQ-031/MKT-FN-001')]).toEqual([190, 360, 490]);
    expect(반지름).toBe(490);
  });

  it('잎이 늘면 고리를 키운다 — 그대로 두면 마디와 라벨이 서로 가린다', () => {
    const 많은: PrdItem[] = Array.from({ length: 200 }, (_, i) => ({ ...items[0]!, reqId: `MKT-REQ-${String(100 + i)}`, feature: '큰 묶음' }));
    const 접힘 = 배치하기(나무세우기(많은, {}, null), new Set());
    const 펼침 = 배치하기(나무세우기(많은, {}, null), new Set(['큰 묶음']));
    expect(접힘.반지름).toBe(190);
    // 바깥 고리에서 이웃한 잎 사이가 15px 이상이다
    const [가, 나] = [펼침.자리.get('MKT-REQ-100')!, 펼침.자리.get('MKT-REQ-101')!];
    expect(Math.hypot(가.x - 나.x, 가.y - 나.y)).toBeGreaterThanOrEqual(15);
  });

  it('요구사항이 한 건뿐인 묶음을 다 펼쳐도 묶음 마디(지름 30px)가 서로 가리지 않는다', () => {
    const 이름들 = Array.from({ length: 100 }, (_, i) => `묶음 ${String(i)}`);
    const 하나씩: PrdItem[] = 이름들.map((이름, i) => ({ ...items[0]!, reqId: `MKT-REQ-${String(100 + i)}`, feature: 이름 }));
    const { 자리 } = 배치하기(나무세우기(하나씩, {}, null), new Set(이름들));
    const [가, 나] = [자리.get('f:묶음 0')!, 자리.get('f:묶음 1')!];
    expect(Math.hypot(가.x - 나.x, 가.y - 나.y)).toBeGreaterThanOrEqual(30);
    // 요구사항 마디는 제 묶음 마디와 같은 방향에 선다
    const [묶음각, 요구각] = [Math.atan2(가.y, 가.x), Math.atan2(자리.get('MKT-REQ-100')!.y, 자리.get('MKT-REQ-100')!.x)];
    expect(Math.abs(묶음각 - 요구각)).toBeLessThan(1e-9);
  });

  it('왼쪽 반의 라벨은 뒤집는다 — 글자가 거꾸로 서지 않는다', () => {
    const 넷: PrdItem[] = ['가', '나', '다', '라'].map((이름, i) => ({ ...items[0]!, reqId: `MKT-REQ-00${String(i)}`, feature: 이름 }));
    const { 자리 } = 배치하기(나무세우기(넷, {}, null), new Set());
    expect(['가', '나', '다', '라'].map((이름) => 자리.get(`f:${이름}`)!.왼쪽)).toEqual([false, false, true, true]);
    for (const 자 of 자리.values()) expect(Math.cos((자.각 * Math.PI) / 180)).toBeGreaterThanOrEqual(-1e-9);
  });
});
