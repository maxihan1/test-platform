// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthoringNew } from './AuthoringNew.js';
import { 물음누름 } from './startConfirm.fixture.js';

const 만든본문: unknown[] = [];
const 올린파일: unknown[] = [];
let 시작가능 = true;

vi.mock('./api.js', async () => {
  const 진짜 = await vi.importActual<typeof import('./api.js')>('./api.js');
  return {
    ...진짜,
    api: {
      getFunQa: () => Promise.resolve({ canStart: 시작가능, request: null, report: null }),
      createAuthoringRequest: (_service: string, body: unknown) => {
        만든본문.push(body);
        return Promise.resolve({ id: 9 });
      },
      uploadAuthoringAsset: (...인자: unknown[]) => {
        올린파일.push(인자);
        return Promise.resolve({ id: 1 });
      },
      submitAuthoringRequest: () => Promise.resolve({ ok: true }),
      discardAuthoring: () => Promise.resolve({}),
    },
  };
});

vi.mock('./guideApi.js', () => ({
  guideApi: {
    now: () => Promise.resolve({ version: 2, intro: 'Boss Room', policy: '', rules: '', files: [], savedAt: null, savedByName: null }),
  },
}));

beforeEach(() => {
  만든본문.length = 0;
  올린파일.length = 0;
  시작가능 = true;
});

afterEach(cleanup);

const 다음 = () => fireEvent.click(screen.getByRole('button', { name: '다음' }));

describe('새 작성 — 게임의 작성 종류 (도메인/게임 §3.10 결정 42)', () => {
  it('끝난 게임 기능 작성이 없으면 fun QA 는 흐리게 막히고 이유를 말한다', async () => {
    시작가능 = false;
    render(<AuthoringNew service="ARW" 앱종류="GAME" on넣었다={() => {}} />);
    await screen.findByRole('button', { name: '다음' });
    다음();
    const 단추 = (await screen.findByRole('button', { name: 'fun QA' })) as HTMLButtonElement;
    expect(단추.disabled).toBe(true);
    expect(screen.getByText('게임 기능 작성이 완료되어야 선택할 수 있습니다')).toBeTruthy();
    expect((screen.getByRole('button', { name: '게임 기능' }) as HTMLButtonElement).getAttribute('aria-pressed')).toBe('true');
  });

  it('fun QA 를 고르면 자료 · 대상 서버 단계 없이 확인으로 가고 params.funQa 만 보낸다', async () => {
    render(<AuthoringNew service="ARW" 앱종류="GAME" on넣었다={() => {}} />);
    await screen.findByRole('button', { name: '다음' });
    다음();
    await waitFor(() => expect((screen.getByRole('button', { name: 'fun QA' }) as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(screen.getByRole('button', { name: 'fun QA' }));
    expect(screen.queryByRole('button', { name: 'PRD 기준' })).toBeNull();
    다음();
    expect(screen.getByText('작성 내용 확인')).toBeTruthy();
    expect(screen.queryByText(/지원 패드/)).toBeNull();
    expect(screen.getByRole('list', { name: '단계' }).textContent).not.toContain('디바이스');
    fireEvent.click(screen.getByRole('button', { name: '테스트 작성 시작' }));
    물음누름('작성 시작');

    await waitFor(() => expect(만든본문).toHaveLength(1));
    expect(만든본문[0]).toEqual({ kind: 'AUTHOR', params: { funQa: true } });
    expect(올린파일).toHaveLength(0);
  });

  it('게임이 아니면 작성 종류 칸이 없다', async () => {
    render(<AuthoringNew service="ARW" 앱종류="SCREEN" on넣었다={() => {}} />);
    await screen.findByRole('button', { name: '다음' });
    expect(screen.queryByRole('button', { name: 'fun QA' })).toBeNull();
  });
});
