// 표준 기획서 새 버전 짓기 규칙 — 번호 · checkSince · byPerson · 옮기기 합치기 · 반영 안 됨 (도메인/작성 §7 「표준 기획서 통로」)

import type { PrdItem } from '@platform/kit';
import { describe, expect, it } from 'vitest';

import { 실행본것가리기 } from './observed.js';
import { 반영안됨, 사람판, 옮기기판, 판같나, 확인필요, 화면번호들, 화면이맞음건인가, 항목검사, type 들어온항목 } from './rules.js';

const 근거 = [{ from: '기획서.docx', ref: 'REQ-1', quote: '비밀번호는 8자 이상' }];
const 항목 = (reqId: string, 덧: Partial<PrdItem> = {}): PrdItem => ({
  reqId,
  feature: '회원가입',
  text: `${reqId} 요구`,
  basis: 근거,
  status: 'CONFIRMED',
  ...덧,
});
const 새것 = (덧: Partial<들어온항목> = {}): 들어온항목 => ({
  feature: '회원가입',
  text: '새 요구',
  basis: 근거,
  status: 'CONFIRMED',
  ...덧,
});
const 시각 = '2026-10-10T00:00:00.000Z';

describe('항목검사', () => {
  it('맞는 항목은 사람 칸만 남기고 서버 표시는 버린다', () => {
    const r = 항목검사([{ ...항목('MKT-REQ-001'), checkSince: '아무거나', byPerson: true }], 'MKT');
    expect(r).toEqual({ items: [{ reqId: 'MKT-REQ-001', feature: '회원가입', text: 'MKT-REQ-001 요구', basis: 근거, status: 'CONFIRMED' }] });
  });

  it('남의 접두사 · 겹친 번호 · 빈 근거 · 긴 문장은 어느 자리인지 짚어 거절한다', () => {
    expect(항목검사([항목('CDY-REQ-001')], 'MKT')).toEqual({ error: 'BAD_PRD', detail: '0.reqId' });
    expect(항목검사([항목('MKT-REQ-001'), 항목('MKT-REQ-001')], 'MKT')).toEqual({ error: 'BAD_PRD', detail: '1.reqId' });
    expect(항목검사([{ ...항목('MKT-REQ-001'), basis: [] }], 'MKT')).toEqual({ error: 'BAD_PRD', detail: '0.basis' });
    expect(항목검사([{ ...항목('MKT-REQ-001'), text: '가'.repeat(1001) }], 'MKT')).toEqual({ error: 'BAD_PRD', detail: '0.text' });
    expect(항목검사([{ ...항목('MKT-REQ-001'), basis: [{ from: '화면', quote: '' }] }], 'MKT')).toEqual({
      error: 'BAD_PRD',
      detail: '0.basis.0',
    });
  });

  it('게임 화면 근거의 화면 이름은 지키고, 비었거나 200자를 넘으면 그 근거를 짚어 거절한다', () => {
    const 게임근거 = [{ from: '화면', ref: 'game:MainMenu/MainMenu UI Canvas/GuideBook', place: '메인 메뉴 › 게임 가이드', quote: '상단 탭 7개' }];
    expect(항목검사([항목('MKT-REQ-001', { basis: 게임근거 })], 'MKT')).toMatchObject({ items: [{ basis: 게임근거 }] });
    expect(항목검사([항목('MKT-REQ-001', { basis: [{ ...게임근거[0]!, place: ' ' }] })], 'MKT')).toEqual({ error: 'BAD_PRD', detail: '0.basis.0' });
    expect(항목검사([항목('MKT-REQ-001', { basis: [{ ...게임근거[0]!, place: '가'.repeat(201) }] })], 'MKT')).toEqual({ error: 'BAD_PRD', detail: '0.basis.0' });
  });

  it('화면 이름은 게임 화면 근거에만 받는다 — 문서 · 웹 화면 · 주소 없는 근거에 달면 거절한다', () => {
    for (const 근거하나 of [
      { from: '기획서.docx', ref: 'REQ-1', place: '메인', quote: '원본' },
      { from: '화면', ref: '/join', place: '가입', quote: '2자 이상' },
      { from: '화면', place: '스테이지', quote: '깬다' },
    ]) {
      expect(항목검사([항목('MKT-REQ-001', { basis: [근거하나] })], 'MKT')).toEqual({ error: 'BAD_PRD', detail: '0.basis.0' });
    }
  });

  it('reqId 가 null 이면 새 항목이다', () => {
    expect(항목검사([{ ...새것(), reqId: null }], 'MKT')).toEqual({ items: [새것()] });
  });

  it('999 개를 넘으면 PRD_FULL', () => {
    expect(항목검사(Array.from({ length: 1000 }, () => 새것()), 'MKT')).toEqual({ error: 'PRD_FULL', detail: '1000' });
  });
});

