// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Explore, 다시읽기 } from './Explore.js';
import { 가짜서버, 목록, 목표, 상세, 줄, 직접 } from './explore.fixture.js';

let 서버: ReturnType<typeof 가짜서버>;
const 원래간격 = { ...다시읽기 };

beforeEach(() => {
  서버 = 가짜서버();
  sessionStorage.clear();
  다시읽기.AI일ms = 15;
  다시읽기.탐색ms = 15;
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  Object.assign(다시읽기, 원래간격);
});

const 그린다 = (쓰나 = true) => render(<Explore service="CAT" 쓰나={쓰나} />);
const 버튼 = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name });
const 체크 = (name: RegExp) => screen.getByRole<HTMLInputElement>('checkbox', { name });
const 창 = () => within(screen.getByRole('dialog'));
/** 버튼을 누르고 확인 창에서 같은 일을 한 번 더 누른다 */
const 누른다 = (name: string, 확인 = name) => {
  fireEvent.click(버튼(name));
  fireEvent.click(창().getByRole('button', { name: 확인 }));
};
const 여럿 = (수: number, 시작 = 1) => Array.from({ length: 수 }, (_, i) => 목표(시작 + i));
const 만드는중 = { status: 'RUNNING' as const, error: null, finishedAt: null, stale: false };

describe('[탐색] 후보 제안 (도메인/탐색적테스트 §8.22)', () => {
  it('배운 데이터가 없으면 안내 한 줄뿐이고 버튼이 없다', async () => {
    서버.목록 = 목록({ learned: false });
    그린다();
    expect(await screen.findByText('배운 데이터가 없습니다. 테스트 작성을 먼저 진행하세요')).toBeTruthy();
    expect(screen.queryAllByRole('button')).toEqual([]);
  });

  it('후보가 없으면 [후보 제안]을 보이고, 만드는 동안 다시 읽다가 완료되면 목록이 나온다', async () => {
    서버.목록 = 목록({ suggest: { status: 'NONE', error: null, finishedAt: null, stale: false } });
    서버.뒤 = () => (서버.목록 = 목록({ suggest: 만드는중 }));
    그린다();
    expect(await screen.findByText('목표 후보가 없습니다')).toBeTruthy();
    누른다('후보 제안');
    expect(await screen.findByText('AI가 후보를 만드는 중입니다')).toBeTruthy();
    expect(서버.변경들()).toEqual([{ method: 'POST', path: '/api/explore/suggest?service=CAT', body: {} }]);
    서버.목록 = 목록({ goals: 여럿(2) });
    expect(await screen.findByText('후보 1')).toBeTruthy();
    expect(screen.queryByText('AI가 후보를 만드는 중입니다')).toBeNull();
  });

  it('다른 화면에 갔다 와도 만드는 중이 이어지고, 그동안 [탐색 시작]과 [후보 다시 제안]이 잠긴다', async () => {
    서버.목록 = 목록({ suggest: 만드는중, goals: 여럿(2) });
    그린다();
    fireEvent.click(await screen.findByRole('checkbox', { name: /후보 1/ }));
    cleanup();
    그린다();
    expect(await screen.findByText('AI가 후보를 만드는 중입니다')).toBeTruthy();
    expect(체크(/후보 1/).checked).toBe(true);
    expect(버튼('탐색 시작').disabled).toBe(true);
    expect(버튼('후보 다시 제안').disabled).toBe(true);
  });

  it('제안이 실패하면 이유를 보이고 이전 후보를 그대로 둔다', async () => {
    서버.목록 = 목록({ suggest: { status: 'FAILED', error: '작성 에이전트가 꺼져 있습니다', finishedAt: null, stale: false }, goals: 여럿(1) });
    그린다();
    expect((await screen.findByRole('alert')).textContent).toBe('후보를 만들지 못했습니다 · 작성 에이전트가 꺼져 있습니다');
    expect(screen.getByText('후보 1')).toBeTruthy();
    expect(버튼('후보 다시 제안').disabled).toBe(false);
  });

  it.each(['DONE', 'FAILED'] as const)('오래된 후보면 목록 위에 알린다. 다시 제안하다 실패해도 같다 (%s)', async (status) => {
    서버.목록 = 목록({ suggest: { status, error: null, finishedAt: null, stale: true }, goals: 여럿(1) });
    그린다();
    expect(await screen.findByText('최근 탐색 결과를 반영하지 않은 후보입니다')).toBeTruthy();
    expect(버튼('후보 다시 제안')).toBeTruthy();
  });
});

