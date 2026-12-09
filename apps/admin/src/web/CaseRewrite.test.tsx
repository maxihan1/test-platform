// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';

import type { 나눈결과 } from '../authoring/rewrite.js';
import { api, ApiError, type CaseRow } from './api.js';
import { 고른것다시쓰기, 케이스다시쓰기 } from './CaseRewrite.js';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function 케이스(tcId: string, 덮을것: Partial<CaseRow> = {}): CaseRow {
  return {
    tcId,
    name: `${tcId} 케이스`,
    platforms: ['android'],
    precondition: [],
    filePath: `tests/${tcId}.spec.ts`,
    paramSchema: { type: 'object', properties: {} } as unknown as CaseRow['paramSchema'],
    expectedSchema: { type: 'object', properties: {} } as unknown as CaseRow['expectedSchema'],
    isActive: true,
    scannedAt: '2026-12-06T00:00:00.000Z',
    ...덮을것,
  };
}

const 고름 = (...rows: CaseRow[]): ReadonlyMap<string, CaseRow> => new Map(rows.map((r) => [r.tcId, r]));

const 요구 = (reqId: string, text: string) => ({ reqId, axis: '예외', text });

const 나눔: 나눈결과 = {
  requests: [
    {
      id: null,
      cases: [
        { tcId: 'XEW-001', name: 'XEW-001 케이스', procId: 'XEW-TP-001', procName: '글쓰기 절차', reqs: [요구('XEW-REQ-001', '첫 요구사항 문장')] },
        { tcId: 'XEW-002', name: 'XEW-002 케이스', procId: 'XEW-TP-001', procName: '글쓰기 절차', reqs: [요구('XEW-REQ-002', '둘째 요구사항 문장')] },
      ],
    },
    { id: null, cases: [{ tcId: 'XEW-003', name: 'XEW-003 케이스', procId: null, procName: null, reqs: [요구('XEW-REQ-003', '셋째 요구사항 문장')] }] },
  ],
  excluded: { inactive: ['XEW-004'], changed: ['XEW-009'], noReq: ['XEW-005', 'XEW-006'], unconfirmed: ['XEW-007'], open: [{ tcId: 'XEW-008', requestId: 90 }] },
};

