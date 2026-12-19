// @vitest-environment jsdom
// [결정 필요] 상세에서 할 일 카드가 중단 · 실패한 작성을 이유와 함께 적는지 검사 (도메인/작성-결정 "상세에서 할 일" · AHI-F2-08)
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { 상세할일 } from './AuthoringDecideItems.js';
import { 요약 } from './authoringSummary.fixture.js';
import type { 결정항목 } from './decideApi.js';

type 할일 = Extract<결정항목, { kind: 'FIX' }>;
const 카드 = (칸: Pick<할일, 'why' | 'stopReason'>): 할일 => ({
  key: 'fix:16829', group: 1, kind: 'FIX', picks: [], blockedBy: null, rootId: 16829, summary: 요약(), count: 0, waiting: [], ...칸,
});

describe('상세에서 할 일 · 중단 · 실패한 작성', () => {
  afterEach(cleanup);

  it('업로드 거절 · 그 밖의 중단 · 작성 실패를 다르게 적고 상세로 보낸다', () => {
    render(
      <>
        <상세할일 x={카드({ why: 'STOPPED', stopReason: 'REJECTED' })} />
        <상세할일 x={카드({ why: 'STOPPED', stopReason: 'LIMIT' })} />
        <상세할일 x={카드({ why: 'FAILED', stopReason: null })} />
      </>,
    );
    expect(screen.getByText('#16829 업로드가 거절되었습니다')).toBeTruthy();
    expect(screen.getByText('#16829 작성이 중단되었습니다 (구독 한도)')).toBeTruthy();
    expect(screen.getByText('#16829 작성이 실패했습니다')).toBeTruthy();
    expect(screen.getAllByRole('link').map((a) => [a.textContent, a.getAttribute('href')])).toEqual([
      ['중단 이유 보기', '#/authoring/16829'],
      ['중단 이유 보기', '#/authoring/16829'],
      ['실패 원인 보기', '#/authoring/16829'],
    ]);
  });
});
