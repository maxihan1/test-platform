// @vitest-environment jsdom
// 확인 필요 카드의 이유 줄 · 케이스 줄 · [결함 판정] 겹침 줄과 먼저 볼 질문 묶음 (작성-결정 "이유 줄 · 케이스 줄" · "먼저 볼 질문")
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { AuthoringDecide } from './AuthoringDecide.js';
import { 문구고르기, 의도확인 } from './AuthoringDecideCheck.js';
import { 판정줄 } from './AuthoringDecideVerdict.js';
import type { 결정목록, 결정항목 } from './decideApi.js';

afterEach(cleanup);

type 확인항목 = Extract<결정항목, { kind: 'CHECK' }>;
const 셈 = (더: Partial<NonNullable<확인항목['cases']>>) => ({ total: 1, pass: 0, fail: 0, specDiffers: 0, held: 0, notTested: 0, roots: [], ...더 });
const 확인 = (reqId: string, 더: Partial<확인항목> = {}): 확인항목 => ({
  key: `check:${reqId}`, group: 2, kind: 'CHECK', picks: ['SAME', 'EDIT'], blockedBy: null, reqId, feature: '배너',
  text: `${reqId} 배너가 넘어간다`, checkSince: null, basis: 'OTHER', options: [], observed: null, reason: null, cases: null, ...더,
});
const 손 = { 고른표: new Map(), on고름: () => {}, 편집: new Map<string, string>(), on편집: () => {} };
const 칸들 = (상자: Element) => [...상자.querySelectorAll(':scope > .hint')].map((x) => x.textContent);
const 상자들 = (c: Element) => [...c.querySelectorAll('.decide-box:not(.decide-radio)')];
const 목록 = (items: 결정항목[]): 결정목록 => ({ prdVersion: 3, count: items.length, open: [], items, failMore: 0 });

describe('이유 줄 · 케이스 줄', () => {
  it('요구사항 줄 아래에 왜 묻는지와 커버하는 케이스 결과를 보인다. 0 인 결과는 적지 않고 반영 전 작성은 그 작성 상세로 잇는다', () => {
    const x = 확인('BRMO-REQ-757', {
      reason: '기획서 두 곳이 배너가 넘어가는 시간을 6초와 4초로 다르게 적었어요',
      cases: 셈({ total: 3, pass: 1, specDiffers: 1, held: 1, roots: [16842] }),
    });
    const { container } = render(<의도확인 줄들={[x]} 화면기준={false} 겹침={new Set()} {...손} />);
    expect(칸들(상자들(container)[0]!)).toEqual(['요구사항', '이유', '케이스']);
    expect(screen.getByText('이유').nextElementSibling?.textContent).toBe('기획서 두 곳이 배너가 넘어가는 시간을 6초와 4초로 다르게 적었어요');
    expect(screen.getByText('케이스').nextElementSibling?.textContent).toBe('3건 · Pass 1 · 기획서와 다름 1 · 입력이 필요한 케이스 1 · 반영 전 작성 #16842');
    expect(screen.getByRole('link', { name: '반영 전 작성 #16842' }).getAttribute('href')).toBe('#/authoring/16842');
  });

  it('이유가 없는 이전 항목과 실행을 못 보는 사람에게는 그 줄이 없다. 커버하는 케이스가 없으면 없다고 적는다', () => {
    const { container } = render(<의도확인 줄들={[확인('BRA-REQ-249'), 확인('BRA-REQ-250', { cases: 셈({ total: 0 }) })]} 화면기준={false} 겹침={new Set()} {...손} />);
    const [첫, 둘] = 상자들(container);
    expect(칸들(첫!)).toEqual(['요구사항']);
    expect(within(둘 as HTMLElement).getByText('케이스').nextElementSibling?.textContent).toBe('이 요구사항을 커버하는 케이스가 없습니다');
  });

  it('판정 요청 카드는 기획서 · 출처 · 현재 동작 줄 다음에 이유 줄 · 케이스 줄을 보인다', () => {
    const x = 확인('MDI-REQ-106', {
      basis: 'OBSERVED',
      picks: ['EDIT', 'SAME'],
      options: [{ asset: 'a.docx', quote: '혼자 던전에 들어갈 수 있다' }],
      observed: { text: '혼자 받은 피해 6', proposal: '혼자일 때 피해는 6', where: 'EXPLORE', build: '23', count: 3 },
      reason: '기획서가 혼자일 때 받는 피해를 정하지 않았어요',
      cases: 셈({ total: 2, fail: 1, notTested: 1 }),
    });
    const { container } = render(<판정줄 x={x} 겹침={new Set()} {...손} />);
    expect(칸들(상자들(container)[0]!)).toEqual(['기획서', '출처', '현재 동작', '이유', '케이스']);
    expect(screen.getByText('이유').nextElementSibling?.textContent).toBe('기획서가 혼자일 때 받는 피해를 정하지 않았어요');
    expect(screen.getByText('케이스').nextElementSibling?.textContent).toBe('2건 · Fail 1 · Not tested 1');
  });

  it('같은 요구사항을 [결함 판정] 탭에서도 물으면 그 줄에만 적는다', () => {
    render(<의도확인 줄들={[확인('MDI-REQ-106'), 확인('MDI-REQ-107')]} 화면기준={false} 겹침={new Set(['MDI-REQ-106'])} {...손} />);
    const 줄 = screen.getAllByText('같은 요구사항을 [결함 판정] 탭에서도 묻습니다');
    expect(줄.map((x) => x.closest('.decide-box')?.querySelector('.prd-id')?.textContent)).toEqual(['MDI-REQ-106']);
  });

  it('기획서 간 불일치 카드는 번호 줄 아래 상자에 이유를 보이고, 보일 것이 없으면 그 상자를 두지 않는다', () => {
    const 다름 = (더: Partial<확인항목> = {}) =>
      확인('BRMO-REQ-756', { basis: 'DOCS', picks: ['PICK', 'OWN'], options: [{ asset: 'a.docx', quote: '6초' }, { asset: 'b.md', quote: '4초' }], ...더 });
    const { container, rerender } = render(<문구고르기 x={다름({ reason: '두 기획서가 시간을 다르게 적었어요' })} 겹침={new Set()} {...손} />);
    expect(상자들(container).map(칸들)).toEqual([['이유']]);
    rerender(<문구고르기 x={다름()} 겹침={new Set()} {...손} />);
    expect(상자들(container)).toHaveLength(0);
  });
});

