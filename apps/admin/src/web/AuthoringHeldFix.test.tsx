// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from './api.js';
import { AuthoringHeldFix } from './AuthoringHeldFix.js';

const { 읽기, 세우기 } = vi.hoisted(() => ({
  읽기: vi.fn((_s: string) => Promise.resolve({ cases: [] as { tcId: string; name: string; reason: string; env: string }[], rest: 0, open: false })),
  세우기: vi.fn((_s: string) => Promise.resolve({ id: 31, count: 2 })),
}));

vi.mock('./api.js', async () => {
  const 진짜 = await vi.importActual<typeof import('./api.js')>('./api.js');
  return { ...진짜, api: { getHeldFail: 읽기, startHeldFail: 세우기 } };
});

const 둘 = [
  { tcId: 'MDA-FN-001', name: '글쓰기', reason: '보류 — 남은 Fail(Error: 시간 초과)', env: 'qa' },
  { tcId: 'MDA-FN-002', name: '글 삭제', reason: '보류 — 남은 Fail(Error: 버튼 없음)', env: 'qa' },
];

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('남은 Fail 수정 버튼', () => {
  it('대상이 있으면 건수를 보이고, 확인 창에서 [수정 시작]을 누르면 작성을 세우고 그 번호를 넘긴다', async () => {
    읽기.mockResolvedValueOnce({ cases: 둘, rest: 0, open: false });
    const on세웠다 = vi.fn();
    render(<AuthoringHeldFix service="MDA" 목록신호="" on세웠다={on세웠다} />);
    fireEvent.click(await screen.findByRole('button', { name: '남은 Fail 수정 2건' }));
    expect(screen.getByText('남은 Fail 케이스 2건을 다시 수정합니다')).toBeTruthy();
    expect(screen.getByText('MDA-FN-002')).toBeTruthy();
    expect(screen.queryByText(/대상 서버가 다른 케이스/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '수정 시작' }));
    await waitFor(() => expect(on세웠다).toHaveBeenCalledWith(31));
    expect(세우기).toHaveBeenCalledWith('MDA');
    expect(screen.queryByText('남은 Fail 케이스 2건을 다시 수정합니다')).toBeNull();
  });

  it('열린 작성이 있거나 대상이 0건이면 버튼이 꺼진다', async () => {
    읽기.mockResolvedValueOnce({ cases: 둘, rest: 0, open: true });
    render(<AuthoringHeldFix service="MDA" 목록신호="" on세웠다={vi.fn()} />);
    const 단추 = await screen.findByRole('button', { name: '남은 Fail 수정 2건' });
    expect((단추 as HTMLButtonElement).disabled).toBe(true);
    expect(단추.getAttribute('title')).toBe('반영하지 않은 테스트 작성 요청이 있습니다');
    cleanup();
    읽기.mockResolvedValueOnce({ cases: [], rest: 0, open: false });
    render(<AuthoringHeldFix service="MDA" 목록신호="" on세웠다={vi.fn()} />);
    expect(((await screen.findByRole('button', { name: '남은 Fail 수정 0건' })) as HTMLButtonElement).disabled).toBe(true);
  });

  it('시작이 거절되면 창을 닫지 않고 이유를 보인다', async () => {
    읽기.mockResolvedValueOnce({ cases: 둘, rest: 0, open: false });
    세우기.mockRejectedValueOnce(new ApiError(409, 'NO_HELD_FAIL', ''));
    const on세웠다 = vi.fn();
    render(<AuthoringHeldFix service="MDA" 목록신호="" on세웠다={on세웠다} />);
    fireEvent.click(await screen.findByRole('button', { name: '남은 Fail 수정 2건' }));
    fireEvent.click(screen.getByRole('button', { name: '수정 시작' }));
    expect(await screen.findByText('남은 Fail 케이스가 없습니다')).toBeTruthy();
    expect(on세웠다).not.toHaveBeenCalled();
  });

  it('대상 서버가 달라 미룬 케이스가 있으면 확인 창에 그 수를 적는다', async () => {
    읽기.mockResolvedValueOnce({ cases: 둘, rest: 3, open: false });
    render(<AuthoringHeldFix service="MDA" 목록신호="" on세웠다={vi.fn()} />);
    fireEvent.click(await screen.findByRole('button', { name: '남은 Fail 수정 2건' }));
    expect(screen.getByText('대상 서버가 다른 케이스 3건은 이 작성을 반영한 뒤에 다시 수정합니다')).toBeTruthy();
  });
});