describe('목록 선택 바의 기획서대로 다시 쓰기', () => {
  it('열면 미리 보기를 받아 나눈 요청과 제외 이유를 보이고, 보내면 작성 요청 링크를 준다', async () => {
    const 호출 = vi.spyOn(api, 'authoringRewrite').mockImplementation(async (_s, _t, dryRun) =>
      dryRun ? 나눔 : { ...나눔, requests: 나눔.requests.map((r, i) => ({ ...r, id: 16301 + i })) },
    );
    const 다되면 = vi.fn();
    render(<고른것다시쓰기 service="XEW" 고른={고름(케이스('XEW-001'), 케이스('XEW-002'), 케이스('XEW-003'))} 모두={false} 건수={3} 쪽모으기={vi.fn()} 다되면={다되면} />);

    fireEvent.click(screen.getByRole('button', { name: '기획서대로 다시 쓰기' }));
    const 상자 = within(screen.getByRole('dialog'));
    expect(await 상자.findByText('3건을 작성 요청 2건으로 나눠 보냅니다 (2 · 1). 요청은 차례로 실행됩니다')).toBeTruthy();
    expect(호출).toHaveBeenCalledWith('XEW', ['XEW-001', 'XEW-002', 'XEW-003'], true);
    expect(상자.getByText('테스트 프로시저는 나누지 않고 한 요청에 담습니다')).toBeTruthy();
    expect(상자.getByText('연결된 요구사항이 없는 2건은 제외했습니다')).toBeTruthy();
    expect(상자.getByText(/확인 필요 요구사항에 연결된 1건은 제외했습니다/)).toBeTruthy();
    expect(상자.getByText('비활성 1건은 제외했습니다')).toBeTruthy();
    expect(상자.getByText('기획서가 변경되어 반영을 기다리는 1건은 제외했습니다([테스트 업데이트]에서 반영합니다)')).toBeTruthy();
    expect(상자.getByText('다른 작성 요청이 수정 중인 1건은 제외했습니다 (작성 요청 90번)')).toBeTruthy();
    expect(상자.getByText('작성 요청 1 · 2건')).toBeTruthy();
    expect(상자.getByText('XEW-TP-001')).toBeTruthy();
    expect(상자.getByText(/첫 요구사항 문장/)).toBeTruthy();

    fireEvent.click(상자.getByRole('button', { name: '다시 쓰기 요청 보내기' }));
    expect((await screen.findByRole('link', { name: '작성 요청 16301번' })).getAttribute('href')).toBe('#/authoring/16301');
    expect(screen.getByRole('link', { name: '작성 요청 16302번' })).toBeTruthy();
    expect(호출).toHaveBeenLastCalledWith('XEW', ['XEW-001', 'XEW-002', 'XEW-003'], false);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: '닫기' }));
    expect(다되면).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: '닫기' }));
    expect(다되면).toHaveBeenCalledTimes(1);
  });

  it('모두 선택이면 목록 조건의 모든 쪽을 모은 tcId 로 미리 본다', async () => {
    const 호출 = vi.spyOn(api, 'authoringRewrite').mockResolvedValue({ requests: [], excluded: { inactive: [], changed: [], noReq: [], unconfirmed: [], open: [] } });
    const 쪽모으기 = vi.fn().mockResolvedValue({ 모은: [케이스('XEW-001'), 케이스('XEW-002')], 잘렸나: true });
    render(<고른것다시쓰기 service="XEW" 고른={고름()} 모두 건수={103} 쪽모으기={쪽모으기} 다되면={() => {}} />);

    fireEvent.click(screen.getByRole('button', { name: '기획서대로 다시 쓰기' }));
    const 상자 = within(screen.getByRole('dialog'));
    expect(await 상자.findByText('다시 쓸 수 있는 케이스가 없습니다')).toBeTruthy();
    expect(호출).toHaveBeenCalledWith('XEW', ['XEW-001', 'XEW-002'], true);
    expect(상자.getByText(/앞 2건까지만 담았습니다/)).toBeTruthy();
    expect((상자.getByRole('button', { name: '다시 쓰기 요청 보내기' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('서버가 거절하면 사람 말로 적고 보내기를 막는다', async () => {
    vi.spyOn(api, 'authoringRewrite').mockRejectedValue(new ApiError(400, 'BAD_REWRITE', 'XEW-009'));
    render(<고른것다시쓰기 service="XEW" 고른={고름(케이스('XEW-009'))} 모두={false} 건수={1} 쪽모으기={vi.fn()} 다되면={() => {}} />);

    fireEvent.click(screen.getByRole('button', { name: '기획서대로 다시 쓰기' }));
    const 상자 = within(screen.getByRole('dialog'));
    expect(await 상자.findByText(/다시 쓸 수 없는 케이스가 있습니다/)).toBeTruthy();
    expect((상자.getByRole('button', { name: '다시 쓰기 요청 보내기' }) as HTMLButtonElement).disabled).toBe(true);
  });
});

describe('상세의 기획서대로 다시 쓰기', () => {
  it('눌러서 지금 기대 결과와 따를 요구사항을 두 칸으로 보이고 보낸다', async () => {
    const 한건: 나눈결과 = {
      requests: [{ id: null, cases: [{ tcId: 'XEW-001', name: '케이스', procId: 'XEW-TP-004', procName: '글쓰기', reqs: [요구('XEW-REQ-242', '서버는 같은 항목이 있는 투표를 받지 않는다')] }] }],
      excluded: { inactive: [], changed: [], noReq: [], unconfirmed: [], open: [] },
    };
    const 호출 = vi.spyOn(api, 'authoringRewrite').mockImplementation(async (_s, _t, dryRun) => (dryRun ? 한건 : { ...한건, requests: [{ ...한건.requests[0]!, id: 77 }] }));
    render(<케이스다시쓰기 row={케이스('XEW-001', { verifyStatements: ['[새 게시물] 화면 투표 옵션이 노출된다'] })} service="XEW" />);

    fireEvent.click(screen.getByRole('button', { name: '기획서대로 다시 쓰기' }));
    const 상자 = within(screen.getByRole('dialog', { name: 'XEW-001 기획서대로 다시 쓰기' }));
    expect(await 상자.findByText('지금 기대 결과')).toBeTruthy();
    expect(상자.getByText('[새 게시물] 화면 투표 옵션이 노출된다')).toBeTruthy();
    expect(상자.getByText('따를 요구사항')).toBeTruthy();
    expect(상자.getByText(/서버는 같은 항목이 있는 투표를 받지 않는다/)).toBeTruthy();
    expect(상자.getByText('테스트 프로시저 XEW-TP-004의 케이스입니다. 프로시저를 다시 실행한 뒤 PR 을 등록합니다')).toBeTruthy();
    expect(호출).toHaveBeenCalledWith('XEW', ['XEW-001'], true);

    fireEvent.click(상자.getByRole('button', { name: '다시 쓰기 요청 보내기' }));
    expect((await screen.findByRole('link', { name: '작성 요청 77번' })).getAttribute('href')).toBe('#/authoring/77');
  });

  it('제외되면 보내기 버튼 없이 이유 한 줄만 보인다', async () => {
    vi.spyOn(api, 'authoringRewrite').mockResolvedValue({ requests: [], excluded: { inactive: [], changed: [], noReq: ['XEW-001'], unconfirmed: [], open: [] } });
    render(<케이스다시쓰기 row={케이스('XEW-001')} service="XEW" />);

    fireEvent.click(screen.getByRole('button', { name: '기획서대로 다시 쓰기' }));
    const 상자 = within(screen.getByRole('dialog'));
    await waitFor(() => expect(상자.getByText('연결된 요구사항이 없는 1건은 제외했습니다')).toBeTruthy());
    expect(상자.queryByRole('button', { name: '다시 쓰기 요청 보내기' })).toBeNull();
  });

  it('비활성 케이스에는 버튼이 없다', () => {
    render(<케이스다시쓰기 row={케이스('XEW-001', { isActive: false })} service="XEW" />);
    expect(screen.queryByRole('button', { name: '기획서대로 다시 쓰기' })).toBeNull();
  });
});
