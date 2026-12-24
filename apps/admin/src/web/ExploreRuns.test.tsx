// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Explore } from './Explore.js';
import { ExploreResults } from './ExploreResults.js';
import { 가짜서버, 목록, 목표, 상세, 줄, 직접 } from './explore.fixture.js';
import { 언어함 } from './i18n.js';

let 서버: ReturnType<typeof 가짜서버>;

beforeEach(() => {
  서버 = 가짜서버();
  sessionStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('탐색 기록 표', () => {
  it('최근 탐색마다 목표 수 · 결함 의심 · 상태와 결과 링크를 보인다. 대기 중인 것은 링크가 없다', async () => {
    서버.목록 = 목록({ runs: [줄(17030, { status: 'STOPPED', findings: 0, unjudged: 0 }), 줄(17004), 줄(16988, { findings: 2, unjudged: 0 }), 줄(16900, { status: 'PENDING', startedAt: null, buildNo: null })] });
    서버.상세 = 상세(17004, { status: 'DONE' });
    render(<ExploreResults service="CAT" id={17004} 쓰나={false} />);
    const 줄들 = (await screen.findAllByRole('row')).slice(1);
    expect(줄들.map((r) => within(r).getAllByRole('cell')[4]?.textContent)).toEqual(['0건', '4건 · 미판정 3건', '2건 · 판정 완료', '4건 · 미판정 3건']);
    expect(줄들.map((r) => within(r).getAllByRole('cell')[5]?.textContent)).toEqual(['중단', '완료', '완료', '대기']);
    expect(within(줄들[1]!).getByRole('link', { name: '결과' }).getAttribute('href')).toBe('#/explore/runs/17004?service=CAT');
    expect(within(줄들[3]!).queryByRole('link')).toBeNull();
    expect(줄들.map((r) => r.getAttribute('aria-current'))).toEqual([null, 'true', null, null]);
  });

  it('기록이 없으면 없다고 적고, 읽지 못하면 이유를 보인다', async () => {
    render(<Explore service="CAT" 쓰나 />);
    expect(await screen.findByText('아직 탐색 기록이 없습니다')).toBeTruthy();
    cleanup();
    서버.거절['GET /api/explore'] = { status: 403, body: { error: 'SERVICE_FORBIDDEN' } };
    render(<Explore service="CAT" 쓰나 />);
    expect(await screen.findByText(/이 애플리케이션에 배정받지 않았습니다/)).toBeTruthy();
  });

  it('영어 화면에 한국어가 남지 않는다', async () => {
    const 영 = { why: 'why', watch: 'meat', how: 'how' };
    서버.목록 = 목록({
      suggest: { status: 'FAILED', error: '작성 에이전트가 꺼져 있습니다', finishedAt: null, stale: false },
      goals: [직접(5, { ...영, title: 'mine', question: 'which map?' }), 직접(6, { ...영, title: 'busy', state: 'REVIEWING' }), ...(['TIMING', 'RULE', 'COOP', 'SPEED', 'RARE', 'UI', 'CARRY', 'MAP'] as const).map((angle, i) => 목표(i + 11, { ...영, angle, title: angle }))],
      runs: [줄(1, { by: 'me' })],
    });
    const { container } = render(<언어함 value="en"><Explore service="CAT" 쓰나 /></언어함>);
    fireEvent.click(await screen.findByRole('button', { name: 'Add a goal' }));
    fireEvent.click(screen.getByRole('checkbox', { name: /TIMING/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Start exploring' }));
    expect(container.innerHTML).not.toMatch(/[가-힣]/);
  });
});
