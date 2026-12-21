// @vitest-environment jsdom
// [결정 필요] 승인 카드가 작성 중 마지막 판정을 나눠 보이는지 검사 (도메인/작성-결정 "승인 카드의 결과 숫자" · AHI-F2-08)
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import type { 목록요약 } from '../authoring/listSummary.js';

import { 반영대기 } from './AuthoringDecideItems.js';
import { 요약 } from './authoringSummary.fixture.js';
import type { 결정항목 } from './decideApi.js';

type 반영 = Extract<결정항목, { kind: 'APPLY' }>;
const 카드 = (result: Partial<NonNullable<목록요약['result']>>): 반영 => ({
  key: 'apply:16829:16842', group: 1, kind: 'APPLY', picks: ['APPLY', 'REJECT'], blockedBy: null, rootId: 16829, runId: 16842,
  summary: 요약({ result }), prUrl: null, requestedByName: '테스터', finishedAt: null,
});
const 그리기 = (x: 반영) => render(<반영대기 x={x} 고른={undefined} on고름={() => undefined} />);
const 줄글 = (이름: string) => screen.getByText(이름).closest('dt')?.nextElementSibling?.textContent;

describe('승인 카드 · 결과 숫자', () => {
  afterEach(cleanup);

  it('작성 중 마지막 판정이 있으면 Pass 수로 묻고 판정을 나눠 보인다 (BRMO 16842)', () => {
    const { container } = 그리기(카드({ casesMade: 696, casesFixed: 0, held: 62, pass: 620, fail: 14, specDiffers: 14, heldFail: 62, heldOut: 0, reqsMissing: 26 }));
    expect(screen.getByText('케이스 696건 중 620건이 Pass 입니다. 승인할까요?')).toBeTruthy();
    expect(container.querySelectorAll('.decide-result-bar i')).toHaveLength(3);
    expect(줄글('Pass')).toBe('620건 · 작성 중 마지막 실행에서 Pass 했습니다');
    expect(줄글('기획서와 다름')).toBe('14건 · [결함 판정]에서 판정합니다');
    expect(줄글('AI 가 이어서 확인')).toBe('62건 · 승인한 뒤 [남은 Fail 수정]으로 AI 가 이어서 수정합니다. 그동안 정식 실행에서는 Not tested 입니다');
    expect(screen.queryByText('Fail')).toBeNull();
    expect(screen.queryByText('제외한 케이스')).toBeNull();
    expect(줄글('누락된 요구사항')).toBe('26건 · 승인한 뒤 [남은 요구사항으로 이어 작성]으로 추가합니다');
    expect(screen.getByText('승인하면 696건이 케이스 목록에 들어갑니다. 작성 중 마지막 실행으로 예상한 다음 정식 실행 결과는 Pass 620 · Fail 14 · Not tested 62 입니다')).toBeTruthy();
  });

  it('입력값을 넣은 케이스 · 제외한 케이스는 따로 적고 케이스 목록 수에서 제외한 케이스를 뺀다', () => {
    그리기(카드({ casesMade: 10, held: 4, pass: 4, fail: 2, specDiffers: 0, heldFail: 1, heldOut: 1, reqsMissing: 0 }));
    expect(줄글('Fail')).toBe('2건 · 작성 중 마지막 실행에서 Pass 하지 못했습니다');
    expect(줄글('입력값을 넣은 케이스')).toBe('2건 · 반영할 때 넣은 입력값으로 3번 실행합니다');
    expect(줄글('제외한 케이스')).toBe('1건 · [값 입력]에서 제거했거나 [다음에 작성]으로 넘겨 케이스 목록에 들어가지 않습니다');
    expect(screen.queryByText('누락된 요구사항')).toBeNull();
    expect(screen.getByText('승인하면 9건이 케이스 목록에 들어갑니다. 작성 중 마지막 실행으로 예상한 다음 정식 실행 결과는 Pass 4 · Fail 2 · Not tested 1 입니다')).toBeTruthy();
  });

  it('작성 중 마지막 실행에서 Blocked 됐거나 실행하지 않은 케이스는 Fail 과 따로 적고 다음 정식 실행 예상에 넣지 않는다', () => {
    그리기(카드({ casesMade: 312, held: 0, pass: 230, fail: 2, notTested: 80, specDiffers: 0, heldFail: 0, heldOut: 0, reqsMissing: 0 }));
    expect(줄글('Fail')).toBe('2건 · 작성 중 마지막 실행에서 Pass 하지 못했습니다');
    expect(줄글('마지막 실행에서 결과가 없는 케이스')).toBe('80건 · 작성 중 마지막 실행에서 Blocked 됐거나 실행하지 않았습니다. 결과는 정식 실행에서 나옵니다');
    expect(screen.getByText('승인하면 312건이 케이스 목록에 들어갑니다. 작성 중 마지막 실행으로 예상한 다음 정식 실행 결과는 Pass 230 · Fail 2 · Not tested 0 입니다')).toBeTruthy();
  });

  it('자동으로 확인할 수 없는 케이스는 따로 적고 다음 정식 실행 예상에서 Not tested 로 센다 (MDA 16416)', () => {
    const { container } = 그리기(카드({ casesMade: 172, held: 63, pass: 100, fail: 9, specDiffers: 0, heldFail: 42, heldNoAuto: 7, heldOut: 0, reqsMissing: 0 }));
    expect(container.querySelectorAll('.decide-result-bar i')).toHaveLength(5);
    expect(줄글('AI 가 이어서 확인')).toBe('42건 · 승인한 뒤 [남은 Fail 수정]으로 AI 가 이어서 수정합니다. 그동안 정식 실행에서는 Not tested 입니다');
    expect(줄글('자동으로 확인할 수 없는 케이스')).toBe('7건 · 실행할 때 건너뜁니다. 필요 없으면 [케이스 제외]를 누릅니다');
    expect(줄글('입력값을 넣은 케이스')).toBe('14건 · 반영할 때 넣은 입력값으로 3번 실행합니다');
    expect(screen.getByText('승인하면 172건이 케이스 목록에 들어갑니다. 작성 중 마지막 실행으로 예상한 다음 정식 실행 결과는 Pass 100 · Fail 9 · Not tested 49 입니다')).toBeTruthy();
  });

  it('작성 중 판정이 없으면 막대 없이 이전 질문 그대로다', () => {
    const { container } = 그리기(카드({ casesMade: 5, pass: null, fail: null }));
    expect(screen.getByText('테스트 5건을 승인할까요?')).toBeTruthy();
    expect(container.querySelector('.decide-result')).toBeNull();
  });
});