describe('현재 동작 칸', () => {
  const 본것 = { text: '혼자 던전에서 레벨 1 탱커가 임프에게 받은 피해 6', proposal: '혼자일 때 임프 피해는 6 이다', where: 'EXPLORE' as const, build: '23', count: 2 };
  const 확인 = (덧: Partial<PrdItem> = {}) => 항목('MKT-REQ-001', { status: 'NEEDS_CHECK', ...덧 });

  it('맞는 칸은 받고, 어디서 · 횟수 · 글이 틀리면 그 자리를 짚어 거절한다', () => {
    expect(항목검사([확인({ observed: { ...본것, where: 412 } })], 'MKT')).toMatchObject({ items: [{ observed: { ...본것, where: 412 } }] });
    expect(항목검사([확인({ observed: { ...본것, build: null } })], 'MKT')).toMatchObject({ items: [{ observed: { build: null } }] });
    for (const where of ['APP_EXPLORE', 'APP_STRINGS', 'APP_TRIAL'] as const) {
      expect(항목검사([확인({ observed: { ...본것, where } })], 'MKT')).toMatchObject({ items: [{ observed: { where } }] });
    }
    for (const 틀림 of [{ where: 0 }, { where: 'RUN' }, { where: 'APP' }, { count: 0 }, { proposal: '' }, { text: '가'.repeat(1001) }, { build: '' }]) {
      expect(항목검사([{ ...확인(), observed: { ...본것, ...틀림 } }], 'MKT')).toEqual({ error: 'BAD_PRD', detail: '0.observed' });
    }
  });

  it('사람 편집이 칸을 안 보내면 확인 필요인 동안 이전 버전 것을 물려받고, 확정하면 뗀다', () => {
    const 앞 = { version: 1, items: [{ ...확인({ observed: 본것 }), checkSince: 시각 }], lastNo: 1 };
    const 그대로 = 사람판(앞, [확인()], 'MKT', 시각);
    expect('error' in 그대로 ? null : 그대로.items[0]?.observed).toEqual(본것);
    const 확정 = 사람판(앞, [항목('MKT-REQ-001', { observed: 본것 })], 'MKT', 시각);
    expect('error' in 확정 ? null : 확정.items[0]).not.toHaveProperty('observed');
  });

  it('사람이 문장을 고치면 옛 현재 동작을 물려받지 않고, 옮기기가 칸을 빼고 보내면 지운다', () => {
    const 앞 = { version: 1, items: [{ ...확인({ observed: 본것 }), checkSince: 시각 }], lastNo: 1 };
    const 고침 = 사람판(앞, [확인({ text: '고친 문장' })], 'MKT', 시각);
    expect('error' in 고침 ? null : 고침.items[0]).not.toHaveProperty('observed');
    const 뺌 = 옮기기판(앞, 앞, [확인()], 'MKT', 시각);
    expect('error' in 뺌 ? null : 뺌.items[0]).not.toHaveProperty('observed');
  });

  it('실행에서 본 현재 동작은 실행을 못 보는 사람에게 가린다 — 탐색 플레이 · 앱 작성에서 본 것은 그대로', () => {
    const 앱 = { ...본것, where: 'APP_STRINGS' as const };
    const 판 = [확인({ observed: { ...본것, where: 412 } }), 항목('MKT-REQ-002', { status: 'NEEDS_CHECK', observed: 본것 }), 항목('MKT-REQ-003', { status: 'NEEDS_CHECK', observed: 앱 })];
    expect(실행본것가리기(판, true)).toBe(판);
    expect(실행본것가리기(판, false).map((x) => x.observed)).toEqual([undefined, 본것, 앱]);
  });

  it('옮기기가 보낸 새 현재 동작은 앞 것을 덮는다', () => {
    const 앞 = { version: 1, items: [{ ...확인({ observed: 본것 }), checkSince: 시각 }], lastNo: 1 };
    const 새것값 = { ...본것, count: 3, build: '24' };
    const r = 옮기기판(앞, 앞, [확인({ observed: 새것값 })], 'MKT', 시각);
    expect('error' in r ? null : r.items[0]?.observed).toEqual(새것값);
  });
});

