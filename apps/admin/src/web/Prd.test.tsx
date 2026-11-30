// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from './api.js';
import { Prd } from './Prd.js';
import { 판, 로그인실패, 아이디 } from './prd.fixture.js';
import type { PrdNow } from './prdApi.js';
import type { 판정 } from './role.js';

const { 지금, 워드 } = vi.hoisted(() => ({
  지금: vi.fn((_s: string): Promise<PrdNow> => Promise.reject(new Error('판을 정하지 않았다'))),
  워드: vi.fn((_s: string): Promise<{ 파일: Blob; 머리: string | null }> => Promise.reject(new Error('워드를 정하지 않았다'))),
}));

vi.mock('./prdApi.js', () => ({ prdApi: { now: 지금, wordExport: 워드, apis: () => Promise.resolve({ apis: [] }) } }));

const 서랍 = () => screen.getAllByRole('dialog')[0]!;
const 쓰는사람: 판정 = () => true;
const 보는사람: 판정 = () => false;

beforeEach(() => {
  지금.mockReset();
  지금.mockResolvedValue(판());
  워드.mockReset();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('PRD 관리 — 머리와 할 일 칸', () => {
  it('판이 없으면 빈 화면과 첫 요구를 적는 길을 보인다', async () => {
    지금.mockResolvedValue(판({ version: 0, items: [] }));
    render(<Prd service="MKT" 할수={쓰는사람} />);
    expect(await screen.findByText('테스트 작성 요청으로 기획서를 업로드하거나, 요구사항 추가로 첫 요구사항을 직접 적습니다')).toBeTruthy();
    expect(screen.getByRole('link', { name: '테스트 작성 요청' }).getAttribute('href')).toBe('#/authoring');
    expect(screen.queryByRole('button', { name: '버전 기록' })).toBeNull();
    expect(screen.queryByRole('button', { name: '다운로드' })).toBeNull();
  });

  it('머리에서 테스트 작성으로 가는 길은 작성 쓰기가 있을 때만 있다 (점검 8.1)', async () => {
    const { unmount } = render(<Prd service="MKT" 할수={쓰는사람} />);
    expect((await screen.findByRole('link', { name: '테스트 작성 요청' })).getAttribute('href')).toBe('#/authoring');
    unmount();
    render(<Prd service="MKT" 할수={보는사람} />);
    await screen.findByText('버전 12 · 요구사항 4건');
    expect(screen.queryByRole('link', { name: '테스트 작성 요청' })).toBeNull();
  });

  it('내려받기는 한 단추로 접혀 있고, 눌러야 워드와 추적표 엑셀이 나온다 (점검 8.1)', async () => {
    render(<Prd service="MKT" 할수={쓰는사람} />);
    const 메뉴 = await screen.findByRole('button', { name: /^다운로드/ });
    expect(screen.queryByRole('button', { name: '워드 다운로드' })).toBeNull();
    fireEvent.click(메뉴);
    expect(screen.getByRole('button', { name: '워드 다운로드' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '추적표 엑셀 다운로드' })).toBeTruthy();
  });


  it('묶음 이름표에 건수와 미작성 · 보류 수를 단다 (펴고 접는 머리는 없다)', async () => {
    지금.mockResolvedValue(판({ items: [판().items[1]!] }));
    render(<Prd service="MKT" 할수={쓰는사람} />);
    await screen.findByRole('button', { name: /MKT-REQ-032/ });
    const 이름표 = document.querySelector('.toc-label')!.textContent!;
    expect(이름표).toContain('회원가입');
    expect(이름표).toContain('1건');
    expect(이름표).toContain('미작성 1');
  });

  it('확인 필요 · 반영 안 됨 · PRD 에 없는 화면 카드와 일괄 확정 · 반영 단추는 이제 없다 (결정 필요 한 곳으로 옮겼다)', async () => {
    render(<Prd service="MKT" 할수={쓰는사람} />);
    await screen.findByText('버전 12 · 요구사항 4건');
    expect(screen.queryByRole('region', { name: /^확인 필요 \d|반영 안 됨|PRD 에 없는 화면|케이스가 안 거친 API/ })).toBeNull();
    expect(screen.queryByText('확인할 요구도 테스트에 반영할 요구도 없습니다')).toBeNull();
    expect(screen.queryByRole('button', { name: /확정|테스트에 반영/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /MKT-REQ-040/ }));
    expect(screen.queryByRole('button', { name: '이 요구만 확정' })).toBeNull();
    expect(within(서랍()).getByRole('button', { name: '수정' })).toBeTruthy();
  });

  it('작성 쓰기가 없으면 고르기 · 확정 · 더하기 · 고치기가 아예 없다', async () => {
    render(<Prd service="MKT" 할수={보는사람} />);
    await screen.findByText('버전 12 · 요구사항 4건');
    expect(screen.queryAllByRole('checkbox')).toEqual([]);
    expect(screen.queryByRole('button', { name: /확정/ })).toBeNull();
    expect(screen.queryByRole('button', { name: '요구사항 추가' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /MKT-REQ-031/ }));
    expect(screen.getByText('설계 미리보기')).toBeTruthy();
    expect(screen.queryByRole('button', { name: '수정' })).toBeNull();
  });
});

describe('PRD 관리 — 전체 요구', () => {
  it('묶음이 처음부터 다 펼쳐져 있고, 줄마다 번호 · 테스트 수 · 꼬리표를 한 줄에 단다', async () => {
    render(<Prd service="MKT" 할수={쓰는사람} />);
    const 잠금줄 = await screen.findByRole('button', { name: /MKT-REQ-041/ });
    expect(screen.getAllByRole('button').filter((b) => b.hasAttribute('aria-expanded') && /MKT-REQ/.test(b.textContent ?? ''))).toEqual([]);
    for (const 번호 of ['031', '032', '040', '041']) expect(screen.getByRole('button', { name: new RegExp(`MKT-REQ-${번호}`) })).toBeTruthy();
    expect(잠금줄.textContent).toContain('사람이 수정');
    expect(잠금줄.textContent).not.toContain('반영 안 됨');
    const 로그인 = [...document.querySelectorAll('.toc-label')].find((el) => el.textContent?.includes('로그인'))!;
    expect(로그인.textContent).toContain('2건');
    expect(로그인.textContent).toMatch(/확인 필요 [1-9]/);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('줄을 누르면 서랍이 열려 근거와 판정 함수가 계산한 설계 미리보기를 보이고, 다시 누르면 닫힌다', async () => {
    render(<Prd service="MKT" 할수={쓰는사람} />);
    const 줄 = await screen.findByRole('button', { name: /MKT-REQ-031/ });
    fireEvent.click(줄);
    expect(줄.getAttribute('aria-pressed')).toBe('true');
    expect(within(서랍()).getByText('아이디: 영문 소문자·숫자 4~12자')).toBeTruthy();
    expect(['3자', '4자', '12자', '13자'].every((값) => within(서랍()).getByText(값))).toBe(true);
    expect(within(서랍()).getByText('동등 분할')).toBeTruthy();
    fireEvent.click(줄);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('상세 닫기 단추로 서랍을 닫는다', async () => {
    render(<Prd service="MKT" 할수={쓰는사람} />);
    fireEvent.click(await screen.findByRole('button', { name: /MKT-REQ-031/ }));
    fireEvent.click(within(서랍()).getByRole('button', { name: '상세 닫기' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('출처는 자료마다 상자 하나 — 머리에 자료 이름과 「N곳」, 줄마다 위치 · 원문만 (2026-11-27)', async () => {
    render(<Prd service="MKT" 할수={쓰는사람} />);
    fireEvent.click(await screen.findByRole('button', { name: /MKT-REQ-031/ }));

    const 상자 = within(서랍()).getByText('기획서.docx').closest('.prd-src-box') as HTMLElement;
    expect(within(상자).getByText('1곳')).toBeTruthy();
    expect([...상자.querySelectorAll('li')].map((li) => li.textContent)).toEqual(['REQ-MEM-001아이디: 영문 소문자·숫자 4~12자']);
    expect(within(서랍()).queryByText('자료')).toBeNull();
  });

  it('게임 화면 근거가 있으면 「출처」 옆에 서로 다른 창 수를 「게임 화면 N곳」으로 보인다 (2026-11-30)', async () => {
    const 창 = (ref: string, quote: string) => ({ from: '화면', ref, quote });
    const 게임항목 = { ...아이디, basis: [창('game:MainMenu/GuideBook', '탭 7개'), 창('game:MainMenu/GuideBook', 'Esc 로 닫기'), 창('game:BossRoom3', '고기 5')] };
    지금.mockResolvedValue(판({ items: [게임항목] }));
    render(<Prd service="MKT" 할수={쓰는사람} />);
    fireEvent.click(await screen.findByRole('button', { name: /MKT-REQ-031/ }));
    expect(within(서랍()).getByText('게임 화면 2곳')).toBeTruthy();
  });

  it('머리의 이전 · 다음은 목차 차례대로 옆 요구로 창을 바꾸고, 닫으면 지금 연 줄로 포커스가 돌아온다', async () => {
    render(<Prd service="MKT" 할수={쓰는사람} />);
    fireEvent.click(await screen.findByRole('button', { name: /MKT-REQ-031/ }));
    expect((within(서랍()).getByRole('button', { name: '이전' }) as HTMLButtonElement).disabled).toBe(true);

    fireEvent.click(within(서랍()).getByRole('button', { name: '다음' }));

    expect(within(서랍()).getByRole('navigation', { name: '위치' }).textContent).toContain('MKT-REQ-032');
    expect(screen.getByRole('button', { name: /MKT-REQ-032/ }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(within(서랍()).getByRole('button', { name: '상세 닫기' }));
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /MKT-REQ-032/ }));
  });

  it('왼쪽 목차의 묶음을 누르면 그 묶음으로 가고 지금 보는 묶음이 표시된다', async () => {
    render(<Prd service="MKT" 할수={쓰는사람} />);
    const 목차 = await screen.findByRole('navigation', { name: '기능 묶음 목차' });
    const 회원가입 = within(목차).getByRole('button', { name: /^회원가입/ });
    const 로그인 = within(목차).getByRole('button', { name: /^로그인/ });
    fireEvent.click(회원가입);
    expect(회원가입.getAttribute('aria-current')).toBe('true');
    expect(로그인.getAttribute('aria-current')).toBeNull();
    fireEvent.click(로그인);
    expect(로그인.getAttribute('aria-current')).toBe('true');
    expect(회원가입.getAttribute('aria-current')).toBeNull();
  });

  it('묶음이 하나뿐이면 목차를 그리지 않는다', async () => {
    지금.mockResolvedValue(판({ items: 판().items.slice(0, 2) }));
    render(<Prd service="MKT" 할수={쓰는사람} />);
    await screen.findByRole('button', { name: /MKT-REQ-031/ });
    expect(screen.queryByRole('navigation', { name: '기능 묶음 목차' })).toBeNull();
  });

  it('상태 칩을 누르면 그 줄만 남고, 다시 누르거나 「전체」를 누르면 풀린다', async () => {
    render(<Prd service="MKT" 할수={쓰는사람} />);
    await screen.findByRole('button', { name: /MKT-REQ-031/ });
    expect(screen.getByRole('button', { name: '전체 4' }).getAttribute('aria-pressed')).toBe('true');
    expect((screen.getByRole('button', { name: 'Fail 0' }) as HTMLButtonElement).disabled).toBe(true);
    const 미작성 = screen.getByRole('button', { name: '미작성 4' });
    fireEvent.click(screen.getByRole('button', { name: '확인 필요 2' }));
    expect(screen.queryByRole('button', { name: /MKT-REQ-031/ })).toBeNull();
    expect(screen.getByRole('button', { name: /MKT-REQ-032/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /MKT-REQ-040/ })).toBeTruthy();
    fireEvent.click(미작성);
    expect(미작성.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(미작성);
    expect(screen.getByRole('button', { name: /MKT-REQ-031/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '확인 필요 2' }));
    fireEvent.click(screen.getByRole('button', { name: '전체 4' }));
    expect(screen.getByRole('button', { name: /MKT-REQ-031/ })).toBeTruthy();
  });

  it('미작성 칩은 테스트가 없는 줄만 남긴다 — 테스트가 있는 줄은 빠진다', async () => {
    지금.mockResolvedValue(판({ cases: { 'MKT-REQ-031': [{ tcId: 'MKT-FN-001', axis: '정상', techniques: [], platforms: ['desktop'] }] } }));
    render(<Prd service="MKT" 할수={쓰는사람} />);
    await screen.findByRole('button', { name: /MKT-REQ-031/ });
    fireEvent.click(screen.getByRole('button', { name: '미작성 3' }));
    expect(screen.queryByRole('button', { name: /MKT-REQ-031/ })).toBeNull();
    expect(screen.getAllByRole('button', { name: /MKT-REQ-0\d\d/ })).toHaveLength(3);
  });

  it('찾으면 맞은 줄만 남기고, 없으면 그렇게 말한다', async () => {
    render(<Prd service="MKT" 할수={쓰는사람} />);
    const 칸 = await screen.findByRole('textbox', { name: '요구사항 문장 · 번호 검색' });
    fireEvent.change(칸, { target: { value: '잠긴다' } });
    expect(screen.getByRole('button', { name: /MKT-REQ-041/ })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /MKT-REQ-031/ })).toBeNull();
    fireEvent.change(칸, { target: { value: '없는 말' } });
    expect(screen.getByText('찾는 요구사항이 없습니다')).toBeTruthy();
  });

  it('케이스 목록의 요구 번호에서 오면 그 줄의 서랍이 열려 있고 그 줄에 초점을 둔다 (도메인/카탈로그 §8.1 「맥락」)', async () => {
    render(<Prd service="MKT" 할수={쓰는사람} 여기="MKT-REQ-041" />);
    const 줄 = await screen.findByRole('button', { name: /MKT-REQ-041/ });
    expect(줄.getAttribute('aria-pressed')).toBe('true');
    expect(줄.classList.contains('prd-open')).toBe(true);
    await waitFor(() => expect(document.activeElement).toBe(줄));
    expect(within(서랍()).getByText('5회 연속 실패 시 10분 잠금')).toBeTruthy();
    expect(screen.getByRole('button', { name: /MKT-REQ-031/ }).getAttribute('aria-pressed')).toBe('false');
  });

  it('현재 버전에 없는 번호로 오면 아무 서랍도 열지 않는다', async () => {
    render(<Prd service="MKT" 할수={쓰는사람} 여기="MKT-REQ-999" />);
    await screen.findByRole('button', { name: /MKT-REQ-031/ });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('로그인 묶음의 두 근거를 다 보인다 — 문서끼리 달라 확인 필요가 된 항목', async () => {
    render(<Prd service="MKT" 할수={쓰는사람} />);
    fireEvent.click(await screen.findByRole('button', { name: /MKT-REQ-040/ }));
    for (const b of 로그인실패.basis) expect(within(서랍()).getByText(b.quote)).toBeTruthy();
  });
});

describe('PRD 관리 — 워드로 내려받기', () => {
  it('보기 권한만 있어도 받고, 받는 동안 막고, 서버가 준 이름으로 저장한다', async () => {
    let 끝내기: (값: { 파일: Blob; 머리: string | null }) => void = () => undefined;
    워드.mockReturnValue(new Promise((r) => (끝내기 = r)));
    Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:prd'), revokeObjectURL: vi.fn() });
    const 누름 = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    render(<Prd service="MKT" 할수={보는사람} />);

    fireEvent.click(await screen.findByRole('button', { name: /^다운로드/ }));
    fireEvent.click(screen.getByRole('button', { name: '워드 다운로드' }));
    expect(워드).toHaveBeenCalledWith('MKT');
    expect(screen.getByRole('button', { name: /^만드는 중/ })).toHaveProperty('disabled', true);

    끝내기({ 파일: new Blob(['x']), 머리: 'attachment; filename="MKT-PRD-v12.docx"' });
    await vi.waitFor(() => expect(누름).toHaveBeenCalledOnce());
    expect((누름.mock.contexts[0] as HTMLAnchorElement).download).toBe('MKT-PRD-v12.docx');
    expect(screen.getByRole('button', { name: /^다운로드/ })).toHaveProperty('disabled', false);
    누름.mockRestore();
  });

  it('거절당하면 알림 줄에 까닭을 띄우고 저장하지 않는다', async () => {
    워드.mockRejectedValue(new ApiError(403, 'FORBIDDEN', 'authoring:read', []));
    const 누름 = vi.spyOn(HTMLAnchorElement.prototype, 'click');
    render(<Prd service="MKT" 할수={보는사람} />);

    fireEvent.click(await screen.findByRole('button', { name: /^다운로드/ }));
    fireEvent.click(screen.getByRole('button', { name: '워드 다운로드' }));
    expect((await screen.findByRole('status')).className).toBe('prd-note bad');
    expect(누름).not.toHaveBeenCalled();
    누름.mockRestore();
  });
});

describe('PRD 관리 — 찾기 글자는 주소에 남는다', () => {
  it('주소의 찾기 글자로 처음부터 거르고, 고치면 방문 기록을 쌓지 않고 주소를 고친다', async () => {
    window.history.replaceState(null, '', `#/prd?${new URLSearchParams({ q: '비밀번호' })}`);
    render(<Prd service="MKT" 할수={쓰는사람} />);
    const 칸 = (await screen.findByRole('textbox', { name: '요구사항 문장 · 번호 검색' })) as HTMLInputElement;
    expect(칸.value).toBe('비밀번호');
    expect(screen.queryByText(/MKT-REQ-031/)).toBeNull();

    const 길이 = window.history.length;
    fireEvent.change(칸, { target: { value: '' } });
    // 맨 PRD 는 애플리케이션을 단다 (WEB-F8-02)
    expect(window.location.hash).toBe('#/prd?service=MKT');
    expect(window.history.length).toBe(길이);
    window.history.replaceState(null, '', '#/');
  });
});
