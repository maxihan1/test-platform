// 작성 목록 줄 summary 결과 숫자 검사 (도메인/작성-통로-결정 "목록 줄 summary" · AHI-F2-08 승인 카드)

import { describe, expect, it } from 'vitest';

import { 결과, type 결과재료 } from './summaryResult.js';

const 번호 = (n: number) => `BRMO-FN-${String(n).padStart(3, '0')}`;
const 요구 = (n: number) => `BRMO-REQ-${String(n).padStart(3, '0')}`;
const 케이스 = (n: number, reqs: string[]) => ({ tcId: 번호(n), name: `케이스 ${String(n)}`, file: 'tests/brmo/a.spec.ts', change: 'NEW', verifies: ['보인다'], reqs });
const 보류 = (n: number) => ({ tcId: 번호(n), file: 'tests/brmo/a.spec.ts', kind: 'ON_HOLD', reason: '보류 — 남은 Fail(3번 실행 중 2번 Fail)', fields: [] });
const 판정 = (last: string) => ({ runs: 3, pass: last === 'pass' ? 3 : 0, fail: last === 'pass' ? 0 : 3, blocked: 0, skipped: 0, last });
const 사람 = { by: 'qa', at: '2026-12-18T01:00:00Z' };

function 재료(덮을것: Partial<결과재료> = {}): 결과재료 {
  return { status: 'DONE', stage: null, result: null, started_at: new Date('2026-12-17T01:00:00Z'), held_input: null, took_sec: 56760, runs: 4, ...덮을것 };
}

function 운영모양(): Record<string, unknown> {
  const 끝 = (n: number) => (n > 76 ? 'pass' : n > 62 ? 'mismatch' : 'broken');
  const cases = Array.from({ length: 696 }, (_, i) => 케이스(i + 1, i + 1 > 76 ? [요구(((i + 1 - 77) % 615) + 1)] : [요구(900)]));
  return {
    cases,
    held: Array.from({ length: 62 }, (_, i) => 보류(i + 1)),
    specDiffers: Array.from({ length: 14 }, (_, i) => ({ tcId: 번호(63 + i), statement: '검증 실패: 요금 안내 문구가 보인다' })),
    trials: { cases: Object.fromEntries([...cases.map((c, i) => [c.tcId, 판정(끝(i + 1))]), ['BRMO-FN-999', 판정('pass')]]) },
    coverage: { total: 764, cased: 687, held: 62, excluded: { 보류: 51 }, missing: Array.from({ length: 26 }, (_, i) => 요구(800 + i)), later: [] },
  };
}