describe('[탐색] 목표 목록', () => {
  it('직접 추가한 것과 후보 10개만 먼저 보이고 [더 보기]로 편다', async () => {
    서버.목록 = 목록({ goals: [직접(100, { state: 'READY' }), ...여럿(19)] });
    그린다();
    await screen.findByText('직접 100');
    expect(screen.getAllByRole('checkbox')).toHaveLength(11);
    fireEvent.click(버튼('20개 중 11개 · 더 보기'));
    expect(screen.getAllByRole('checkbox')).toHaveLength(20);
    expect(screen.queryByRole('button', { name: /더 보기/ })).toBeNull();
  });

  it('선택한 목표가 접힌 줄에 있으면 처음부터 펴고, 그 선택을 풀어도 다시 접지 않는다', async () => {
    서버.목록 = 목록({ goals: 여럿(12) });
    sessionStorage.setItem('explore:CAT', JSON.stringify({ 고른: [12], 추가: null, 수정: null }));
    그린다();
    await screen.findByText('후보 12');
    expect(체크(/후보 12/).checked).toBe(true);
    fireEvent.click(체크(/후보 12/));
    expect(screen.getByText('후보 12')).toBeTruthy();
    expect(screen.getByText('0개 선택 · 12개 중')).toBeTruthy();
  });

  it('목록에서 없어진 목표의 선택은 세지 않는다', async () => {
    서버.목록 = 목록({ goals: 여럿(2) });
    sessionStorage.setItem('explore:CAT', JSON.stringify({ 고른: [1, 77], 추가: null, 수정: null }));
    그린다();
    expect(await screen.findByText('목표 1개 선택')).toBeTruthy();
  });

  it('실행 read 만 있으면 변경하는 버튼 · 선택 칸 · 시작 막대가 없고 목표와 검토 결과는 보인다', async () => {
    서버.목록 = 목록({ goals: [직접(100), 직접(101, { state: 'REVIEWING', failed: true }), 직접(102, { state: 'READY', why: '' }), ...여럿(2)], runs: [줄(17004)] });
    그린다(false);
    expect(await screen.findByText('후보 1')).toBeTruthy();
    expect(screen.getByText('CAT-FN-PLANT-003')).toBeTruthy();
    expect(screen.queryAllByRole('button')).toEqual([]);
    expect(screen.queryAllByRole('checkbox')).toEqual([]);
    expect(screen.queryByRole('toolbar')).toBeNull();
  });
});

