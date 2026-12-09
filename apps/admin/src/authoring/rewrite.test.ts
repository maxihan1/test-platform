// 기획서대로 다시 쓰기 나누기 · 제외 단위 테스트 (도메인/작성-케이스 "★ 기획서대로 다시 쓰기")
import { describe, expect, it } from 'vitest';

import { type 다시쓸후보, 다시쓰기나누기, 행의다시쓰기 } from './rewrite.js';

const 요구 = { reqId: 'MDA-REQ-1', axis: '정상', text: '글을 올리면 목록 맨 위에 보인다', status: 'CONFIRMED' };
const 후보 = (tcId: string, 덧: Partial<다시쓸후보> = {}): 다시쓸후보 => ({ tcId, name: `${tcId} 이름`, active: true, procId: null, procName: null, reqs: [요구], ...덧 });

describe('다시쓰기나누기', () => {
  it('103건 가운데 비활성 · 요구사항 없음 · 확인 필요를 빼고 프로시저를 나누지 않고 50건 이하로 고르게 나눈다', () => {
    const 후보들: 다시쓸후보[] = [];
    // 프로시저 23개 × 4건 = 92건
    for (let p = 1; p <= 23; p += 1) for (let i = 1; i <= 4; i += 1) 후보들.push(후보(`MDA-FN-P${String(p)}-00${String(i)}`, { procId: `MDA-TP-${String(p)}`, procName: `프로시저 ${String(p)}` }));
    후보들.push(후보('MDA-FN-X-001', { active: false }), 후보('MDA-FN-X-002', { active: false }));
    후보들.push(후보('MDA-FN-X-003', { reqs: [] }));
    for (let i = 1; i <= 8; i += 1) 후보들.push(후보(`MDA-FN-Y-00${String(i)}`, { reqs: [요구, { ...요구, reqId: 'MDA-REQ-2', status: 'NEEDS_CHECK' }] }));
    expect(후보들).toHaveLength(103);

    const r = 다시쓰기나누기(후보들, [], new Map());

    expect(r.excluded.inactive).toEqual(['MDA-FN-X-001', 'MDA-FN-X-002']);
    expect(r.excluded.noReq).toEqual(['MDA-FN-X-003']);
    expect(r.excluded.changed).toEqual([]);
    expect(r.excluded.unconfirmed).toHaveLength(8);
    expect(r.requests.map((x) => x.cases.length)).toEqual([48, 44]);
    expect(r.requests.every((x) => x.id === null && x.cases.length <= 50)).toBe(true);
    for (let p = 1; p <= 23; p += 1) {
      const 든요청 = r.requests.filter((x) => x.cases.some((c) => c.procId === `MDA-TP-${String(p)}`));
      expect(든요청).toHaveLength(1);
    }
  });

  it('연결된 요구사항이 기준 버전과 현재 버전에서 다르면 반영을 기다리는 케이스로 뺀다', () => {
    const r = 다시쓰기나누기([후보('MDA-FN-A-001', { changed: true }), 후보('MDA-FN-A-002')], [], new Map());
    expect(r.excluded.changed).toEqual(['MDA-FN-A-001']);
    expect(r.requests.map((x) => x.cases.map((c) => c.tcId))).toEqual([['MDA-FN-A-002']]);
  });

  it('현재 버전에 없는 요구사항 번호만 연결된 케이스는 따를 문장이 없어 뺀다', () => {
    const r = 다시쓰기나누기([후보('MDA-FN-A-001', { reqs: [{ ...요구, text: null }] })], [], new Map());
    expect(r.excluded.noReq).toEqual(['MDA-FN-A-001']);
    expect(r.requests).toEqual([]);
  });

  it('같은 프로시저의 다른 케이스를 쥔 열린 요청이 있으면 그 프로시저의 고른 케이스를 모두 빼고 요청 번호를 준다', () => {
    const r = 다시쓰기나누기(
      [후보('MDA-FN-A-001', { procId: 'MDA-TP-1' }), 후보('MDA-FN-A-002', { procId: 'MDA-TP-1' }), 후보('MDA-FN-B-001')],
      [{ id: 16301, tcIds: ['MDA-FN-A-009'], procIds: [] }],
      new Map([['MDA-TP-1', ['MDA-FN-A-001', 'MDA-FN-A-002', 'MDA-FN-A-009']]]),
    );
    expect(r.excluded.open).toEqual([
      { tcId: 'MDA-FN-A-001', requestId: 16301 },
      { tcId: 'MDA-FN-A-002', requestId: 16301 },
    ]);
    expect(r.requests.map((x) => x.cases.map((c) => c.tcId))).toEqual([['MDA-FN-B-001']]);
  });

  it('프로시저 파일을 고친 열린 작성도 그 프로시저를 쥔 것으로 본다', () => {
    const r = 다시쓰기나누기([후보('MDA-FN-A-001', { procId: 'MDA-TP-1' })], [{ id: 7, tcIds: [], procIds: ['MDA-TP-1'] }], new Map());
    expect(r.excluded.open).toEqual([{ tcId: 'MDA-FN-A-001', requestId: 7 }]);
  });

  it('따를 요구사항 문장만 싣는다', () => {
    const r = 다시쓰기나누기([후보('MDA-FN-A-001', { reqs: [요구, { ...요구, reqId: 'MDA-REQ-9', text: null }] })], [], new Map());
    expect(r.requests[0]!.cases[0]!.reqs).toEqual([{ reqId: 'MDA-REQ-1', axis: '정상', text: 요구.text }]);
  });
});

describe('행의다시쓰기', () => {
  it('specRewrite.cases 를 읽고 없으면 null 이다', () => {
    expect(행의다시쓰기({ specRewrite: { cases: ['A-1', 3], after: [] } })).toEqual(['A-1']);
    expect(행의다시쓰기({ procDelete: { cases: ['A-1'] } })).toBeNull();
  });
});
