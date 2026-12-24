// @vitest-environment jsdom
// 실행 기록 › 호환성 결과 화면 검사 (도메인/호환성 §8.17 ④)

import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';

import { compatApi } from './compatApi.js';
import { CompatResult } from './CompatResult.js';
import { 결과, 상태, 카드 } from './compatRun.fixture.js';
import { 물음누름 } from './startConfirm.fixture.js';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

async function 그리기(쓰나 = true, 덮 = 결과()) {
  const 읽기 = vi.spyOn(compatApi, 'run').mockResolvedValue(덮);
  render(<CompatResult runId={21107} service="DMA" 쓰나={쓰나} />);
  await screen.findByText('출시 전 점검 · 호환성 결과');
  return { 읽기 };
}

describe('호환성 결과', () => {
  it('PC 게임(Windows) 실행은 띠의 애플리케이션과 상관없이 열 머리 · 카드에 Android 버전 대신 Windows 버전을 적는다', async () => {
    const 덮 = 결과();
    vi.spyOn(compatApi, 'run').mockResolvedValue({ ...덮, run: { ...덮.run, platform: 'windows' }, devices: 덮.devices.map((d) => ({ ...d, os: '10.0.26100' })) });
    // 서비스 없는 주소(정기 실행 달력 · 옛 링크)로 와서 띠가 Android 앱이어도 응답의 플랫폼을 따른다
    render(<CompatResult runId={21107} service="DMA" 쓰나 />);
    await screen.findByText('출시 전 점검 · 호환성 결과');
    expect(within(screen.getByRole('table')).getAllByText('Windows 10.0.26100').length).toBeGreaterThan(0);
    expect(screen.queryByText('A10.0.26100')).toBeNull();
    expect(screen.getByText('SM-A101N · Galaxy A1 · Windows 10.0.26100')).toBeTruthy();
    expect(screen.queryByText(/Android 10\.0/)).toBeNull();
  });

  it('머리 숫자 · 표 · 미점검 이유 · 미커버 화면을 보인다', async () => {
    await 그리기();
    const 요약 = within(screen.getByRole('region', { name: '요약' }));
    expect(요약.getByText('디바이스 · 점검 상태 3')).toBeTruthy();
    expect(screen.getByText('결함 의심 · 미점검이 있는 화면만 · 이상 없는 화면 3개 숨김')).toBeTruthy();
    const 표 = within(screen.getByRole('table'));
    expect(표.getByRole('button', { name: '확정' })).toBeTruthy();
    expect(표.getByRole('button', { name: '미판정' })).toBeTruthy();
    expect(표.getByRole('button', { name: '미점검' }).getAttribute('title')).toBe('DMA-UI-031 이 3단계에서 실패');
    expect(screen.getByText(/1대 미점검 — DMA-UI-031 이 3단계에서 실패/)).toBeTruthy();
    expect(screen.getByText(/리뷰 작성 —/)).toBeTruthy();
    expect(screen.getByRole('link', { name: '세트 보기' }).getAttribute('href')).toBe('#/compat/3?service=DMA');
  });

  it('화면 수 상한에 걸린 디바이스는 미점검 화면 구획 맨 위에 어느 케이스부터인지 선다 — 안 걸렸으면 줄이 없다', async () => {
    await 그리기(true, 결과({ devices: [상태(1), 상태(2, { capped: [{ tcId: 'MKA-FN-905', max: 400 }] }), 상태(3)] }));
    const 첫줄 = screen.getByRole('region', { name: /미점검 화면/ }).querySelector('.cr-line');
    expect(첫줄?.textContent).toBe('SM-A102NMKA-FN-905 부터 AI 점검을 하지 못했습니다 · 연결 하나에 400장 한도');
    cleanup();
    await 그리기();
    expect(screen.queryByText(/장 한도/)).toBeNull();
  });

  it('맨 위에 판정할 카드 수를 보이고, 판정 화면은 고른 카드 하나를 크게 보인다', async () => {
    await 그리기();
    const 요약 = within(screen.getByRole('region', { name: '요약' }));
    expect(요약.getByText('판정할 카드 1장')).toBeTruthy();
    expect(요약.getByText('결함 확정 1 · 결함 아님 0 · 전체 2장')).toBeTruthy();
    // 처음에는 목록 첫 카드(미판정 먼저)가 열린다
    const 목록 = within(screen.getByRole('navigation', { name: '결함 의심 카드' }));
    expect(목록.getAllByRole('button')).toHaveLength(2);
    const 판정 = within(screen.getByRole('region', { name: '장바구니' }));
    expect(판정.getByText('1 / 2')).toBeTruthy();
    expect(판정.getByText('SM-A101N · Galaxy A1 · Android 14')).toBeTruthy();
  });

  it('결함 확정을 누르고 확인하면 그 칸을 판정하고 다시 읽는다 · 이미 누른 판정을 다시 누르면 미판정으로 되돌린다', async () => {
    const { 읽기 } = await 그리기();
    const 판정 = vi.spyOn(compatApi, 'verdict').mockResolvedValue({});
    const 상세 = () => within(screen.getByRole('region', { name: '장바구니' }));
    fireEvent.click(상세().getByRole('button', { name: '결함 확정' }));
    물음누름('취소');
    expect(판정).not.toHaveBeenCalled();
    fireEvent.click(상세().getByRole('button', { name: '결함 확정' }));
    expect(screen.getByRole('dialog', { name: '장바구니 화면을 결함 확정으로 판정할까요?' })).toBeTruthy();
    물음누름('결함 확정');
    await waitFor(() => expect(판정).toHaveBeenCalledWith(21107, '/cart', 1, 'CONFIRMED'));
    await waitFor(() => expect(읽기).toHaveBeenCalledTimes(2));
    // 확정한 카드(둘째 상태)를 목록에서 골라 같은 판정을 다시 누르면 미판정으로 묻는다
    fireEvent.click(within(screen.getByRole('navigation', { name: '결함 의심 카드' })).getAllByRole('button')[1]!);
    expect(상세().getByRole('button', { name: '결함 확정' }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(상세().getByRole('button', { name: '결함 확정' }));
    물음누름('미판정으로 변경');
    await waitFor(() => expect(판정).toHaveBeenCalledWith(21107, '/cart', 2, null));
  });

  it('판정하면 다음 미판정 카드로 넘어가고, ← → 로 카드를 넘기고 N 으로 결함 아님을 묻는다', async () => {
    await 그리기(true, 결과({ cards: [카드('/cart', 1, 11), 카드('/cart', 2, 12), 카드('/cart', 3, 13)] }));
    vi.spyOn(compatApi, 'verdict').mockResolvedValue({});
    const 차례 = () => screen.getByRole('region', { name: '장바구니' }).querySelector('.rv-head .mono')?.textContent;
    expect(차례()).toBe('1 / 3');
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(차례()).toBe('2 / 3');
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(차례()).toBe('1 / 3');
    fireEvent.keyDown(window, { key: 'n' });
    expect(screen.getByRole('dialog', { name: '장바구니 화면을 결함 아님으로 판정할까요?' })).toBeTruthy();
    물음누름('결함 아님');
    await waitFor(() => expect(차례()).toBe('2 / 3'));
  });

  it.each([
    ['영어 c', { key: 'c', code: 'KeyC' }, '결함 확정'],
    ['영어 N', { key: 'N', code: 'KeyN' }, '결함 아님'],
    ['한글 ㅊ', { key: 'ㅊ', code: 'KeyC' }, '결함 확정'],
    ['한글 ㅜ', { key: 'ㅜ', code: 'KeyN' }, '결함 아님'],
    ['Windows 한글 입력기', { key: 'Process', code: 'KeyC' }, '결함 확정'],
  ])('단축키는 한글 입력 상태에서도 받는다: %s', async (_, 키, 이름) => {
    await 그리기();
    fireEvent.keyDown(window, 키);
    expect(screen.getByRole('dialog', { name: `장바구니 화면을 ${이름}으로 판정할까요?` })).toBeTruthy();
  });

  it('입력 필드에 글을 적는 중에는 한글이든 영어든 단축키로 받지 않는다', async () => {
    await 그리기();
    const 필드 = document.body.appendChild(document.createElement('input'));
    for (const 키 of [{ key: 'c', code: 'KeyC' }, { key: 'ㅊ', code: 'KeyC' }, { key: 'Process', code: 'KeyN' }]) fireEvent.keyDown(필드, 키);
    필드.remove();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('결함 확정 필터는 확정 카드만 남긴다 · 실행 write 가 아니면 판정 단추가 없다', async () => {
    await 그리기(false);
    expect(screen.queryByRole('button', { name: '결함 아님' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '결함 확정 1' }));
    expect(within(screen.getByRole('navigation', { name: '결함 의심 카드' })).getAllByRole('button')).toHaveLength(1);
    expect(screen.getByText('SM-A102N · Galaxy A2 · Android 14')).toBeTruthy();
  });

  it('PC 짝 그림은 기준 그림과 짝을 넘겨 본다 — 짝은 ?second=1 그림이고 시각 차이를 단추에 적는다', async () => {
    const 덮 = 결과({ run: { ...결과().run, platform: 'windows' }, cards: [카드('/cart', 1, 11, { second: { ms: -400 } })] });
    await 그리기(true, 덮);
    const 상세 = within(screen.getByRole('region', { name: '장바구니' }));
    expect(상세.getByRole('img').getAttribute('src')).toBe('/api/compat-runs/21107/screens/11/image');
    fireEvent.click(상세.getByRole('button', { name: '0.4초 전' }));
    expect(상세.getByRole('img').getAttribute('src')).toBe('/api/compat-runs/21107/screens/11/image?second=1');
  });

  it('디바이스가 1대면 화면 × 디바이스 표를 숨기고, 같은 이유의 미점검 화면 셋 이상은 한 줄로 모은다', async () => {
    const 미점검 = (key: string) => ({ key, name: key, cells: [{ seq: 1, value: 'UNCHECKED' as const, reason: '찍힌 화면이 없습니다' }] });
    await 그리기(true, 결과({ devices: [상태(1)], rows: [{ key: '/cart', name: '장바구니', cells: [{ seq: 1, value: 'PENDING' }] }, 미점검('/a'), 미점검('/b'), 미점검('/c')], cards: [카드('/cart', 1, 11)] }));
    expect(screen.queryByRole('table')).toBeNull();
    const 구획 = within(screen.getByRole('region', { name: /미점검 화면/ }));
    expect(구획.getByText('화면 3개')).toBeTruthy();
    expect(구획.getByText('/a · /b · /c')).toBeTruthy();
  });

  it('도는 실행을 열면 실행 창이 같이 뜬다', async () => {
    vi.spyOn(compatApi, 'run').mockResolvedValue(결과({ run: { ...결과().run, state: 'RUNNING', finishedAt: null } }));
    render(<CompatResult runId={21107} service="DMA" 쓰나 />);
    expect(await screen.findByRole('dialog', { name: '출시 전 점검 · 호환성 실행 중' })).toBeTruthy();
  });

  it('판정은 칸마다 하나라 같은 칸의 다른 카드는 건너뛰고 다음 칸의 미판정 카드로 넘어간다 · 저장에 실패하면 그 카드에 머문다', async () => {
    const 읽기 = vi.spyOn(compatApi, 'run').mockResolvedValue(결과({ cards: [카드('/cart', 1, 11), 카드('/cart', 1, 12), 카드('/cart', 2, 13)] }));
    render(<CompatResult runId={21107} service="DMA" 쓰나 />);
    await screen.findByText('출시 전 점검 · 호환성 결과');
    const 차례 = () => screen.getByRole('region', { name: '장바구니' }).querySelector('.rv-head .mono')?.textContent;
    const 판정 = vi.spyOn(compatApi, 'verdict').mockRejectedValueOnce(new Error('끊김')).mockResolvedValue({});
    fireEvent.keyDown(window, { key: 'c' });
    물음누름('결함 확정');
    await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
    expect(차례()).toBe('1 / 3');
    fireEvent.keyDown(window, { key: 'c' });
    물음누름('결함 확정');
    await waitFor(() => expect(판정).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(차례()).toBe('3 / 3'));
    expect(읽기).toHaveBeenCalled();
  });
});
