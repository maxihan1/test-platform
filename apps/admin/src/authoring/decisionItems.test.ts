// 결정 목록 규칙 — 확인 필요 셋 가르기 · 결정 버전 짓기 · 셈 · API 요약 이름 · 재실행이 물려받는 decision (도메인/작성 §3.6 「★ 결정 목록」)

import type { PrdItem } from '@platform/kit';
import { describe, expect, it } from 'vitest';

import { API요약이름, 결정수세기, 결정판, 바뀐요구펴기, 요약이름들, 확인갈래, type 결정항목 } from './decisionItems.js';
import { 물려받을값 } from './params.js';

const 항목 = (reqId: string, text: string, 근거: [string, string][], status: PrdItem['status'] = 'NEEDS_CHECK'): PrdItem => ({
  reqId,
  feature: '주문',
  text,
  basis: 근거.map(([from, quote]) => ({ from, quote })),
  status,
  ...(status === 'NEEDS_CHECK' ? { checkSince: '2026-10-20T00:00:00.000Z' } : {}),
});

describe('확인갈래', () => {
  it('근거가 모두 화면이면 화면 기준, 자료 둘이 서로 다르게 적었으면 불일치(근거 차례로 선택지), 그 밖은 기타다. 근거는 종류와 상관없이 근거 차례로 싣는다', () => {
    expect(확인갈래(항목('MK-REQ-001', '쿠폰은 하나만', [['화면', '쿠폰 1장']]), true)).toEqual({ basis: 'SCREEN', options: [{ asset: '화면', quote: '쿠폰 1장' }], observed: null });
    expect(확인갈래(항목('MK-REQ-002', '3만원 이상 무료', [['웹.docx', '3만원 이상 무료'], ['앱.docx', '5만원 이상 무료']]), true)).toEqual({
      basis: 'DOCS',
      options: [{ asset: '웹.docx', quote: '3만원 이상 무료' }, { asset: '앱.docx', quote: '5만원 이상 무료' }],
      observed: null,
    });
    expect(확인갈래(항목('MK-REQ-003', '배송은 빠르게', [['웹.docx', '배송은 빠르게'], ['앱.docx', '배송은 빠르게']]), true)).toEqual({
      basis: 'OTHER',
      options: [{ asset: '웹.docx', quote: '배송은 빠르게' }, { asset: '앱.docx', quote: '배송은 빠르게' }],
      observed: null,
    });
    expect(확인갈래(항목('MK-REQ-004', '배송은 빠르게', [['웹.docx', '배송은 빠르게']]), true)).toEqual({ basis: 'OTHER', options: [{ asset: '웹.docx', quote: '배송은 빠르게' }], observed: null });
  });

  it('현재 동작이 붙으면 다른 종류에 들어도 판정 요청 카드 하나다. 실행에서 본 것은 실행을 못 보는 사람에게 안 싣고 본래 종류로 간다', () => {
    const 탐색 = { text: '혼자 던전에서 레벨 1 탱커가 임프에게 받은 피해 6', proposal: '혼자일 때 임프 피해는 6 이다', where: 'EXPLORE' as const, build: '23', count: 2 };
    const 실행 = { ...탐색, where: 412 };
    expect(확인갈래({ ...항목('ARG-REQ-349', '인원 보정', [['화면', '피해']]), observed: 탐색 }, false)).toEqual({ basis: 'OBSERVED', options: [{ asset: '화면', quote: '피해' }], observed: 탐색 });
    expect(확인갈래({ ...항목('ARG-REQ-349', '인원 보정', [['기획.docx', '피해']]), observed: 실행 }, true)).toEqual({ basis: 'OBSERVED', options: [{ asset: '기획.docx', quote: '피해' }], observed: 실행 });
    expect(확인갈래({ ...항목('ARG-REQ-349', '인원 보정', [['화면', '피해']]), observed: 실행 }, false)).toEqual({ basis: 'SCREEN', options: [{ asset: '화면', quote: '피해' }], observed: null });
    for (const where of ['APP_EXPLORE', 'APP_STRINGS', 'APP_TRIAL'] as const) {
      const 앱 = { ...탐색, where };
      expect(확인갈래({ ...항목('MTA-REQ-041', '글 시각', [['기획.docx', '5 분 전']]), observed: 앱 }, false)).toEqual({ basis: 'OBSERVED', options: [{ asset: '기획.docx', quote: '5 분 전' }], observed: 앱 });
    }
  });
});

