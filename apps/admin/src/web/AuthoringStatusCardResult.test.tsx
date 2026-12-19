// @vitest-environment jsdom
// 작성 상세 상태 카드가 summary 결과로 Pass 로 확인한 요구사항 수와 이어서 한 작업 시간 합을 보이는지 검사 (DESIGN.md "작성 상태" · AHI-F2-08)
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import type { 목록요약 } from '../authoring/listSummary.js';

import type { AuthoringCoverage, AuthoringRow } from './api.js';
import { 요약 } from './authoringSummary.fixture.js';
import { AuthoringStatusCard } from './AuthoringStatusCard.js';

const 지금 = Date.parse('2026-12-19T13:32:00Z');
const 끝난줄: AuthoringRow = {
  id: 16842, kind: 'AUTHOR', sourceId: 16829, status: 'DONE', stage: '끝', stageAt: '2026-12-19T12:26:00Z', requestedByName: '테스터', claimedBy: 'author',
  prUrl: null, error: null, createdAt: '2026-12-19T11:59:00Z', startedAt: '2026-12-19T12:00:00Z', finishedAt: '2026-12-19T12:26:00Z', progress: null,
};
const 셈: AuthoringCoverage = { total: 764, cased: 687, held: 62, excluded: { 비대상: 51 }, later: [], missing: ['BRMO-001'], casedFn: 400, casedUi: 287 };
const 결과 = (r: Partial<NonNullable<목록요약['result']>>) => 요약({ result: r }).result;
const 그리기 = (r: ReturnType<typeof 결과>) => render(<AuthoringStatusCard 요청={끝난줄} 커버리지={셈} 결과={r} 지금={지금} />);

describe('작성 상태 카드 · summary 결과', () => {
  afterEach(cleanup);

  it('이어서 작성한 실행이 둘 이상이면 완료 줄 끝에 작업 시간 합과 실행 수를 단다 (BRMO 16829)', () => {
    그리기(결과({ tookSec: 56772, runs: 4 }));
    expect(screen.getByText(/26분 걸림 \(시작 .+\) · 작업 15시간 46분 \(실행 4번\)/u)).toBeTruthy();
  });

  it('실행이 하나면 작업 시간 합을 달지 않는다', () => {
    그리기(결과({ tookSec: 1560, runs: 1 }));
    expect(screen.queryByText(/작업 .+ \(실행/u)).toBeNull();
  });

  it('커버리지 첫 줄의 케이스로 만듦 뒤에 이번 작성에서 Pass 로 확인한 요구사항 수를 더한다', () => {
    그리기(결과({ reqsPassed: 615 }));
    expect(screen.getByText(/케이스로 만듦 687건 \(90%\) · 이번 작성에서 Pass 로 확인 615건 \(80%\) · /u)).toBeTruthy();
  });

  it('Pass 로 확인한 수를 모르면 그 칸을 뺀다', () => {
    그리기(결과({ reqsPassed: null }));
    expect(screen.queryByText(/이번 작성에서 Pass 로 확인/u)).toBeNull();
  });
});
