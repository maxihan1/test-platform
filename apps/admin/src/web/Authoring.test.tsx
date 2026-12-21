// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { AuthoringListRow } from './api.js';
import type { 결정목록 } from './decideApi.js';
import { Authoring } from './Authoring.js';
import { 요약 } from './authoringSummary.fixture.js';
import { 멈춘듯기준 } from './authoringView.js';

const 줄들: AuthoringListRow[] = [];
const 부른쪽: number[] = [];
const 결정: { 목록: 결정목록 } = { 목록: { prdVersion: 1, count: 0, open: [], items: [], failMore: 0 } };
const 읽기 = { 실패: false, 총건수: null as number | null };

vi.mock('./api.js', async () => {
  const 진짜 = await vi.importActual<typeof import('./api.js')>('./api.js');
  return {
    ...진짜,
    api: {
      authoringRequests: (_service: string, page: number) => {
        부른쪽.push(page);
        if (읽기.실패) return Promise.reject(new Error('목록을 못 읽었다'));
        return Promise.resolve({ items: 줄들, total: 읽기.총건수 ?? 줄들.length, page, pageSize: 50 });
      },
      getHeldFail: () => Promise.resolve({ cases: [], rest: 0, open: false }),
    },
  };
});

vi.mock('./guideApi.js', () => ({
  guideApi: {
    now: () => Promise.resolve({ version: 1, intro: '소개', policy: '', rules: '', files: [], savedAt: null, savedByName: null }),
  },
}));
vi.mock('./decideApi.js', () => ({ decideApi: { list: () => Promise.resolve(결정.목록) } }));

function 줄(덮을것: Partial<AuthoringListRow>): AuthoringListRow {
  return {
    id: 1,
    kind: 'AUTHOR',
    sourceId: null,
    status: 'PENDING',
    stage: null,
    stageAt: null,
    requestedByName: '테스터',
    claimedBy: null,
    prUrl: null,
    error: null,
    createdAt: new Date().toISOString(),
    startedAt: null,
    finishedAt: null,
    summary: 요약(),
    todo: { heldOpen: 0, conflictsOpen: 0, apply: null },
    ...덮을것,
  };
}