describe('확인 필요 이유 칸', () => {
  const 이유 = '기획서는 다른 계정 번호로 바꿔 제출할 때를 적지 않았어요. 다른 번호로 제출하는 것은 확인하지 못했어요';
  const 확인 = (덧: Partial<PrdItem> = {}) => 항목('MKT-REQ-001', { status: 'NEEDS_CHECK', ...덧 });

  it('1,000자까지 받고 null 은 없는 것으로 본다. 빈 글 · 글이 아닌 값 · 넘는 글은 그 자리를 짚어 거절한다', () => {
    expect(항목검사([확인({ checkReason: 이유 })], 'MKT')).toMatchObject({ items: [{ checkReason: 이유 }] });
    expect(항목검사([확인({ checkReason: '가'.repeat(1000) })], 'MKT')).toMatchObject({ items: [{ checkReason: '가'.repeat(1000) }] });
    expect(항목검사([{ ...확인(), checkReason: null }], 'MKT')).toEqual({ items: [확인()] });
    for (const 틀림 of ['', '  ', 3, '가'.repeat(1001)]) {
      expect(항목검사([{ ...확인(), checkReason: 틀림 }], 'MKT')).toEqual({ error: 'BAD_PRD', detail: '0.checkReason' });
    }
  });

  it('사람 편집이 칸을 안 보내면 확인 필요인 동안 이전 버전 것을 물려받고, 확정하거나 문장을 고치면 뗀다', () => {
    const 앞 = { version: 1, items: [{ ...확인({ checkReason: 이유 }), checkSince: 시각 }], lastNo: 1 };
    const 그대로 = 사람판(앞, [확인()], 'MKT', 시각);
    expect('error' in 그대로 ? null : 그대로.items[0]?.checkReason).toBe(이유);
    const 확정 = 사람판(앞, [항목('MKT-REQ-001', { checkReason: 이유 })], 'MKT', 시각);
    expect('error' in 확정 ? null : 확정.items[0]).not.toHaveProperty('checkReason');
    const 고침 = 사람판(앞, [확인({ text: '고친 문장' })], 'MKT', 시각);
    expect('error' in 고침 ? null : 고침.items[0]).not.toHaveProperty('checkReason');
  });

  it('옮기기는 보낸 것만 쓴다. 새 이유는 앞 것을 덮고, 빼고 보내면 지운다', () => {
    const 앞 = { version: 1, items: [{ ...확인({ checkReason: 이유 }), checkSince: 시각 }], lastNo: 1 };
    const 새이유 = '화면에서 두 번 해 봤지만 다른 번호 제출은 확인하지 못했어요';
    const 덮음 = 옮기기판(앞, 앞, [확인({ checkReason: 새이유 })], 'MKT', 시각);
    expect('error' in 덮음 ? null : 덮음.items[0]?.checkReason).toBe(새이유);
    const 뺌 = 옮기기판(앞, 앞, [확인()], 'MKT', 시각);
    expect('error' in 뺌 ? null : 뺌.items[0]).not.toHaveProperty('checkReason');
  });

  it('이유만 달라도 다른 버전이다', () => {
    expect(판같나([확인({ checkReason: 이유 })], [확인({ checkReason: 이유 })])).toBe(true);
    expect(판같나([확인({ checkReason: 이유 })], [확인()])).toBe(false);
  });
});