describe('결정판', () => {
  const 판 = [항목('MK-REQ-001', '쿠폰은 하나만', [['화면', '쿠폰 1장']]), 항목('MK-REQ-002', '3만원 이상 무료', [['웹.docx', '3만원']]), 항목('MK-REQ-003', '확정된 것', [['웹.docx', '확정']], 'CONFIRMED')];

  it('의도와 같음은 확정만, 문장 변경 · 문구 선택은 문장을 바꿔 확정하고 바뀐 것을 적는다 — 고르지 않은 번호는 그대로다', () => {
    const r = 결정판(판, [
      { reqId: 'MK-REQ-001', pick: 'SAME' },
      { reqId: 'MK-REQ-002', pick: 'PICK', text: '5만원 이상 무료', asset: '앱.docx' },
    ]);
    expect(r?.items[0]).toEqual({ reqId: 'MK-REQ-001', feature: '주문', text: '쿠폰은 하나만', basis: [{ from: '화면', quote: '쿠폰 1장' }], status: 'CONFIRMED', byPerson: true });
    expect(r?.items[1]).toMatchObject({ text: '5만원 이상 무료', status: 'CONFIRMED', byPerson: true });
    expect(r?.items[1]).not.toHaveProperty('checkSince');
    expect(r?.items[2]).toBe(판[2]);
    expect(r?.changes).toEqual([
      { kind: 'CONFIRM', reqId: 'MK-REQ-001', text: null, asset: null, tcId: null },
      { kind: 'PICK', reqId: 'MK-REQ-002', text: '5만원 이상 무료', asset: '앱.docx', tcId: null },
    ]);
    expect(r?.문장바뀜).toBe(true);
  });

  it('지금 문장 그대로 「다름」을 고르면 확정으로 적고 문장은 안 바뀐 것으로 본다', () => {
    const r = 결정판(판, [{ reqId: 'MK-REQ-002', pick: 'EDIT', text: '3만원 이상 무료' }]);
    expect(r?.changes).toEqual([{ kind: 'CONFIRM', reqId: 'MK-REQ-002', text: null, asset: null, tcId: null }]);
    expect(r?.문장바뀜).toBe(false);
  });

  it('문구 선택은 지금 문장과 같은 쪽을 골라도 고른 자료를 남기고, 문장은 안 바뀐 것으로 본다', () => {
    const r = 결정판(판, [{ reqId: 'MK-REQ-002', pick: 'PICK', text: '3만원 이상 무료', asset: '웹.docx' }]);
    expect(r?.changes).toEqual([{ kind: 'PICK', reqId: 'MK-REQ-002', text: '3만원 이상 무료', asset: '웹.docx', tcId: null }]);
    expect(r?.문장바뀜).toBe(false);
  });

  it('판정 요청 카드를 기획서대로 확정해도 · 현재 동작으로 수정해도 현재 동작 칸을 뗀다', () => {
    const 본것 = { text: '받은 피해 6', proposal: '혼자일 때 임프 피해는 6 이다', where: 'EXPLORE' as const, build: null, count: 1 };
    const 카드판 = [{ ...판[1]!, observed: 본것 }, { ...판[0]!, observed: 본것 }];
    const r = 결정판(카드판, [
      { reqId: 'MK-REQ-002', pick: 'SAME' },
      { reqId: 'MK-REQ-001', pick: 'EDIT', text: '혼자일 때 임프 피해는 6 이다' },
    ]);
    expect(r?.items[0]).not.toHaveProperty('observed');
    expect(r?.items[1]).toMatchObject({ text: '혼자일 때 임프 피해는 6 이다', status: 'CONFIRMED' });
    expect(r?.items[1]).not.toHaveProperty('observed');
  });

  it('설명 안 되는 줄의 PRD 수정으로 문장이 바뀌면 현재 동작 칸을 뗀다', () => {
    const 본것 = { text: '받은 피해 6', proposal: '혼자면 피해 6', where: 'EXPLORE' as const, build: null, count: 1 };
    const r = 결정판([{ ...판[0]!, observed: 본것 }], [{ reqId: 'MK-REQ-001', pick: 'NOTE', text: '쿠폰은 둘까지', tcId: 'MK-GS-001' }]);
    expect(r?.items[0]).toMatchObject({ text: '쿠폰은 둘까지', status: 'NEEDS_CHECK' });
    expect(r?.items[0]).not.toHaveProperty('observed');
  });

  it('확정 넷(같음 · 수정 · 문구 선택 · 직접 입력)과 설명 안 되는 줄의 문장 수정은 확인 필요 이유를 뗀다', () => {
    const 이유판 = 판.map((x) => ({ ...x, checkReason: '기획서가 쿠폰 수를 적지 않았어요' }));
    const r = 결정판(이유판, [
      { reqId: 'MK-REQ-001', pick: 'SAME' },
      { reqId: 'MK-REQ-002', pick: 'OWN', text: '4만원 이상 무료' },
    ]);
    expect(r?.items[0]).not.toHaveProperty('checkReason');
    expect(r?.items[1]).not.toHaveProperty('checkReason');
    expect(결정판(이유판, [{ reqId: 'MK-REQ-002', pick: 'EDIT', text: '3만원 이상 무료' }])?.items[1]).not.toHaveProperty('checkReason');
    expect(결정판(이유판, [{ reqId: 'MK-REQ-002', pick: 'PICK', text: '3만원 이상 무료', asset: '웹.docx' }])?.items[1]).not.toHaveProperty('checkReason');
    const 설명 = 결정판(이유판, [{ reqId: 'MK-REQ-001', pick: 'NOTE', text: '쿠폰은 둘까지', tcId: 'MK-GS-001' }]);
    expect(설명?.items[0]).toMatchObject({ text: '쿠폰은 둘까지', status: 'NEEDS_CHECK' });
    expect(설명?.items[0]).not.toHaveProperty('checkReason');
    expect(설명?.items[1]).toHaveProperty('checkReason');
  });

  it('확인 필요가 아닌 번호 · 없는 번호를 고르면 null', () => {
    expect(결정판(판, [{ reqId: 'MK-REQ-003', pick: 'SAME' }])).toBeNull();
    expect(결정판(판, [{ reqId: 'MK-REQ-009', pick: 'SAME' }])).toBeNull();
  });
});