beforeEach(() => {
  줄들.length = 0;
  부른쪽.length = 0;
  결정.목록 = { prdVersion: 1, count: 0, open: [], items: [], failMore: 0 };
  읽기.실패 = false;
  읽기.총건수 = null;
  window.history.replaceState(null, '', '#/authoring');
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('작성 줄 목록', () => {
  it('줄이 하나도 없으면 왜 비었는지 말한다', async () => {
    render(<Authoring service="PAY" 할수={() => true} />);
    expect(await screen.findByText('아직 작성을 요청한 기록이 없습니다')).toBeTruthy();
  });

  it('줄마다 작성자와 작업 단계가 보인다 — 칸 표에 없는 단계 글은 칸으로 옮기지 않는다', async () => {
    줄들.push(줄({ id: 1, status: 'RUNNING', stage: '케이스를 만드는 중', stageAt: new Date().toISOString() }));
    줄들.push(줄({ id: 2, status: 'RUNNING', stage: '케이스 2건째', stageAt: new Date().toISOString() }));
    render(<Authoring service="PAY" 할수={() => true} />);
    expect(await screen.findAllByText('테스터')).toHaveLength(2);
    expect([...document.querySelectorAll('[data-tone]')].map((칸) => 칸.textContent)).toEqual(['작성 중 · 케이스 작성 3/6', '작성 중']);
  });

  it('신호가 오래 끊긴 줄은 작성 중이 아니라 응답 없음으로 보인다', async () => {
    const 오래전 = new Date(Date.now() - 멈춘듯기준 - 1000).toISOString();
    줄들.push(줄({ status: 'RUNNING', stage: '관문 3', stageAt: 오래전 }));
    render(<Authoring service="PAY" 할수={() => true} />);
    expect(await screen.findByText('응답 없음')).toBeTruthy();
    expect(screen.queryByText('작성 중')).toBeNull();
  });

  it('멈춘 줄은 중단으로 보인다', async () => {
    줄들.push(줄({ status: 'STOPPED', stopReason: 'USER', finishedAt: new Date().toISOString() }));
    render(<Authoring service="PAY" 할수={() => true} />);
    expect(await screen.findByText('중단')).toBeTruthy();
  });

  it('여러 번 돈 요청은 뿌리 번호 한 줄 — 링크도 뿌리로 간다. 몇 차인지는 상세 실행 기록이 말한다 (도메인/작성 §7 「실행 기록」 · WEB-F6-06)', async () => {
    줄들.push(줄({ id: 5877, kind: 'RERUN', sourceId: 5873, resumeFrom: 5876, rootId: 5873, runCount: 5, status: 'RUNNING', stageAt: new Date().toISOString() }));
    render(<Authoring service="PAY" 할수={() => true} />);
    expect(await screen.findByText('#5873')).toBeTruthy();
    expect(screen.queryByText('#5877')).toBeNull();
    const 고리 = screen.getAllByRole('link').find((a) => a.getAttribute('href')?.startsWith('#/authoring/'));
    expect(고리?.getAttribute('href')).toBe('#/authoring/5873');
    expect(screen.queryByText(/5차/)).toBeNull();
  });
});

// 작성 읽기면 새 작성 자리가 아예 없다 (화면공통 §8)
describe('피그마 토큰 여부가 새 요청 폼까지 넘어간다', () => {
  it('피그마토큰={false} 면 주소를 적을 때 토큰이 없다고 알린다', async () => {
    render(<Authoring service="PAY" 피그마토큰={false} 할수={() => true} />);
    fireEvent.click(await screen.findByRole('button', { name: '새 작성' }));
    fireEvent.click(screen.getByRole('button', { name: '다음' }));
    fireEvent.click(screen.getByRole('button', { name: 'PRD 기준' }));
    fireEvent.click(screen.getByRole('button', { name: '다음' }));
    fireEvent.change(screen.getByLabelText('피그마 주소'), { target: { value: 'https://www.figma.com/design/A/' } });
    expect(screen.getByText(/피그마 토큰이 등록되지 않아 피그마 주소를 사용할 수 없습니다/)).toBeTruthy();
  });
});

describe('작성 권한 칸', () => {
  it('작성 쓰기면 「새 작성」을 눌러 가운데 창 마법사를 연다 — 처음에는 목록만 보이고 첫 단계는 가이드다', async () => {
    render(<Authoring service="PAY" 할수={() => true} />);
    const 단추 = await screen.findByRole('button', { name: '새 작성' });
    expect(screen.queryByRole('dialog', { name: '새 작성' })).toBeNull();
    fireEvent.click(단추);
    const 창 = screen.getByRole('dialog', { name: '새 작성' });
    expect(within(창).getByRole('listitem', { current: 'step' }).textContent).toBe('1 가이드');
    expect(단추.getAttribute('aria-haspopup')).toBe('dialog');
  });

  it('마법사는 첫 단계의 취소와 Esc 로 닫힌다', async () => {
    render(<Authoring service="PAY" 할수={() => true} />);
    fireEvent.click(await screen.findByRole('button', { name: '새 작성' }));
    fireEvent.click(screen.getByRole('button', { name: '취소' }));
    expect(screen.queryByRole('dialog', { name: '새 작성' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '새 작성' }));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: '새 작성' })).toBeNull();
  });

  it('작성 읽기면 새 작성 단추도 폼도 없다', async () => {
    render(<Authoring service="PAY" 할수={(무엇) => 무엇 !== '작성요청'} />);
    await screen.findByText('아직 작성을 요청한 기록이 없습니다');
    expect(screen.queryByRole('button', { name: '새 작성' })).toBeNull();
    expect(screen.queryByText('테스트 작성 시작')).toBeNull();
    expect(screen.queryByText('PRD')).toBeNull();
  });

  it('작성 읽기면 빈 목록 안내가 못 하는 일을 권하지 않는다', async () => {
    render(<Authoring service="PAY" 할수={(무엇) => 무엇 !== '작성요청'} />);
    expect(await screen.findByText('작성 요청이 들어오면 여기에 줄이 생깁니다')).toBeTruthy();
    expect(screen.queryByText('기획서를 넣으면 여기에 줄이 생깁니다')).toBeNull();
  });

  it('남은 요구를 이어 작성한 요청 줄은 구분이 추가다 — 줄 전체가 고리라 안에 고리를 두지 않는다', async () => {
    줄들.push(줄({ id: 5901, rootId: 5901, continueFrom: 5873, runCount: 1, summary: 요약({ kind: 'CONTINUE', from: { after: 5873 } }) }));
    render(<Authoring service="PAY" 할수={() => true} />);
    expect((await screen.findByText('추가')).closest('a')).toBe(null);
    expect(screen.getAllByRole('link').filter((a) => a.getAttribute('href')?.startsWith('#/authoring/'))).toHaveLength(1);
  });

  it('대조 병합 뒤 서버가 세운 미검증 화면 요청 줄은 구분이 추가 · 대상은 화면 이름 · 작성자는 Agent 다', async () => {
    줄들.push(줄({ id: 5920, rootId: 5920, uncoveredOf: 5901, runCount: 1, summary: 요약({ kind: 'UNCOVERED', what: { screens: ['이용약관'] }, from: { by: 'AUTO', after: 5901 } }) }));
    render(<Authoring service="PAY" 할수={() => true} />);
    expect(await screen.findByText('이용약관')).toBeTruthy();
    expect(screen.getByText('추가')).toBeTruthy();
    expect(screen.getByText('Agent')).toBeTruthy();
    expect(screen.queryByText('테스터')).toBeNull();
  });
});