describe('[탐색] 목표 직접 추가와 AI 검토', () => {
  it('적은 글로 검토를 요청하고 입력을 닫는다. 빈 글은 보내지 못한다', async () => {
    서버.목록 = 목록({ goals: 여럿(1) });
    서버.뒤 = () => (서버.목록 = 목록({ goals: [직접(5, { title: '창 크기 변경', state: 'REVIEWING' }), 목표(1)] }));
    그린다();
    await screen.findByText('후보 1');
    fireEvent.click(버튼('목표 직접 추가'));
    expect(버튼('검토 요청').disabled).toBe(true);
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '  창 크기 변경 ' } });
    누른다('검토 요청');
    expect(await screen.findByText('AI가 검토하는 중입니다')).toBeTruthy();
    expect(서버.변경들()).toEqual([{ method: 'POST', path: '/api/explore/goals?service=CAT', body: { text: '창 크기 변경' } }]);
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('적는 도중에 다른 목표의 검토가 완료되어 다시 그려져도 적던 글과 포커스가 남는다', async () => {
    서버.목록 = 목록({ goals: [직접(5, { state: 'REVIEWING' })] });
    그린다();
    await screen.findByText('AI가 검토하는 중입니다');
    fireEvent.click(버튼('목표 직접 추가'));
    const 입력 = screen.getByRole<HTMLInputElement>('textbox');
    fireEvent.change(입력, { target: { value: '쓰던 글' } });
    서버.목록 = 목록({ goals: [직접(5)] });
    expect(await screen.findByText('AI 검토 결과')).toBeTruthy();
    expect(screen.getByRole('textbox')).toBe(입력);
    expect(입력.value).toBe('쓰던 글');
    expect(document.activeElement).toBe(입력);
    // 다른 화면에 갔다 와도 남는다
    cleanup();
    그린다();
    expect((await screen.findByRole<HTMLInputElement>('textbox')).value).toBe('쓰던 글');
  });

  it('다시 읽기가 한 번 실패해도 적던 글이 남고, 이유를 보이다가 다음 읽기가 되면 지운다', async () => {
    서버.목록 = 목록({ goals: [직접(5, { state: 'REVIEWING' })] });
    그린다();
    await screen.findByText('AI가 검토하는 중입니다');
    fireEvent.click(버튼('목표 직접 추가'));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '쓰던 글' } });
    서버.거절['GET /api/explore'] = { status: 403, body: { error: 'SERVICE_FORBIDDEN' } };
    expect((await screen.findByRole('alert')).textContent).toContain('이 애플리케이션에 배정받지 않았습니다');
    expect(screen.getByRole<HTMLInputElement>('textbox').value).toBe('쓰던 글');
    서버.거절 = {};
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
  });

  it('[확정]하면 선택할 수 있는 목표가 되고 바로 선택된다', async () => {
    서버.목록 = 목록({ goals: [직접(5)] });
    서버.뒤 = () => (서버.목록 = 목록({ goals: [직접(5, { state: 'READY' })] }));
    그린다();
    await screen.findByText('AI 검토 결과');
    expect(체크(/확정하기 전에는/).disabled).toBe(true);
    누른다('확정');
    await waitFor(() => expect(체크(/직접 5/).checked).toBe(true));
    expect(서버.변경들()).toEqual([{ method: 'PATCH', path: '/api/explore/goals/5', body: { confirm: true } }]);
  });

  it('탐색 방법이나 볼 것이 비면 [확정]을 잠그고 되묻는 글을 보인다. 둘 다 있으면 되묻는 글이 있어도 확정할 수 있다', async () => {
    서버.목록 = 목록({ goals: [직접(5, { how: '', watch: '', why: '', question: '어느 맵에서 볼까요?' })] });
    그린다();
    expect(await screen.findByText('어느 맵에서 볼까요?')).toBeTruthy();
    expect(버튼('확정').disabled).toBe(true);
    expect(screen.queryByText('탐색 방법')).toBeNull();
    cleanup();
    서버.목록 = 목록({ goals: [직접(5, { question: '어느 맵에서 볼까요?' })] });
    그린다();
    expect(await screen.findByText('어느 맵에서 볼까요?')).toBeTruthy();
    expect(버튼('확정').disabled).toBe(false);
  });

  it('[수정]은 처음 적은 글을 채워 주고 같은 목표를 다시 검토한다', async () => {
    서버.목록 = 목록({ goals: [직접(5)] });
    그린다();
    fireEvent.click(await screen.findByRole('button', { name: '수정' }));
    const 입력 = screen.getByRole<HTMLInputElement>('textbox', { name: '수정할 목표' });
    expect(입력.value).toBe('적은 글 5');
    fireEvent.change(입력, { target: { value: '다시 적은 글' } });
    누른다('검토 요청');
    await waitFor(() => expect(서버.변경들()).toEqual([{ method: 'PATCH', path: '/api/explore/goals/5', body: { text: '다시 적은 글' } }]));
  });

  it('추가할 글을 적다가 다른 목표를 [수정]해도 적던 글이 남아, 닫으면 다시 나온다', async () => {
    서버.목록 = 목록({ goals: [직접(5), 직접(6)] });
    그린다();
    await screen.findByText('직접 5');
    fireEvent.click(버튼('목표 직접 추가'));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '쓰던 글' } });
    fireEvent.click(screen.getAllByRole('button', { name: '수정' })[0]!);
    expect(screen.getByRole<HTMLInputElement>('textbox').value).toBe('적은 글 5');
    // 수정하는 동안에는 다른 입력을 열 수 없다. 열리면 수정하던 글이 사라진다
    expect(screen.getAllByRole<HTMLButtonElement>('button', { name: '수정' }).map((b) => b.disabled)).toEqual([true, true]);
    expect(버튼('목표 직접 추가').disabled).toBe(true);
    fireEvent.click(버튼('취소'));
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: '직접 추가할 목표' }).value).toBe('쓰던 글');
  });

  it('수정하던 목표를 다른 사람이 삭제했으면 적은 글을 직접 추가로 보낸다', async () => {
    sessionStorage.setItem('explore:CAT', JSON.stringify({ 고른: [], 추가: null, 수정: { id: 5, 글: '다시 적은 글' } }));
    서버.목록 = 목록({ goals: 여럿(1) });
    그린다();
    await screen.findByRole('textbox', { name: '직접 추가할 목표' });
    누른다('검토 요청');
    await waitFor(() => expect(서버.변경들()).toEqual([{ method: 'POST', path: '/api/explore/goals?service=CAT', body: { text: '다시 적은 글' } }]));
    await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull());
  });

  it('검토가 실패하면 같은 글로 [다시 검토 요청]하고, 그때 적던 다른 글은 남는다', async () => {
    서버.목록 = 목록({ goals: [직접(5, { state: 'REVIEWING', failed: true })] });
    그린다();
    expect(await screen.findByText('AI 검토에 실패했습니다')).toBeTruthy();
    fireEvent.click(버튼('목표 직접 추가'));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '다른 글' } });
    누른다('다시 검토 요청', '검토 요청');
    await waitFor(() => expect(서버.변경들()).toEqual([{ method: 'PATCH', path: '/api/explore/goals/5', body: { text: '적은 글 5' } }]));
    expect(screen.getByRole<HTMLInputElement>('textbox').value).toBe('다른 글');
  });

  it('[삭제]는 확인한 뒤에만 보낸다', async () => {
    서버.목록 = 목록({ goals: [직접(5)] });
    서버.뒤 = () => (서버.목록 = 목록());
    그린다();
    fireEvent.click(await screen.findByRole('button', { name: '삭제' }));
    fireEvent.click(창().getByRole('button', { name: '취소' }));
    expect(서버.변경들()).toEqual([]);
    누른다('삭제');
    await waitFor(() => expect(screen.queryByText('직접 5')).toBeNull());
    expect(서버.변경들()).toEqual([{ method: 'DELETE', path: '/api/explore/goals/5', body: undefined }]);
  });

  it('확정한 직접 추가 목표에만 [수정] · [삭제]가 있고, 눌러도 선택이 변경되지 않는다', async () => {
    서버.목록 = 목록({ goals: [직접(5, { state: 'READY' }), 목표(1)] });
    그린다();
    fireEvent.click(await screen.findByRole('checkbox', { name: /직접 5/ }));
    const 줄들 = within(screen.getByRole('list', { name: '탐색 목표' })).getAllByRole('listitem');
    expect(줄들.map((li) => within(li).queryAllByRole('button').map((b) => b.textContent))).toEqual([['수정', '삭제'], []]);
    fireEvent.click(버튼('수정'));
    expect(체크(/직접 5/).checked).toBe(true);
    fireEvent.click(버튼('취소'));
    fireEvent.click(버튼('삭제'));
    fireEvent.click(창().getByRole('button', { name: '취소' }));
    expect(체크(/직접 5/).checked).toBe(true);
    expect(서버.변경들()).toEqual([]);
  });

  it('확정한 목표를 다시 검토하면 선택이 풀리고, 다른 사람이 확정해도 저절로 선택되지 않는다', async () => {
    서버.목록 = 목록({ goals: [직접(5, { state: 'READY' })] });
    서버.뒤 = () => (서버.목록 = 목록({ goals: [직접(5, { state: 'REVIEWING' })] }));
    그린다();
    fireEvent.click(await screen.findByRole('checkbox', { name: /직접 5/ }));
    fireEvent.click(버튼('수정'));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '다시 적은 글' } });
    fireEvent.click(버튼('검토 요청'));
    expect(창().getByText('이미 확정한 목표입니다. 다시 검토하는 동안 선택이 풀리고, 다시 확정해야 선택할 수 있습니다')).toBeTruthy();
    fireEvent.click(창().getByRole('button', { name: '검토 요청' }));
    expect(await screen.findByText('AI가 검토하는 중입니다')).toBeTruthy();
    expect(서버.변경들()).toEqual([{ method: 'PATCH', path: '/api/explore/goals/5', body: { text: '다시 적은 글' } }]);
    expect(체크(/확정하기 전에는/).disabled).toBe(true);
    서버.목록 = 목록({ goals: [직접(5, { state: 'READY' })] });
    await waitFor(() => expect(체크(/직접 5/).disabled).toBe(false));
    expect(체크(/직접 5/).checked).toBe(false);
  });

  it('확정한 목표를 삭제하면 선택에서도 빠진다', async () => {
    서버.목록 = 목록({ goals: [직접(5, { state: 'READY' }), 목표(1)] });
    서버.뒤 = () => (서버.목록 = 목록({ goals: [목표(1)] }));
    그린다();
    fireEvent.click(await screen.findByRole('checkbox', { name: /직접 5/ }));
    누른다('삭제');
    await waitFor(() => expect(screen.queryByText('직접 5')).toBeNull());
    expect(screen.getByText('목표 0개 선택')).toBeTruthy();
    expect(서버.변경들()).toEqual([{ method: 'DELETE', path: '/api/explore/goals/5', body: undefined }]);
  });
});