describe('결정수세기', () => {
  const 줄 = (kind: 'CHECK' | 'FAIL' | 'APIS' | 'FIX', picks: 결정항목['picks']) => ({ kind, picks }) as unknown as 결정항목;

  it('고를 수 있는 항목만 세고, 고를 수 있는 실패가 있으면 20건 밖의 실패도 센다', () => {
    expect(결정수세기([줄('CHECK', ['SAME', 'EDIT']), 줄('APIS', []), 줄('FAIL', ['SCREEN'])], 5, true)).toBe(7);
    expect(결정수세기([줄('CHECK', []), 줄('FAIL', [])], 5, true)).toBe(0);
  });

  it('상세에서 할 일 카드는 버튼이 없어도 작성 write 인 사람에게 한 건씩 센다', () => {
    expect(결정수세기([줄('FIX', []), 줄('FIX', []), 줄('CHECK', ['SAME', 'EDIT'])], 0, true)).toBe(3);
    expect(결정수세기([줄('FIX', []), 줄('CHECK', [])], 0, false)).toBe(0);
  });
});

describe('바뀐요구펴기', () => {
  it('바뀜은 두 문장, 새 항목은 옛 문장이 없고 지운 것은 새 문장이 없다', () => {
    const 기준 = [항목('MK-REQ-001', '옛 문장', []), 항목('MK-REQ-002', '지울 것', [])];
    const 지금 = [항목('MK-REQ-001', '새 문장', []), 항목('MK-REQ-003', '더한 것', [])];
    expect(바뀐요구펴기({ changed: ['MK-REQ-001'], added: ['MK-REQ-003'], removed: ['MK-REQ-002'] }, 기준, 지금)).toEqual({
      changed: [{ reqId: 'MK-REQ-001', text: '새 문장', oldText: '옛 문장' }],
      added: [{ reqId: 'MK-REQ-003', text: '더한 것', oldText: null }],
      removed: [{ reqId: 'MK-REQ-002', text: null, oldText: '지울 것' }],
    });
  });
});

describe('API요약이름', () => {
  it('문서의 {…} 마디는 서비스 지도 틀의 :… 마디와 맞고, 요약이 없거나 방식이 다르면 null', () => {
    const 이름들 = 요약이름들({ paths: { '/orders/{id}': { get: { summary: ' 주문 조회 ' }, delete: {} }, '/orders': { post: { summary: '주문하기' } } } });
    expect(이름들).toEqual([{ method: 'GET', path: '/orders/{id}', summary: '주문 조회' }, { method: 'POST', path: '/orders', summary: '주문하기' }]);
    expect(API요약이름(이름들, 'GET', '/orders/:n')).toBe('주문 조회');
    expect(API요약이름(이름들, 'DELETE', '/orders/:n')).toBeNull();
    expect(API요약이름(이름들, 'GET', '/orders/:n/items')).toBeNull();
  });
});

describe('물려받을값 — 결정 진행이 세운 요청', () => {
  it('재실행 · 이어하기는 count 만 물려받고 after 는 비운다', () => {
    const 결정 = { decision: { after: [11, 12], count: 3 } };
    expect(물려받을값({ kind: 'AUTHOR', params: { prdApply: true, ...결정 } }, {})).toEqual({ prdApply: true, decision: { after: [], count: 3 } });
    expect(물려받을값({ kind: 'AUTHOR', params: 결정 }, { x: 1 })).toEqual({ x: 1, decision: { after: [], count: 3 } });
    expect(물려받을값({ kind: 'AUTHOR', params: {} }, { x: 1 })).toEqual({ x: 1 });
    expect(물려받을값({ kind: 'AUTHOR', params: { heldLater: ['X-FN-001'] } }, {})).toEqual({ heldLater: ['X-FN-001'] });
  });

  it('화면 기록을 처음부터 다시 훑는 요청(rescanScreens)은 다시 돌려도 그대로 다시 훑는다 · true 가 아니면 안 물려받는다', () => {
    expect(물려받을값({ kind: 'AUTHOR', params: { rescanScreens: true } }, {})).toEqual({ rescanScreens: true });
    expect(물려받을값({ kind: 'AUTHOR', params: { rescanScreens: 'yes' } }, {})).toEqual({});
  });
});
