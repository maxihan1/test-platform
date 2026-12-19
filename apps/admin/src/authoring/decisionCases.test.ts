// 확인 필요 카드 케이스 줄 셈 검사 — 반영 전 작성 결과의 판정 · 정식 실행 결과와 합치는 규칙 (도메인/작성-결정 "이유 줄 · 케이스 줄")

import { describe, expect, it } from 'vitest';

import type { Platform } from '@platform/kit';
import { UNREAD } from '@platform/kit/protocol';

import { 요구케이스셈, 작성케이스들 } from './decisionCases.js';
import type { 덮는케이스 } from '../prd/trace.js';

const 번호 = (n: number) => `BRA-FN-${String(n).padStart(3, '0')}`;
const 케이스 = (n: number, reqs: string[]) => ({ tcId: 번호(n), name: `케이스 ${String(n)}`, file: 'tests/bra/a.spec.ts', change: 'NEW', verifies: ['보인다'], reqs });
const 보류 = (n: number) => ({ tcId: 번호(n), file: 'tests/bra/a.spec.ts', kind: 'ON_HOLD', reason: '보류 — 남은 Fail(3번 실행 중 2번 Fail)', fields: [] });
const 판정 = (last: string) => ({ runs: 3, pass: last === 'pass' ? 3 : 0, fail: last === 'pass' ? 0 : 3, blocked: 0, skipped: 0, last });
const 사람 = { by: 'qa', at: '2026-12-18T01:00:00Z' };
const 덮음 = (n: number, platforms: Platform[] = ['desktop'], axis = '정상'): 덮는케이스 => ({ tcId: 번호(n), axis, techniques: [], platforms });

describe('작성케이스들', () => {
  it('입력이 필요한 케이스 → 기획서와 다름 → 작성 중 마지막 판정 차례로 한 곳에만 든다. trials 에 없는 케이스는 실행하지 않은 것이라 notTested 다', () => {
    const result = {
      cases: [1, 2, 3, 4, 5].map((n) => 케이스(n, ['BRA-REQ-249'])),
      held: [보류(1)],
      specDiffers: [{ tcId: 번호(1), statement: '검증 실패: 가' }, { tcId: 번호(2), statement: '검증 실패: 나' }],
      trials: { cases: { [번호(1)]: 판정('pass'), [번호(2)]: 판정('pass'), [번호(3)]: 판정('pass'), [번호(4)]: 판정('broken') } },
    };
    expect(작성케이스들(result, null).map((c) => [c.tcId, c.판정])).toEqual([
      [번호(1), 'held'],
      [번호(2), 'specDiffers'],
      [번호(3), 'pass'],
      [번호(4), 'fail'],
      [번호(5), 'notTested'],
    ]);
  });

  it('[다음에 작성] · 제거로 뺀 입력이 필요한 케이스는 안 세고, 값을 채운 것은 아직 입력이 필요한 케이스로 센다', () => {
    const result = { cases: [1, 2, 3].map((n) => 케이스(n, ['BRA-REQ-249'])), held: [보류(1), 보류(2), 보류(3)], trials: { cases: {} } };
    const 입력 = { [번호(1)]: { removed: true as const, later: true as const, ...사람 }, [번호(2)]: { removed: true as const, ...사람 }, [번호(3)]: { params: { 이름: '가' }, ...사람 } };
    expect(작성케이스들(result, 입력)).toEqual([{ tcId: 번호(3), reqs: ['BRA-REQ-249'], 판정: 'held' }]);
  });

  it('실행 기록이 없는 작성은 Pass · Fail 을 몰라 notTested 이고, 형식이 틀린 결과는 빈 목록이다', () => {
    expect(작성케이스들({ cases: [케이스(1, ['BRA-REQ-249'])] }, null)).toEqual([{ tcId: 번호(1), reqs: ['BRA-REQ-249'], 판정: 'notTested' }]);
    expect(작성케이스들({ cases: [케이스(1, ['BRA-REQ-249'])], trials: { cases: null } }, null).map((c) => c.판정)).toEqual(['notTested']);
    expect(작성케이스들({ cases: '틀림' }, null)).toEqual([]);
    expect(작성케이스들(null, null)).toEqual([]);
  });

  it('작성 중 마지막 판정이 Blocked · 건너뜀이거나 기록이 없는 케이스는 실행하지 않은 것이라 Fail 이 아니라 notTested 다', () => {
    const result = {
      cases: [1, 2, 3, 4].map((n) => 케이스(n, ['BRA-REQ-249'])),
      trials: { cases: { [번호(1)]: 판정('blocked'), [번호(2)]: 판정('skipped'), [번호(3)]: 판정('mismatch') } },
    };
    expect(작성케이스들(result, null).map((c) => [c.tcId, c.판정])).toEqual([
      [번호(1), 'notTested'],
      [번호(2), 'notTested'],
      [번호(3), 'fail'],
      [번호(4), 'notTested'],
    ]);
  });
});

