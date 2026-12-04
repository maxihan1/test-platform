// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { AuthoringRow } from './api.js';
import { AuthoringStartModal } from './AuthoringStartModal.js';

let 답: AuthoringRow;
let 부른횟수 = 0;

vi.mock('./api.js', async () => {
  const 진짜 = await vi.importActual<typeof import('./api.js')>('./api.js');
  return {
    ...진짜,
    api: {
      authoringRequest: () => {
        부른횟수 += 1;
        return Promise.resolve(답);
      },
    },
  };
});

function 줄(덮을것: Partial<AuthoringRow>): AuthoringRow {
  return {
    id: 5872,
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
    ...덮을것,
  };
}

beforeEach(() => {
  부른횟수 = 0;
  window.location.hash = '';
  답 = 줄({});
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('테스트 작성 시작 모달', () => {
  it('접수 확인 · 닫아도 계속된다는 안내 · Status 카드를 보인다', async () => {
    render(<AuthoringStartModal service="MKT" id={5872} onClose={() => undefined} />);
    expect(screen.getByRole('dialog', { name: '테스트 작성을 시작했습니다' })).toBeTruthy();
    expect(screen.getByText('#5872 요청이 접수됐습니다.')).toBeTruthy();
    expect(screen.getByText(/창을 닫아도 작성은 계속 진행됩니다/)).toBeTruthy();
    expect(await screen.findByText('대기 중')).toBeTruthy();
    expect(screen.getByText('작성 순서를 기다리는 중')).toBeTruthy();
  });

  it('단계를 세로로 쌓고 도는 칸에만 맥박을 단다', async () => {
    답 = 줄({ status: 'RUNNING', stage: '케이스를 만드는 중', startedAt: new Date().toISOString() });
    render(<AuthoringStartModal service="MKT" id={5872} onClose={() => undefined} />);
    const 단계들 = await screen.findByRole('list', { name: '단계' });
    expect(단계들.classList.contains('v')).toBe(true);
    const 지금칸 = 단계들.querySelector('[aria-current="step"]');
    expect(지금칸?.textContent).toContain('케이스 작성');
    expect(지금칸?.classList.contains('live')).toBe(true);
    expect(단계들.querySelectorAll('.live')).toHaveLength(1);
  });

  it('게임 · 앱이면 모니터의 남은 단계가 디바이스 순서다 (AFX-F5-01)', async () => {
    const steps = ['요구별 케이스 목록 쓰기', '빠진 요구 미리 검사', '케이스 쓰기', '빠른 검사', '케이스 리뷰'].map((name) => ({ name, sec: 60 }));
    답 = 줄({ status: 'RUNNING', stage: '케이스를 만드는 중', startedAt: new Date().toISOString(), progress: { childRunning: true, elapsedSec: 300, limitSec: 0, caseFiles: 0, tokens: 0, sessions: [300], steps } });
    render(<AuthoringStartModal service="MKT" id={5872} 앱종류="APP" onClose={() => undefined} />);
    expect(await screen.findByText('디바이스 실행 확인')).toBeTruthy();
    expect(screen.queryByText('전체 실행 확인')).toBeNull();
  });

  it('반영을 기다리는 끝난 요청은 맥박이 없다', async () => {
    답 = 줄({ status: 'DONE', startedAt: new Date().toISOString(), finishedAt: new Date().toISOString() });
    render(<AuthoringStartModal service="MKT" id={5872} onClose={() => undefined} />);
    const 단계들 = await screen.findByRole('list', { name: '단계' });
    expect(단계들.querySelector('[aria-current="step"]')).not.toBeNull();
    expect(단계들.querySelectorAll('.live')).toHaveLength(0);
  });

  it('닫기를 누르면 닫는다', () => {
    const 닫기 = vi.fn();
    render(<AuthoringStartModal service="MKT" id={5872} onClose={닫기} />);
    fireEvent.click(screen.getByRole('button', { name: '닫기' }));
    expect(닫기).toHaveBeenCalled();
  });

  it('상세 페이지로를 누르면 그 요청의 페이지로 가고 닫는다', () => {
    const 닫기 = vi.fn();
    render(<AuthoringStartModal service="MKT" id={5872} onClose={닫기} />);
    fireEvent.click(screen.getByRole('button', { name: '상세 보기' }));
    expect(window.location.hash).toBe('#/authoring/5872');
    expect(닫기).toHaveBeenCalled();
  });

  it('도는 동안 다시 읽는다', async () => {
    vi.useFakeTimers();
    render(<AuthoringStartModal service="MKT" id={5872} onClose={() => undefined} />);
    await vi.waitFor(() => {
      if (screen.queryByText('대기 중') === null) throw new Error('아직 첫 읽기 전');
    });
    await vi.advanceTimersByTimeAsync(5000);
    await vi.waitFor(() => expect(부른횟수).toBeGreaterThan(1));
  });

  it('「프로시저 작성」을 켠 애플리케이션은 커버 숫자를 상세와 같이 케이스로 적는다', async () => {
    답 = 줄({
      status: 'DONE',
      startedAt: new Date().toISOString(),
      finishedAt: new Date().toISOString(),
      coverage: { total: 10, cased: 4, held: 0, excluded: {}, missing: [], later: [], casedFn: 3, casedUi: 2 },
    });
    render(<AuthoringStartModal service="MKT" id={5872} 한종류 onClose={() => undefined} />);
    expect(await screen.findByText(/기능 케이스가 커버한 것 3 · UI 케이스가 커버한 것 2/)).toBeTruthy();
  });

  it('끝난 요청은 다시 읽지 않는다', async () => {
    답 = 줄({ status: 'DONE', startedAt: new Date().toISOString(), finishedAt: new Date().toISOString() });
    vi.useFakeTimers();
    render(<AuthoringStartModal service="MKT" id={5872} onClose={() => undefined} />);
    await vi.waitFor(() => {
      if (screen.queryAllByText('완료').length === 0) throw new Error('아직 첫 읽기 전');
    });
    await vi.advanceTimersByTimeAsync(10_000);
    expect(부른횟수).toBe(1);
  });

  it('단추는 「닫기」 다음 주 단추 「상세 페이지로」 차례다 — 휴대폰에서 주 단추가 맨 아래 (11차 시안 · WEB-F7-18)', () => {
    render(<AuthoringStartModal service="MKT" id={5872} onClose={() => undefined} />);
    const 단추들 = [...screen.getByRole('dialog').querySelectorAll('button')].map((b) => b.textContent).filter((x) => x === '닫기' || x === '상세 보기');
    expect(단추들).toEqual(['닫기', '상세 보기']);
  });
});
