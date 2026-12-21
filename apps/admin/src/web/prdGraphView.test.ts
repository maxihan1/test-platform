import { describe, expect, it } from 'vitest';

import type { 결과읽기, 덮는케이스 } from '../prd/trace.js';
import { 판 } from './prd.fixture.js';
import { 그래프셈, 긴이름, 나무세우기, 덩이놓기, 보이는마디들, 케이스라벨 } from './prdGraphView.js';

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

  it('케이스에 축을 싣는다 — 라벨 앞에 선다. 한 케이스가 축 둘이면 처음 것이다', () => {
    const [회원가입] = 나무세우기(items, { ...덮음, 'MKT-REQ-032': [케이스('MKT-FN-003', '예외')] }, null);
    expect(회원가입!.요구.map((r) => r.케이스.map((c) => c.축))).toEqual([['정상', '정상'], ['예외']]);
  });

  it('접힌 마디 안에 적는 수는 펼치면 나오는 요구사항과 케이스 마디 수다', () => {
    const [회원가입, 로그인] = 나무세우기(items, 덮음, null);
    expect([회원가입!.항목, 로그인!.항목]).toEqual([4, 4]);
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

describe('기능 그래프 — 보이는 마디', () => {
  const 묶음들 = 나무세우기(items, 덮음, null);

  it('접힌 묶음은 묶음 마디만 낸다', () => {
    expect(보이는마디들(묶음들, new Set()).map((m) => m.id)).toEqual(['app', 'f:회원가입', 'f:로그인']);
  });

  it('펼친 묶음만 요구사항 · 케이스를 내고 부모가 자식보다 먼저다', () => {
    expect(보이는마디들(묶음들, new Set(['회원가입'])).map((m) => [m.id, m.종류, m.부모])).toEqual([
      ['app', 'app', null],
      ['f:회원가입', 'feature', 'app'],
      ['MKT-REQ-031', 'req', 'f:회원가입'],
      ['MKT-REQ-031/MKT-FN-001', 'case', 'MKT-REQ-031'],
      ['MKT-REQ-031/MKT-FN-002', 'case', 'MKT-REQ-031'],
      ['MKT-REQ-032', 'req', 'f:회원가입'],
      ['f:로그인', 'feature', 'app'],
    ]);
  });
});

describe('기능 그래프 — 펼친 묶음의 줄 세우기', () => {
  const [회원가입] = 나무세우기(items, 덮음, null);
  const 폭 = (id: string) => (id.includes('/') ? 120 : 200);

  it('요구사항 한 줄, 그 아래에 그 요구사항의 케이스가 한 줄씩이고 케이스는 한 칸 들여 선다', () => {
    const { 줄, 높이 } = 덩이놓기(회원가입!, 폭);
    const 차례 = [...줄.values()].sort((a, b) => a.y - b.y);
    expect(차례.map((x) => x.id)).toEqual(['MKT-REQ-031', 'MKT-REQ-031/MKT-FN-001', 'MKT-REQ-031/MKT-FN-002', 'MKT-REQ-032']);
    // 줄 사이가 고르고 묶음 마디 높이에 가운데를 맞춘다
    expect(차례.map((x) => x.y)).toEqual([-24, -8, 8, 24]);
    expect(높이).toBe(64);
    expect(줄.get('MKT-REQ-031/MKT-FN-001')!.x).toBeGreaterThan(줄.get('MKT-REQ-031')!.x);
  });

  it('폭은 가장 긴 라벨 끝까지다 — 이웃 묶음이 그만큼 자리를 내준다', () => {
    const { 줄, 폭: 덩이폭 } = 덩이놓기(회원가입!, 폭);
    // 요구사항 마디 자리 + 반지름 7 + 틈 5 + 라벨 200
    expect(덩이폭).toBe(줄.get('MKT-REQ-031')!.x + 7 + 5 + 200);
  });

  it('줄이 많으면 옆 단으로 넘기고 요구사항과 그 케이스는 같은 단에 둔다', () => {
    const 많은 = 나무세우기(
      Array.from({ length: 30 }, (_, i) => ({ ...items[0]!, reqId: `MKT-REQ-${String(100 + i)}`, feature: '큰 묶음' })),
      Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`MKT-REQ-${String(100 + i)}`, [케이스(`MKT-FN-${String(100 + i)}`), 케이스(`MKT-FN-${String(200 + i)}`)]])),
      null,
    )[0]!;
    const { 줄, 높이 } = 덩이놓기(많은, 폭);
    // 90줄 — 한 단에 48줄까지라 두 단이다
    expect(줄.size).toBe(90);
    expect(높이).toBe(48 * 16);
    const 단 = (id: string) => (줄.get(id)!.x > 300 ? 2 : 1);
    for (let i = 0; i < 30; i += 1) {
      const 요구 = `MKT-REQ-${String(100 + i)}`;
      expect([단(`${요구}/MKT-FN-${String(100 + i)}`), 단(`${요구}/MKT-FN-${String(200 + i)}`)]).toEqual([단(요구), 단(요구)]);
    }
    expect([단('MKT-REQ-100'), 단('MKT-REQ-129')]).toEqual([1, 2]);
    // 같은 단 안에서는 한 줄에 하나다
    const 자리들 = [...줄.values()].map((x) => `${String(단(x.id))}:${String(x.y)}`);
    expect(new Set(자리들).size).toBe(90);
  });
});

describe('기능 그래프 — 라벨', () => {
  it('케이스 라벨은 축과 이름이다. 이름을 못 받았으면 TC ID 를 적는다', () => {
    expect(케이스라벨('정상', '로그인하면 홈으로 이동한다', 'MKT-FN-010')).toBe('정상: 로그인하면 홈으로 이동한다');
    expect(케이스라벨('경계', undefined, 'MKT-FN-010')).toBe('경계: MKT-FN-010');
  });

  it('긴 라벨은 끝을 줄인다', () => {
    expect(긴이름('비밀번호는 10자 이상이어야 한다', 10)).toBe('비밀번호는 10자…');
    expect(긴이름('로그인', 10)).toBe('로그인');
  });
});
