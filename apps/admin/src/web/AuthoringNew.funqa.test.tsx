// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthoringNew } from './AuthoringNew.js';
import { 물음누름 } from './startConfirm.fixture.js';

const 만든본문: unknown[] = [];
const 올린파일: unknown[] = [];
let 시작가능 = true;
const 선택지 = {
  maps: [
    { key: 'stage:Winter', name: '소심한 눈사람', level: '쉬움' },
    { key: 'stage:Forest', name: '조용한 숲', level: '쉬움' },
    { key: 'stage:Desert', name: '뜨거운 사막', level: '보통' },
  ],
  players: [1, 2, 3, 4],
};

vi.mock('./api.js', async () => {
  const 진짜 = await vi.importActual<typeof import('./api.js')>('./api.js');
  return {
    ...진짜,
    api: {
      getFunQa: () => Promise.resolve({ canStart: 시작가능, options: 선택지, request: null, report: null }),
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

  const pick까지 = async () => {
    render(<AuthoringNew service="ARW" 앱종류="GAME" on넣었다={() => {}} />);
    await screen.findByRole('button', { name: '다음' });
    다음();
    await waitFor(() => expect((screen.getByRole('button', { name: 'fun QA' }) as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(screen.getByRole('button', { name: 'fun QA' }));
    expect(screen.queryByRole('button', { name: 'PRD 기준' })).toBeNull();
    다음();
    await screen.findByText('맵 · 인원 선택');
  };
  const 맵체크 = (이름: string) => screen.getByRole('checkbox', { name: new RegExp(이름) }) as HTMLInputElement;

  it('fun QA 를 고르면 맵 · 인원 단계가 나오고 기본은 맵 전부 · 인원 첫 값이다', async () => {
    await pick까지();
    expect(screen.getByRole('list', { name: '단계' }).textContent).toContain('맵 · 인원');
    expect(screen.getByRole('list', { name: '단계' }).textContent).not.toContain('디바이스');
    expect(screen.getByText('3곳 선택 · 3곳 중')).toBeTruthy();
    expect(맵체크('소심한 눈사람').checked).toBe(true);
    expect((screen.getByRole('checkbox', { name: '1P' }) as HTMLInputElement).checked).toBe(true);
    expect((screen.getByRole('checkbox', { name: '2P' }) as HTMLInputElement).checked).toBe(false);
    expect(screen.getByText('맵 3곳 × 인원 1개 · 예상 소요 시간 약 1분')).toBeTruthy();
    expect((screen.getByRole('button', { name: '다음' }) as HTMLButtonElement).disabled).toBe(false);
  });

  it('맵이나 인원이 0개면 다음이 꺼지고 이유를 말한다', async () => {
    await pick까지();
    fireEvent.click(screen.getByRole('button', { name: '전체 해제' }));
    expect((screen.getByRole('button', { name: '다음' }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText('선택한 맵 또는 인원이 없습니다')).toBeTruthy();
    expect(screen.getByText('맵과 인원을 하나 이상 선택해야 다음으로 넘어갈 수 있습니다')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '전체 선택' }));
    fireEvent.click(screen.getByRole('checkbox', { name: '1P' }));
    expect((screen.getByRole('button', { name: '다음' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('난이도 칩은 그 난이도 맵이 다 켜져 있으면 끄고 아니면 켠다', async () => {
    await pick까지();
    const 쉬움 = screen.getByRole('button', { name: '쉬움' });
    expect(쉬움.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(쉬움);
    expect(쉬움.getAttribute('aria-pressed')).toBe('false');
    expect(맵체크('소심한 눈사람').checked).toBe(false);
    expect(맵체크('뜨거운 사막').checked).toBe(true);
    fireEvent.click(쉬움);
    expect(맵체크('조용한 숲').checked).toBe(true);
  });

  it('고른 맵 · 인원을 params 로 보내고 확인 단계에 맵 · 인원 · 예상 시간을 보인다', async () => {
    await pick까지();
    fireEvent.click(screen.getByRole('button', { name: '쉬움' }));
    fireEvent.click(screen.getByRole('checkbox', { name: '3P' }));
    fireEvent.click(screen.getByRole('checkbox', { name: '2P' }));
    // 맵 1곳 × (4.96 + 13.05) ÷ 4 = 4.5 분
    expect(screen.getByText('맵 1곳 × 인원 3개 · 예상 소요 시간 약 5분')).toBeTruthy();
    다음();
    expect(screen.getByText('작성 내용 확인')).toBeTruthy();
    expect(screen.queryByText(/지원 패드/)).toBeNull();
    expect(screen.getByText('1곳 · 뜨거운 사막')).toBeTruthy();
    expect(screen.getByText('1P · 2P · 3P')).toBeTruthy();
    expect(screen.getByText('지도 데이터로 맵 · 인원마다 시뮬레이션해 fun QA 리포트를 작성합니다')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '테스트 작성 시작' }));
    물음누름('작성 시작');

    await waitFor(() => expect(만든본문).toHaveLength(1));
    expect(만든본문[0]).toEqual({ kind: 'AUTHOR', params: { funQa: true, maps: ['stage:Desert'], players: [1, 2, 3] } });
    expect(올린파일).toHaveLength(0);
  });

  it('게임이 아니면 작성 종류 칸이 없다', async () => {
    render(<AuthoringNew service="ARW" 앱종류="SCREEN" on넣었다={() => {}} />);
    await screen.findByRole('button', { name: '다음' });
    expect(screen.queryByRole('button', { name: 'fun QA' })).toBeNull();
  });
});