describe('사람판', () => {
  const 앞 = { version: 3, lastNo: 5, items: [항목('MKT-REQ-001'), 항목('MKT-REQ-004', { status: 'NEEDS_CHECK', checkSince: '2026-10-01T00:00:00.000Z' })] };

  it('새 항목은 지운 번호를 건너뛰고 last_no 다음 번호를 받는다', () => {
    const r = 사람판(앞, [새것(), 항목('MKT-REQ-001')], 'MKT', 시각);
    expect(r).toMatchObject({ lastNo: 6, items: [{ reqId: 'MKT-REQ-001' }, { reqId: 'MKT-REQ-006', byPerson: true }] });
  });

  it('사람이 저장해도 BTS 이슈 꼬리표(fromIssues)는 남는다 — 롤백이 그 꼬리표로 되돌린다', () => {
    const 꼬리 = { version: 3, lastNo: 5, items: [항목('MKT-REQ-001', { fromIssues: ['DM-12'] })] };
    expect(사람판(꼬리, [항목('MKT-REQ-001', { text: '고친 문장' })], 'MKT', 시각)).toMatchObject({ items: [{ reqId: 'MKT-REQ-001', text: '고친 문장', fromIssues: ['DM-12'] }] });
  });

  it('되돌리기는 되돌리는 판의 꼬리표를 쓴다 — 초안 전 판으로 되돌린 항목에 지금 꼬리표가 남지 않는다', () => {
    const 꼬리 = { version: 3, lastNo: 5, items: [항목('MKT-REQ-001', { fromIssues: ['DM-12'] })] };
    const r = 사람판(꼬리, [항목('MKT-REQ-001'), 항목('MKT-REQ-002', { fromIssues: ['DM-3'] })], 'MKT', 시각, new Set(['MKT-REQ-001', 'MKT-REQ-002']), true);
    if ('error' in r) throw new Error(r.detail);
    expect(r.items.map((x) => [x.reqId, x.fromIssues ?? null])).toEqual([['MKT-REQ-001', null], ['MKT-REQ-002', ['DM-3']]]);
  });

  it('현재 버전에 없는 번호는 PRD_REUSED — 되돌리기의 옛 번호만 받는다', () => {
    expect(사람판(앞, [항목('MKT-REQ-002')], 'MKT', 시각)).toEqual({ error: 'PRD_REUSED', detail: 'MKT-REQ-002' });
    expect(사람판(앞, [항목('MKT-REQ-002')], 'MKT', 시각, new Set(['MKT-REQ-002']))).toMatchObject({
      items: [{ reqId: 'MKT-REQ-002', byPerson: true }],
    });
  });

  it('999 를 넘는 번호는 주지 않는다', () => {
    expect(사람판({ ...앞, lastNo: 999 }, [새것()], 'MKT', 시각)).toEqual({ error: 'PRD_FULL', detail: '1000' });
  });

  it('바꾼 항목에만 byPerson 을 달고 안 바꾼 항목은 이전 버전 값을 물려준다', () => {
    const 고친앞 = { ...앞, items: [항목('MKT-REQ-001', { byPerson: true }), 항목('MKT-REQ-003')] };
    const r = 사람판(고친앞, [항목('MKT-REQ-001'), 항목('MKT-REQ-003', { text: '고침' })], 'MKT', 시각);
    expect(r).toMatchObject({ items: [{ byPerson: true }, { text: '고침', byPerson: true }] });
    const 그대로 = 사람판({ ...앞, items: [항목('MKT-REQ-003')] }, [항목('MKT-REQ-003')], 'MKT', 시각);
    expect(그대로).toEqual({ lastNo: 5, items: [항목('MKT-REQ-003')] });
  });

  it('근거 키 차례만 다른 것은 바꾼 것이 아니다 — DB 가 키 차례를 바꿔 돌려준다', () => {
    const 디비것 = 항목('MKT-REQ-003', { basis: [{ ref: 'REQ-1', from: '기획서.docx', quote: '비밀번호는 8자 이상' }] });
    const r = 사람판({ ...앞, items: [디비것] }, [항목('MKT-REQ-003')], 'MKT', 시각);
    expect('error' in r ? null : r.items[0]).not.toHaveProperty('byPerson');
  });

  it('근거의 화면 이름만 바뀌어도 바꾼 것이다', () => {
    const 이름만 = 항목('MKT-REQ-003', { basis: [{ ...근거[0]!, place: '회원가입' }] });
    const r = 사람판({ ...앞, items: [항목('MKT-REQ-003')] }, [이름만], 'MKT', 시각);
    expect('error' in r ? null : r.items[0]).toMatchObject({ byPerson: true });
  });

  it('checkSince — 확인 필요로 바뀌면 이번 시각, 계속 확인 필요면 이전 버전 값, 확정이면 없다', () => {
    const r = 사람판(
      앞,
      [항목('MKT-REQ-001', { status: 'NEEDS_CHECK' }), 항목('MKT-REQ-004', { status: 'NEEDS_CHECK', text: '고침' })],
      'MKT',
      시각,
    );
    expect(r).toMatchObject({
      items: [{ checkSince: 시각 }, { checkSince: '2026-10-01T00:00:00.000Z' }],
    });
    const 확정 = 사람판(앞, [항목('MKT-REQ-004')], 'MKT', 시각);
    expect('error' in 확정 ? null : 확정.items[0]).not.toHaveProperty('checkSince');
  });
});