describe('먼저 볼 질문', () => {
  it('Fail · 기획서와 다름 · 입력이 필요한 케이스가 걸린 질문은 [요구사항 확인] 탭 맨 앞에 따로 묶고 [일괄 확정]은 두지 않는다', () => {
    const 판정 = 확인('MDI-REQ-106', {
      basis: 'OBSERVED',
      picks: ['EDIT', 'SAME'],
      observed: { text: '혼자 받은 피해 6', proposal: '혼자일 때 피해는 6', where: 'EXPLORE', build: '23', count: 3 },
      cases: 셈({ held: 1 }),
    });
    const 실패: 결정항목 = {
      key: 'fail:7:BRMO-FN-001', group: 2, kind: 'FAIL', picks: ['SCREEN', 'BUG'], blockedBy: null, runId: 7, tcId: 'BRMO-FN-001',
      reqs: [{ reqId: 'BRMO-REQ-758', text: '배너' }], verify: null, reason: null, finishedAt: null,
    };
    const 줄들 = [확인('BRMO-REQ-757', { cases: 셈({ total: 2, pass: 1, fail: 1 }) }), 확인('BRMO-REQ-758', { cases: 셈({ pass: 1 }) }), 확인('BRMO-REQ-759'), 판정, 실패];
    render(<AuthoringDecide service="BRMO" 목록={목록(줄들)} envs={[]} 다시읽기={() => {}} />);
    fireEvent.click(screen.getByRole('tab', { name: /요구사항 확인/ }));
    const 카드들 = [...document.querySelectorAll('#decide-tabpanel > .decide-item')];
    expect(카드들.map((x) => [x.querySelector('.decide-q')?.textContent, [...x.querySelectorAll('.prd-id')].map((a) => a.textContent)])).toEqual([
      ['Fail · 기획서와 다름 · 입력이 필요한 케이스가 있는 요구사항 2건입니다. 이것부터 확인해 주세요', ['BRMO-REQ-757', 'MDI-REQ-106']],
      ['확인이 필요한 요구사항 2건입니다. 이대로 확정할까요?', ['BRMO-REQ-758', 'BRMO-REQ-759']],
    ]);
    expect(within(카드들[0] as HTMLElement).queryByRole('button', { name: '일괄 확정' })).toBeNull();
    expect(within(카드들[1] as HTMLElement).getByText('같은 요구사항을 [결함 판정] 탭에서도 묻습니다')).toBeTruthy();
  });
});