describe('요구케이스셈', () => {
  const 결과표: Record<string, ReturnType<Parameters<typeof 요구케이스셈>[2]>> = {
    [`${번호(1)}:desktop`]: 'PASS',
    [`${번호(2)}:desktop`]: 'FAIL',
    [`${번호(3)}:desktop`]: 'NA',
    [`${번호(4)}:desktop`]: UNREAD,
    [`${번호(6)}:desktop`]: 'PASS',
    [`${번호(6)}:android`]: 'FAIL',
  };
  const 결과 = (tcId: string, platform: Platform) => 결과표[`${tcId}:${platform}`];

  it('반영된 케이스는 케이스 목록과 같은 판정이다. 축이 둘이어도 한 번 세고, 못 읽음 · 결과 없음 · NA 는 notTested 다', () => {
    const 지도 = { 'BRA-REQ-001': [덮음(1), 덮음(1, ['desktop'], '경계'), 덮음(2), 덮음(3), 덮음(4), 덮음(5), 덮음(6, ['desktop', 'android'])] };
    expect(요구케이스셈(['BRA-REQ-001', 'BRA-REQ-002'], 지도, 결과, [])).toEqual(
      new Map([
        ['BRA-REQ-001', { total: 6, pass: 1, fail: 2, specDiffers: 0, held: 0, notTested: 3, roots: [] }],
        ['BRA-REQ-002', { total: 0, pass: 0, fail: 0, specDiffers: 0, held: 0, notTested: 0, roots: [] }],
      ]),
    );
  });

  it('반영 전 작성에 든 케이스는 그 작성 결과로 세고 커버하는 요구사항도 그 작성 것을 따른다. roots 는 케이스를 낸 뿌리만 번호 차례다', () => {
    const 지도 = { 'BRA-REQ-001': [덮음(1), 덮음(2)], 'BRA-REQ-002': [덮음(1)] };
    const 작성들 = [
      { rootId: 16300, cases: [{ tcId: 번호(1), reqs: ['BRA-REQ-001'], 판정: 'held' as const }, { tcId: 번호(7), reqs: ['BRA-REQ-001'], 판정: 'specDiffers' as const }] },
      { rootId: 16260, cases: [{ tcId: 번호(8), reqs: ['BRA-REQ-001'], 판정: 'pass' as const }] },
      { rootId: 16400, cases: [{ tcId: 번호(9), reqs: ['BRA-REQ-003'], 판정: 'fail' as const }] },
    ];
    const 셈 = 요구케이스셈(['BRA-REQ-001', 'BRA-REQ-002'], 지도, 결과, 작성들);
    expect(셈.get('BRA-REQ-001')).toEqual({ total: 4, pass: 1, fail: 1, specDiffers: 1, held: 1, notTested: 0, roots: [16260, 16300] });
    expect(셈.get('BRA-REQ-002')).toEqual({ total: 0, pass: 0, fail: 0, specDiffers: 0, held: 0, notTested: 0, roots: [] });
  });

  it('같은 케이스가 반영 전 작성 둘에 있으면 뿌리 번호가 큰 작성의 판정 · 요구사항만 쓴다', () => {
    const 작성들 = [
      { rootId: 16500, cases: [{ tcId: 번호(1), reqs: ['BRA-REQ-002'], 판정: 'pass' as const }] },
      { rootId: 16300, cases: [{ tcId: 번호(1), reqs: ['BRA-REQ-001'], 판정: 'fail' as const }] },
    ];
    const 셈 = 요구케이스셈(['BRA-REQ-001', 'BRA-REQ-002'], { 'BRA-REQ-001': [덮음(1)] }, 결과, 작성들);
    expect(셈.get('BRA-REQ-001')).toMatchObject({ total: 0, roots: [] });
    expect(셈.get('BRA-REQ-002')).toEqual({ total: 1, pass: 1, fail: 0, specDiffers: 0, held: 0, notTested: 0, roots: [16500] });
  });
});
