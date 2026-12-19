// @vitest-environment jsdom
// 결정 카드의 출처 줄 — 화면 기준 · 그 밖 · 판정 요청 카드가 근거 원문과 자료 이름을 보이고 긴 원문은 접는다 (작성-결정 "출처 줄")
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { 의도확인 } from './AuthoringDecideCheck.js';
import { 판정카드 } from './AuthoringDecideVerdict.js';
import type { 결정항목 } from './decideApi.js';

afterEach(cleanup);

type 확인항목 = Extract<결정항목, { kind: 'CHECK' }>;
const 확인 = (options: 확인항목['options'], 더: Partial<확인항목> = {}): 확인항목 => ({
  key: 'check:MDW-REQ-010', group: 2, kind: 'CHECK', picks: ['SAME', 'EDIT'], blockedBy: null, reqId: 'MDW-REQ-010', feature: '가입',
  text: '가입 버튼을 누르면 확인 메일을 보낸다', checkSince: null, basis: 'OTHER', options, observed: null, reason: null, cases: null, ...더,
});
const 손 = { 고른표: new Map(), on고름: () => {}, 편집: new Map<string, string>(), on편집: () => {}, 겹침: new Set<string>() };

describe('출처 줄', () => {
  it('근거 차례로 원문을 인용으로 감싸고 자료 이름을 단다. 화면 · 직접 작성은 풀어 쓴다', () => {
    const 근거 = [{ asset: '화면', quote: '확인 메일 발송' }, { asset: '가입.docx', quote: '메일 인증 후 가입 완료' }, { asset: '직접 작성', quote: '메일은 1분 안에' }];
    const { container } = render(<의도확인 줄들={[확인(근거)]} 화면기준={false} {...손} />);
    expect([...container.querySelectorAll('.decide-source')].map((x) => [x.querySelector('q')?.textContent, x.querySelector('.hint')?.textContent])).toEqual([
      ['확인 메일 발송', '· 실제 화면에서 본 것'],
      ['메일 인증 후 가입 완료', '· 가입.docx'],
      ['메일은 1분 안에', '· 사람이 직접 적은 것'],
    ]);
    expect(screen.getAllByText('출처')).toHaveLength(1);
    expect(screen.queryByRole('button', { name: '펴기' })).toBeNull();
  });

  it('원문이 길면 두 줄로 접고 [펴기]로 다 본다', () => {
    const { container } = render(<의도확인 줄들={[확인([{ asset: '가입.docx', quote: '가'.repeat(101) }])]} 화면기준 {...손} />);
    expect(container.querySelector('.decide-clip')).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '펴기' }));
    expect(container.querySelector('.decide-clip')).toBeNull();
    expect(screen.getByRole('button', { name: '접기' }).getAttribute('aria-expanded')).toBe('true');
  });

  it('판정 요청 카드는 기획서 줄과 현재 동작 줄 사이에 출처 줄을 보인다', () => {
    const 카드 = 확인([{ asset: '전투.docx', quote: '인원 보정은 기획 미정' }], {
      basis: 'OBSERVED',
      picks: ['EDIT', 'SAME'],
      observed: { text: '혼자 받은 피해 6', proposal: '혼자일 때 피해는 6', where: 'EXPLORE', build: '23', count: 3 },
    });
    const { container } = render(<판정카드 줄들={[카드]} {...손} />);
    expect([...container.querySelectorAll('.decide-box > .hint')].map((x) => x.textContent)).toEqual(['기획서', '출처', '현재 동작']);
    expect(screen.getByText('인원 보정은 기획 미정').tagName).toBe('Q');
  });
});