describe('[탐색 시작]', () => {
  it('확인 창이 실행할 목표를 모두 보이고 확정하지 않은 목표를 알린다. 보내는 순서는 선택한 순서가 아니라 목록의 순서다', async () => {
    서버.목록 = 목록({ goals: [직접(100), 직접(101, { state: 'READY' }), ...여럿(3)] });
    그린다();
    fireEvent.click(await screen.findByRole('checkbox', { name: /후보 3/ }));
    fireEvent.click(체크(/후보 1/));
    fireEvent.click(체크(/직접 101/));
    fireEvent.click(버튼('탐색 시작'));
    expect(창().getAllByRole('listitem').map((li) => li.textContent)).toEqual(['직접 101', '후보 1', '후보 3']);
    expect(창().getByText('목표마다 최대 60분 플레이하고, 결함 의심이 있으면 재현 확인에 최대 60분을 더 씁니다')).toBeTruthy();
    expect(창().getByText('확정하지 않은 목표 1개는 실행하지 않습니다')).toBeTruthy();
    fireEvent.click(창().getByRole('button', { name: '탐색 시작' }));
    await waitFor(() => expect(서버.변경들()).toEqual([{ method: 'POST', path: '/api/explore/runs?service=CAT', body: { goals: [101, 1, 3] } }]));
  });

  it('선택한 것이 없으면 잠기고, 10개를 넘으면 잠그고 이유를 적는다', async () => {
    서버.목록 = 목록({ goals: 여럿(11) });
    그린다();
    await screen.findByText('후보 1');
    expect(버튼('탐색 시작').disabled).toBe(true);
    fireEvent.click(버튼('11개 중 10개 · 더 보기'));
    for (const 칸 of screen.getAllByRole('checkbox').slice(0, 10)) fireEvent.click(칸);
    expect(버튼('탐색 시작').disabled).toBe(false);
    fireEvent.click(체크(/후보 11/));
    expect(버튼('탐색 시작').disabled).toBe(true);
    expect(screen.getByText('목표 11개 선택 · 한 번에 10개까지 실행합니다')).toBeTruthy();
  });

  it('확인 버튼을 두 번 눌러도 요청은 한 번이고, 답이 올 때까지 [탐색 시작]이 잠긴다', async () => {
    서버.목록 = 목록({ goals: 여럿(1) });
    let 풀기 = (): void => undefined;
    서버.기다림 = new Promise((r) => (풀기 = r));
    그린다();
    fireEvent.click(await screen.findByRole('checkbox', { name: /후보 1/ }));
    fireEvent.click(버튼('탐색 시작'));
    const 확인 = 창().getByRole('button', { name: '탐색 시작' });
    // 같은 그리기 안에서 두 번 눌린 때다. 창이 닫히기 전에 두 번째가 온다
    확인.click();
    확인.click();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(버튼('탐색 시작').disabled).toBe(true);
    풀기();
    await waitFor(() => expect(서버.읽은번).toBe(2));
    expect(서버.변경들()).toHaveLength(1);
  });

  it('시작은 되었는데 바로 뒤의 읽기가 실패하면 될 때까지 다시 읽어 진행 화면을 보인다', async () => {
    서버.목록 = 목록({ goals: 여럿(1) });
    서버.뒤 = () => {
      서버.목록 = 목록({ runs: [줄(900, { status: 'PENDING' })] });
      서버.상세 = 상세(900, { status: 'PENDING' });
      서버.거절['GET /api/explore'] = { status: 500, body: { error: '500' } };
    };
    그린다();
    fireEvent.click(await screen.findByRole('checkbox', { name: /후보 1/ }));
    누른다('탐색 시작');
    await screen.findByRole('alert');
    서버.거절 = {};
    expect(await screen.findByText('대기 중 · 탐색 #900')).toBeTruthy();
  });

  it('거절되면 이유를 보이고 선택은 남는다. 내부 번호는 붙이지 않는다', async () => {
    서버.목록 = 목록({ goals: 여럿(1) });
    서버.거절['POST /api/explore/runs'] = { status: 409, body: { error: 'GOAL_NOT_READY', detail: [31, 32] } };
    그린다();
    fireEvent.click(await screen.findByRole('checkbox', { name: /후보 1/ }));
    누른다('탐색 시작');
    expect((await screen.findByRole('alert')).textContent).toBe('확정하지 않은 목표가 있어 탐색을 시작할 수 없습니다');
    expect(체크(/후보 1/).checked).toBe(true);
    // 거절된 화면은 오래된 것일 때가 많아 다시 읽는다
    expect(서버.읽은번).toBe(2);
    서버.거절['POST /api/explore/runs'] = { status: 403, body: { error: 'SERVICE_FORBIDDEN' } };
    await waitFor(() => expect(버튼('탐색 시작').disabled).toBe(false));
    누른다('탐색 시작');
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('이 애플리케이션에 배정받지 않았습니다'));
  });
});