describe('작성 목록 쪽은 주소에 남는다 (점검 11.4)', () => {
  it('주소의 쪽으로 처음부터 부른다 — 상세에 갔다 뒤로 와도 그 쪽이다', async () => {
    window.history.replaceState(null, '', '#/authoring?page=3');
    render(<Authoring service="PAY" 할수={() => true} />);
    await screen.findByText('아직 작성을 요청한 기록이 없습니다');
    expect(부른쪽[0]).toBe(3);
    expect(window.location.hash).toBe('#/authoring?page=3&service=PAY');
  });

  it('건수가 50의 배수라 「다음」으로 간 빈 쪽에서도 쪽 넘기기가 남고 「기록이 없다」고 하지 않는다 (리뷰 L18)', async () => {
    읽기.총건수 = 50;
    window.history.replaceState(null, '', '#/authoring?page=2');
    render(<Authoring service="PAY" 할수={() => true} />);
    expect(await screen.findByText('이 페이지에는 요청이 없습니다')).toBeTruthy();
    expect(screen.queryByText('아직 작성을 요청한 기록이 없습니다')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '이전' }));
    await vi.waitFor(() => expect(부른쪽.at(-1)).toBe(1));
  });
});

describe('목록 다시 읽기가 실패해도 쓰던 새 요청은 남는다 (리뷰 L17)', () => {
  it('5초 다시 읽기가 한 번 실패하면 오류만 보이고 열어 둔 마법사 · 친 피그마 주소는 그대로다', async () => {
    줄들.push(줄({ id: 3 }));
    vi.useFakeTimers();
    render(<Authoring service="PAY" 할수={() => true} />);
    await vi.waitFor(() => screen.getByRole('button', { name: '새 작성' }));
    fireEvent.click(screen.getByRole('button', { name: '새 작성' }));
    // 목록 아래 페이지 넘기기에도 「다음」이 있다 — 창 안의 것을 누른다
    const 창 = () => within(screen.getByRole('dialog', { name: '새 작성' }));
    fireEvent.click(창().getByRole('button', { name: '다음' }));
    fireEvent.click(창().getByRole('button', { name: 'PRD 기준' }));
    fireEvent.click(창().getByRole('button', { name: '다음' }));
    const 칸 = 창().getByPlaceholderText('한 줄에 하나씩');
    fireEvent.change(칸, { target: { value: 'https://www.figma.com/design/AbC/x' } });

    읽기.실패 = true;
    await vi.advanceTimersByTimeAsync(5_000);
    await vi.waitFor(() => screen.getByText('목록을 못 읽었다'));
    const 남은칸 = within(screen.getByRole('dialog', { name: '새 작성' })).getByPlaceholderText('한 줄에 하나씩');
    expect((남은칸 as HTMLTextAreaElement).value).toBe('https://www.figma.com/design/AbC/x');
  });

  it('다른 서비스로 바꾼 뒤 읽기가 실패하면 앞 서비스의 줄을 남기지 않는다', async () => {
    줄들.push(줄({ id: 3 }));
    const 그림 = render(<Authoring service="PAY" 할수={() => true} />);
    await screen.findByText('#3');
    읽기.실패 = true;
    그림.rerender(<Authoring service="MKT" 할수={() => true} />);
    await screen.findByText('목록을 못 읽었다');
    expect(screen.queryByText('#3')).toBeNull();
  });
});