describe('옮기기판', () => {
  const 받은판 = { version: 1, lastNo: 3, items: [항목('MKT-REQ-001'), 항목('MKT-REQ-002'), 항목('MKT-REQ-003')] };

  it('사람이 고친 항목은 사람 것을 남기고 문서와 다르면 번호를 돌려준다', () => {
    const 지금판 = { ...받은판, version: 2, items: [항목('MKT-REQ-001', { text: '사람 고침', byPerson: true as const }), 항목('MKT-REQ-002'), 항목('MKT-REQ-003')] };
    const r = 옮기기판(받은판, 지금판, [항목('MKT-REQ-001', { text: '문서 고침' }), 항목('MKT-REQ-002', { text: '문서 고침' }), 항목('MKT-REQ-003')], 'MKT', 시각);
    expect(r).toMatchObject({
      keptByPerson: ['MKT-REQ-001'],
      items: [{ text: '사람 고침', byPerson: true }, { text: '문서 고침' }, { reqId: 'MKT-REQ-003' }],
    });
    expect('error' in r ? null : r.items[1]).not.toHaveProperty('byPerson');
  });

  it('받은 버전 뒤에 사람이 지운 번호는 되살리지 않고, 사람이 더한 항목은 남긴다', () => {
    const 지금판 = { version: 2, lastNo: 4, items: [항목('MKT-REQ-001'), 항목('MKT-REQ-004', { byPerson: true as const })] };
    const r = 옮기기판(받은판, 지금판, [항목('MKT-REQ-001'), 항목('MKT-REQ-002'), 새것()], 'MKT', 시각);
    expect(r).toMatchObject({
      lastNo: 5,
      keptByPerson: ['MKT-REQ-002'],
      items: [{ reqId: 'MKT-REQ-001' }, { reqId: 'MKT-REQ-004', byPerson: true }, { reqId: 'MKT-REQ-005' }],
    });
  });

  it('문서에서 빠졌어도 사람이 고친 항목은 남기고 알린다. 지어낸 번호는 PRD_REUSED', () => {
    const 지금판 = { ...받은판, items: [항목('MKT-REQ-001', { byPerson: true as const }), 항목('MKT-REQ-002')] };
    expect(옮기기판(받은판, 지금판, [], 'MKT', 시각)).toMatchObject({
      keptByPerson: ['MKT-REQ-001'],
      items: [{ reqId: 'MKT-REQ-001' }],
    });
    expect(옮기기판(받은판, 받은판, [항목('MKT-REQ-009')], 'MKT', 시각)).toEqual({ error: 'PRD_REUSED', detail: 'MKT-REQ-009' });
  });

  it('빈칸 자국이 남은 사람 확정 문장에 빈칸만 채운 문서 문장이 오면 문서 것을 쓰고 byPerson 을 뗀다. 다른 글자도 바뀐 문장과 빈칸 없는 사람 문장은 남긴다', () => {
    const 지금판 = {
      ...받은판,
      version: 2,
      items: [
        항목('MKT-REQ-001', { text: '카드 위에 “ 님이 부스트했습니다” 줄이 보인다', byPerson: true as const }),
        항목('MKT-REQ-002', { text: '구매하면 “ 1개 구매” 알림이 뜬다', byPerson: true as const }),
        항목('MKT-REQ-003', { text: '사람 고침', byPerson: true as const }),
      ],
    };
    const r = 옮기기판(
      받은판,
      지금판,
      [
        항목('MKT-REQ-001', { text: '카드 위에 “<이름> 님이 부스트했습니다” 줄이 보인다' }),
        항목('MKT-REQ-002', { text: '구매하면 “녹슨 단검 1개 구매” 알림이 두 번 뜬다' }),
        항목('MKT-REQ-003', { text: '문서 고침' }),
      ],
      'MKT',
      시각,
    );
    expect(r).toMatchObject({
      keptByPerson: ['MKT-REQ-002', 'MKT-REQ-003'],
      items: [
        { reqId: 'MKT-REQ-001', text: '카드 위에 “<이름> 님이 부스트했습니다” 줄이 보인다' },
        { reqId: 'MKT-REQ-002', text: '구매하면 “ 1개 구매” 알림이 뜬다', byPerson: true },
        { reqId: 'MKT-REQ-003', text: '사람 고침', byPerson: true },
      ],
    });
    expect('error' in r ? null : r.items).toHaveLength(3);
    expect('error' in r ? null : r.items[0]).not.toHaveProperty('byPerson');
  });

  it('빈칸만 채운 문서 문장이어도 사람이 기능 묶음이나 상태를 문서와 다르게 정했으면 사람 것을 남기고 keptByPerson 으로 알린다', () => {
    const 지금판 = {
      ...받은판,
      version: 2,
      items: [
        항목('MKT-REQ-001', { feature: '알림', text: '카드 위에 “ 님이 부스트했습니다” 줄이 보인다', byPerson: true as const }),
        항목('MKT-REQ-002', { text: '구매하면 “ 1개 구매” 알림이 뜬다', status: 'CONFIRMED', byPerson: true as const }),
      ],
    };
    const r = 옮기기판(
      받은판,
      지금판,
      [
        항목('MKT-REQ-001', { text: '카드 위에 “<이름> 님이 부스트했습니다” 줄이 보인다' }),
        항목('MKT-REQ-002', { text: '구매하면 “녹슨 단검 1개 구매” 알림이 뜬다', status: 'NEEDS_CHECK' }),
      ],
      'MKT',
      시각,
    );
    expect(r).toMatchObject({
      keptByPerson: ['MKT-REQ-001', 'MKT-REQ-002'],
      items: [
        { reqId: 'MKT-REQ-001', feature: '알림', text: '카드 위에 “ 님이 부스트했습니다” 줄이 보인다', byPerson: true },
        { reqId: 'MKT-REQ-002', text: '구매하면 “ 1개 구매” 알림이 뜬다', status: 'CONFIRMED', byPerson: true },
      ],
    });
  });

  it('표준 기획서가 없으면 전부 새 번호다', () => {
    expect(옮기기판(null, null, [새것(), 새것({ status: 'NEEDS_CHECK' })], 'MKT', 시각)).toMatchObject({
      lastNo: 2,
      keptByPerson: [],
      items: [{ reqId: 'MKT-REQ-001' }, { reqId: 'MKT-REQ-002', checkSince: 시각 }],
    });
  });

  it('화면이 맞음 번호는 사람이 고친 항목이어도 덮어 확정 · byPerson 으로 쓰고, 안 바뀐 번호는 현재 버전 그대로다 — keptByPerson 에 안 넣는다', () => {
    const 화면근거 = [{ from: '화면', ref: '/join', quote: '실행 RUN 42 실패 — 사람이 화면이 맞다고 판정' }];
    const 확인중 = 항목('MKT-REQ-002', { status: 'NEEDS_CHECK', checkSince: '2026-10-01T00:00:00.000Z' });
    const 지금판 = { ...받은판, version: 2, items: [항목('MKT-REQ-001', { text: '사람 고침', byPerson: true as const }), 확인중, 항목('MKT-REQ-003', { text: '사람 고침', byPerson: true as const })] };
    const 보냄 = [
      항목('MKT-REQ-001', { text: '화면대로', basis: 화면근거, status: 'NEEDS_CHECK' }),
      { ...확인중, status: 'CONFIRMED' as const },
      항목('MKT-REQ-003', { text: '문서 고침' }),
    ];
    const r = 옮기기판(받은판, 지금판, 보냄, 'MKT', 시각, new Set(['MKT-REQ-001', 'MKT-REQ-002']));
    expect(r).toEqual({
      lastNo: 3,
      keptByPerson: ['MKT-REQ-003'],
      items: [
        { reqId: 'MKT-REQ-001', feature: '회원가입', text: '화면대로', basis: 화면근거, status: 'CONFIRMED', byPerson: true },
        확인중,
        지금판.items[2],
      ],
    });
  });

  it('화면이 맞음 번호라도 받은 버전 그대로 온 항목은 에이전트가 안 고친 것이다 — 그 사이 사람이 고친 지금 것을 남긴다', () => {
    const 지금판 = { ...받은판, version: 2, items: [항목('MKT-REQ-001'), 항목('MKT-REQ-002', { text: '그 사이 사람 고침', byPerson: true as const }), 항목('MKT-REQ-003')] };
    const r = 옮기기판(받은판, 지금판, 받은판.items, 'MKT', 시각, new Set(['MKT-REQ-001', 'MKT-REQ-002']));
    expect(r).toMatchObject({ keptByPerson: [], items: 지금판.items });
  });

  it('화면이 맞음 번호는 요청 params.screenRight.reqIds 에서 읽는다', () => {
    expect(화면번호들({ prdApply: true, screenRight: { runId: 1, tcId: 'MKT-FN-001', env: 'qa', reqIds: ['MKT-REQ-001', 2] } })).toEqual(new Map([['MKT-REQ-001', 'MKT-FN-001']]));
    expect(화면번호들({ prdApply: true })).toEqual(new Map());
  });

  it('screenRight 가 목록이면 모든 칸의 번호를 합치고 번호마다 먼저 실린 칸의 케이스를 단다 (PRD-F9-20 · WEB-F6-04)', () => {
    const 칸 = (tcId: string, reqIds: unknown[]) => ({ runId: 1, tcId, env: 'qa', reqIds, byName: '검사', at: '2026-10-13T00:00:00.000Z' });
    expect(화면번호들({ prdApply: true, screenRight: [칸('MKT-FN-001', ['MKT-REQ-001', 2]), 칸('MKT-FN-002', ['MKT-REQ-003', 'MKT-REQ-001'])] })).toEqual(
      new Map([['MKT-REQ-001', 'MKT-FN-001'], ['MKT-REQ-003', 'MKT-FN-002']]),
    );
  });

  it('테스트 수정 묶음(testFix.issues)이면 케이스마다 실린 요구사항 번호도 사람 판정으로 읽는다 — 이전 버전 · 게임 자동 수정은 번호가 없다 (도메인/BTS "테스트 수정 묶음" 3 · 8)', () => {
    const 묶음 = {
      issues: [{ issueKey: 'MKT-1', from: 'SCREEN_RIGHT', note: '' }],
      cases: [
        { issueKey: 'MKT-1', runId: 1, tcId: 'MKT-FN-001', env: 'qa', reqIds: ['MKT-REQ-001'] },
        { issueKey: 'MKT-1', runId: 1, tcId: 'MKT-FN-002', env: 'qa', reqIds: ['MKT-REQ-002', 'MKT-REQ-001'] },
      ],
    };
    expect(화면번호들({ prdApply: true, testFix: 묶음 })).toEqual(new Map([['MKT-REQ-001', 'MKT-FN-001'], ['MKT-REQ-002', 'MKT-FN-002']]));
    expect(화면번호들({ prdApply: true, testFix: { issueKey: 'MKT-1', cases: [{ runId: 1, tcId: 'MKT-FN-001', env: 'qa', reqIds: ['MKT-REQ-001'] }], note: '' } })).toEqual(new Map());
  });
});