describe('작성 목록 줄 결과 숫자', () => {
  it('BRMO 모양 작성은 보류 62 · 기획서와 다름 14 · Pass 620 으로 나누고 제거한 보류는 제외로 센다', () => {
    const held_input = { [번호(1)]: { removed: true as const, ...사람 }, [번호(2)]: { removed: true as const, later: true as const, ...사람 }, [번호(3)]: { params: { coupon: 'A1' }, ...사람 } };
    expect(결과(재료({ result: 운영모양(), held_input }), false, null)).toEqual({
      casesMade: 696, casesFixed: 0, reqsCovered: 687, reqsTotal: 764, held: 62, stoppedAt: null, tookSec: 56760, runs: 4,
      pass: 620, fail: 14, specDiffers: 14, notTested: 0, heldFail: 60, heldNoAuto: 0, heldOut: 2, reqsPassed: 615, reqsMissing: 26,
    });
  });

  it('준비 불가 보류는 AI 가 이어서 확인에 넣지 않고 자동으로 확인할 수 없는 케이스로 따로 센다 (MDA 16416)', () => {
    const 준비불가 = (n: number, 종류: string) => ({ ...보류(n), reason: `보류 — 준비 불가(${종류}): 친구 신청이 와 있다 (해 본 것: mda-친구.json)` });
    const result = { cases: [1, 2, 3, 4, 5].map((n) => 케이스(n, [요구(n)])), held: [보류(1), 준비불가(2, '앱에 없음'), 준비불가(3, '환경 한계'), 준비불가(4, '앱에 없음')], trials: { cases: { [번호(5)]: 판정('pass') } } };
    expect(결과(재료({ result, held_input: { [번호(4)]: { removed: true, ...사람 } } }), false, null)).toMatchObject({ held: 4, pass: 1, fail: 0, heldFail: 1, heldNoAuto: 2, heldOut: 1 });
  });

  it('케이스 하나는 보류, 기획서와 다름, Pass 차례로 한 곳에만 들고 작성 중 판정이 없으면 Pass 와 Fail 은 모른다', () => {
    const 공통 = {
      cases: [케이스(1, [요구(1)]), 케이스(2, [요구(2)]), 케이스(3, [요구(3)])],
      held: [보류(1)],
      specDiffers: [{ tcId: 번호(1), statement: '검증 실패: 가' }, { tcId: 번호(2), statement: '검증 실패: 나' }],
    };
    const 판정있음 = { ...공통, trials: { cases: { [번호(1)]: 판정('pass'), [번호(2)]: 판정('pass'), [번호(3)]: 판정('blocked') } } };
    expect(결과(재료({ result: 판정있음 }), false, null)).toMatchObject({ pass: 0, fail: 1, specDiffers: 1, notTested: 1, heldFail: 1, heldOut: 0, reqsPassed: 0 });
    expect(결과(재료({ result: 공통 }), false, null)).toMatchObject({ pass: null, fail: null, specDiffers: 1, notTested: null, heldFail: 1, reqsPassed: null });
  });

  it('마지막 판정이 Blocked · 건너뜀이거나 실행 기록이 없는 케이스는 Fail 이 아니라 결과 없음으로 센다 (BRO #16226)', () => {
    const result = {
      cases: [1, 2, 3, 4, 5, 6, 7].map((n) => 케이스(n, [요구(n)])),
      specDiffers: [{ tcId: 번호(7), statement: '검증 실패: 가' }],
      trials: { cases: { [번호(1)]: 판정('pass'), [번호(2)]: 판정('broken'), [번호(3)]: 판정('mismatch'), [번호(4)]: 판정('blocked'), [번호(5)]: 판정('skipped'), [번호(7)]: 판정('blocked') } },
    };
    expect(결과(재료({ result }), false, null)).toMatchObject({ pass: 1, fail: 3, specDiffers: 1, notTested: 3, reqsPassed: 1 });
  });

  it('중단 · 실패한 실행과 만든 케이스가 없는 실행은 판정 숫자를 모르고 소요 시간은 사슬에서 더한 값이다', () => {
    expect(결과(재료({ status: 'STOPPED', stage: '케이스를 만드는 중', result: 운영모양(), took_sec: 3600, runs: 2 }), false, null)).toMatchObject({
      held: null, stoppedAt: '케이스를 만드는 중', tookSec: 3600, runs: 2,
      pass: null, fail: null, specDiffers: null, heldFail: null, heldNoAuto: null, heldOut: null, reqsPassed: null, reqsMissing: 26,
    });
    expect(결과(재료({ status: 'FAILED', result: 운영모양() }), false, null)).toMatchObject({ stoppedAt: '준비', pass: null, heldOut: null });
    expect(결과(재료({ result: { cases: [] } }), false, null)).toMatchObject({ casesMade: 0, pass: null, specDiffers: null, heldFail: null });
    expect(결과(재료({ status: 'STOPPED', started_at: null, took_sec: null, runs: 0 }), false, null)).toMatchObject({ stoppedAt: '', tookSec: null, runs: 0 });
    expect(결과(재료({ status: 'RUNNING' }), false, null)).toBeNull();
  });

  it('케이스 수정은 만든 수 대신 완료했을 때 수정한 수를 센다', () => {
    const 고칠것 = [{ tcId: 번호(1) }, { tcId: 번호(2) }];
    expect(결과(재료({ result: {} }), true, 고칠것)).toMatchObject({ casesMade: null, casesFixed: 2 });
    expect(결과(재료({ status: 'STOPPED', result: {} }), true, 고칠것)).toMatchObject({ casesMade: null, casesFixed: null });
  });
});