describe('새 작성 마법사', () => {
  it('작성 방법은 처음에 아무것도 선택돼 있지 않아 고르기 전에는 다음으로 못 간다', async () => {
    render(<Authoring service="PAY" 할수={() => true} />);
    fireEvent.click(await screen.findByRole('button', { name: '새 작성' }));
    fireEvent.click(screen.getByRole('button', { name: '다음' }));
    const 카드들 = ['PRD 기준', '화면 대조', 'PRD + 화면 대조'].map((이름) => screen.getByRole('button', { name: 이름 }));
    expect(카드들.map((c) => c.getAttribute('aria-pressed'))).toEqual(['false', 'false', 'false']);
    expect((screen.getByRole('button', { name: '다음' }) as HTMLButtonElement).disabled).toBe(true);
  });
});

describe('작성 목록 줄 할 일 (⑫ 점검 11.2 · N2) — 줄 내용은 AuthoringListRow.test.tsx', () => {
  it('사람 손이 남은 줄은 초록 완료 대신 할 일을 적는다', async () => {
    줄들.push(줄({ id: 7001, rootId: 7001, status: 'DONE', todo: { heldOpen: 3, conflictsOpen: 0, apply: 'WAITING' } }));
    render(<Authoring service="PAY" 할수={() => true} />);
    expect((await screen.findByText('입력 필요 3 · 반영 대기')).closest('[data-tone]')?.getAttribute('data-tone')).toBe('todo');
    expect(screen.queryByText('완료')).toBeNull();
  });

  it('반영이 실패한 줄은 그냥 「실패」가 아니라 「반영 실패」다 — 상세와 같은 말', async () => {
    줄들.push(줄({ id: 5880, rootId: 5873, kind: 'MERGE', status: 'FAILED', todo: { heldOpen: 0, conflictsOpen: 2, apply: 'FAILED' } }));
    render(<Authoring service="PAY" 할수={() => true} />);
    expect((await screen.findByText('반영 실패 · 중복 2')).closest('[data-tone]')?.getAttribute('data-tone')).toBe('fail');
  });

  it('반영까지 끝난 줄만 「반영 완료」다', async () => {
    줄들.push(줄({ id: 5881, rootId: 5873, kind: 'MERGE', status: 'DONE' }));
    render(<Authoring service="PAY" 할수={() => true} />);
    expect(await screen.findByText('반영 완료')).toBeTruthy();
  });

  it('「결정 필요 N」을 누르면 목록 자리에 결정 목록이 서고 주소에 남는다 · 줄과 쪽 넘김은 안 보인다', async () => {
    window.history.replaceState(null, '', '#/authoring?page=2');
    결정.목록 = {
      prdVersion: 3,
      count: 1,
      open: [7001],
      failMore: 0,
      items: [{ key: 'apply:7001:7002', group: 1, kind: 'APPLY', picks: ['APPLY'], blockedBy: null, rootId: 7001, runId: 7002, summary: 요약(), prUrl: null, requestedByName: '테스터', finishedAt: null }],
    };
    줄들.push(줄({ id: 7001, rootId: 7001, status: 'DONE' }));
    render(<Authoring service="PAY" 할수={() => true} />);
    fireEvent.click(await screen.findByRole('button', { name: '결정 필요 1' }));
    expect(await screen.findByText('결정이 필요한 일 1건')).toBeTruthy();
    expect(screen.getByText('테스트를 승인할까요?')).toBeTruthy();
    expect(screen.queryByRole('button', { name: '다음' })).toBeNull();
    expect(window.location.hash).toBe('#/authoring?todo=1&service=PAY');
  });

  it('결정 필요 탭을 옮기면 decide= 가 붙고 기록이 쌓인다 — 뒤로 가기를 하면 앞 탭이다 (WEB-F8-01)', async () => {
    window.history.replaceState(null, '', '#/authoring?todo=1');
    결정.목록 = {
      prdVersion: 3,
      count: 2,
      open: [],
      failMore: 0,
      items: [
        { key: 'apply:7001:7002', group: 1, kind: 'APPLY', picks: ['APPLY'], blockedBy: null, rootId: 7001, runId: 7002, summary: 요약(), prUrl: null, requestedByName: '테스터', finishedAt: null },
        { key: 'check:PAY-REQ-001', group: 2, kind: 'CHECK', picks: ['SAME', 'EDIT'], blockedBy: null, reqId: 'PAY-REQ-001', feature: '약관', text: 'PAY-REQ-001 제목이 보인다', checkSince: null, basis: 'SCREEN', options: [], observed: null, reason: null, cases: null },
      ],
    };
    render(<Authoring service="PAY" 할수={() => true} />);
    const 승인 = await screen.findByRole('tab', { name: /^승인 대기/ });
    expect(승인.getAttribute('aria-selected')).toBe('true');
    const 길이 = window.history.length;

    fireEvent.click(screen.getByRole('tab', { name: /^요구사항 확인/ }));
    expect(window.location.hash).toBe('#/authoring?todo=1&decide=check&service=PAY');
    expect(window.history.length).toBe(길이 + 1);
    expect(screen.getByRole('tab', { name: /^요구사항 확인/ }).getAttribute('aria-selected')).toBe('true');

    window.history.back();
    await waitFor(() => expect(screen.getByRole('tab', { name: /^승인 대기/ }).getAttribute('aria-selected')).toBe('true'));
    expect(window.location.hash).toBe('#/authoring?todo=1&service=PAY');
  });

  it('결정 탭을 고른 뒤 「전체」 칩을 눌러도 기록을 쌓지 않고 주소만 고친다 (WEB-F8-01 검토 11)', async () => {
    window.history.replaceState(null, '', '#/authoring?todo=1&decide=check');
    결정.목록 = {
      prdVersion: 3,
      count: 1,
      open: [],
      failMore: 0,
      items: [{ key: 'check:PAY-REQ-001', group: 2, kind: 'CHECK', picks: ['SAME', 'EDIT'], blockedBy: null, reqId: 'PAY-REQ-001', feature: '약관', text: 'PAY-REQ-001 제목이 보인다', checkSince: null, basis: 'SCREEN', options: [], observed: null, reason: null, cases: null }],
    };
    render(<Authoring service="PAY" 할수={() => true} />);
    await screen.findByRole('tab', { name: /^요구사항 확인/ });
    const 길이 = window.history.length;
    fireEvent.click(screen.getByRole('button', { name: '전체' }));
    await waitFor(() => expect(window.location.hash).toBe('#/authoring?service=PAY'));
    expect(window.history.length).toBe(길이);
  });

  it('주소의 decide= 로 처음부터 그 탭이 열린다', async () => {
    window.history.replaceState(null, '', '#/authoring?todo=1&decide=check');
    결정.목록 = {
      prdVersion: 3,
      count: 2,
      open: [],
      failMore: 0,
      items: [
        { key: 'apply:7001:7002', group: 1, kind: 'APPLY', picks: ['APPLY'], blockedBy: null, rootId: 7001, runId: 7002, summary: 요약(), prUrl: null, requestedByName: '테스터', finishedAt: null },
        { key: 'check:PAY-REQ-001', group: 2, kind: 'CHECK', picks: ['SAME', 'EDIT'], blockedBy: null, reqId: 'PAY-REQ-001', feature: '약관', text: 'PAY-REQ-001 제목이 보인다', checkSince: null, basis: 'SCREEN', options: [], observed: null, reason: null, cases: null },
      ],
    };
    render(<Authoring service="PAY" 할수={() => true} />);
    expect((await screen.findByRole('tab', { name: /^요구사항 확인/ })).getAttribute('aria-selected')).toBe('true');
  });

  it('결정 목록은 작성 목록을 기다리지 않는다 — 목록을 못 읽어도 결정 목록이 서고 실패 띠가 없다', async () => {
    window.history.replaceState(null, '', '#/authoring?todo=1');
    읽기.실패 = true;
    render(<Authoring service="PAY" 할수={() => true} />);
    expect(await screen.findByText('결정이 필요한 일이 없습니다')).toBeTruthy();
    expect(screen.queryByText('목록을 못 읽었다')).toBeNull();
  });

  it('결정 목록은 스크롤 칸 안에 선다 — 판이 넘친 아래를 숨겨 창보다 길면 아래 항목과 진행 버튼에 못 닿는다', async () => {
    window.history.replaceState(null, '', '#/authoring?todo=1');
    render(<Authoring service="PAY" 할수={() => true} />);
    const 제목 = await screen.findByText('결정이 필요한 일이 없습니다');
    expect(제목.closest('.rows-scroll')).not.toBeNull();
  });

  it('결정이 하나도 없으면 「결정이 필요한 일이 없습니다」', async () => {
    window.history.replaceState(null, '', '#/authoring?todo=1');
    render(<Authoring service="PAY" 할수={() => true} />);
    expect(await screen.findByText('결정이 필요한 일이 없습니다')).toBeTruthy();
    expect(screen.getByRole('button', { name: '결정 필요 0' }).getAttribute('aria-pressed')).toBe('true');
  });
});