describe('반영안됨 · 확인필요', () => {
  it('요구 문장이 바뀐 것 · 더한 것 · 지운 것만 센다. 상태만 바뀐 것은 안 센다', () => {
    const 기준 = [항목('MKT-REQ-001'), 항목('MKT-REQ-002'), 항목('MKT-REQ-003')];
    const 지금 = [항목('MKT-REQ-001', { status: 'NEEDS_CHECK' }), 항목('MKT-REQ-002', { text: '고침' }), 항목('MKT-REQ-004')];
    expect(반영안됨(기준, 지금)).toEqual({ changed: ['MKT-REQ-002'], added: ['MKT-REQ-004'], removed: ['MKT-REQ-003'] });
    expect(반영안됨(null, 지금).added).toHaveLength(3);
  });

  it('확인 필요 수와 가장 오래된 시각', () => {
    const items = [
      항목('MKT-REQ-001', { status: 'NEEDS_CHECK', checkSince: '2026-10-05T00:00:00.000Z' }),
      항목('MKT-REQ-002', { status: 'NEEDS_CHECK', checkSince: '2026-10-02T00:00:00.000Z' }),
      항목('MKT-REQ-003'),
    ];
    expect(확인필요(items)).toEqual({ count: 2, oldestSince: '2026-10-02T00:00:00.000Z' });
    expect(확인필요([])).toEqual({ count: 0, oldestSince: null });
  });
});

describe('화면이맞음건인가', () => {
  it('화면이 맞음 칸 · BTS 테스트 고침 칸에 실린 실행 · 케이스만 — 실패 trace 를 받을 수 있는 짝', () => {
    const params = {
      screenRight: [{ runId: 1, tcId: 'MKT-FN-001', env: 'qa', reqIds: [] }],
      testFix: { issueKey: 'DM-1', cases: [{ runId: 2, tcId: 'MKT-FN-002', env: 'qa' }], note: '' },
    };
    expect(화면이맞음건인가(params, 1, 'MKT-FN-001')).toBe(true);
    expect(화면이맞음건인가(params, 2, 'MKT-FN-002')).toBe(true);
    expect(화면이맞음건인가(params, 2, 'MKT-FN-001')).toBe(false);
    expect(화면이맞음건인가({ testFix: 'DM-1' }, 2, 'MKT-FN-002')).toBe(false);
  });
});
