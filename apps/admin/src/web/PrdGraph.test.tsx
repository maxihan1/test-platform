// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { 덮는케이스 } from '../prd/trace.js';
import { api, type LastResult } from './api.js';
import { 판 } from './prd.fixture.js';
import type { PrdNow } from './prdApi.js';
import { PrdGraph } from './PrdGraph.js';
import { 케이스주소 } from './route.js';

const { 지금 } = vi.hoisted(() => ({
  지금: vi.fn((_s: string): Promise<PrdNow> => Promise.reject(new Error('판을 정하지 않았다'))),
}));

vi.mock('./prdApi.js', () => ({ prdApi: { now: 지금 } }));

const 케이스 = (tcId: string): 덮는케이스 => ({ tcId, axis: '정상', techniques: [], platforms: ['desktop'] });
const 덮음 = { 'MKT-REQ-031': [케이스('MKT-FN-001'), 케이스('MKT-FN-002')], 'MKT-REQ-040': [케이스('MKT-FN-010')] };
const 결과줄 = (tcId: string, status: LastResult['status']): LastResult => ({ tcId, platform: 'desktop', status, historyId: 1, runId: 1, durationMs: 1000, finishedAt: '2026-12-17T00:00:00Z', recent: [status] });
const 묶음 = (이름: string, 건수: number) => screen.findByRole('button', { name: `${이름} · 요구사항 ${String(건수)}건` });
// 케이스 주소에는 ? · & 가 들어 있어 속성 선택자 대신 href 를 직접 비교한다
const 마디 = (주소: string) => [...document.querySelectorAll('a')].find((a) => a.getAttribute('href') === 주소)?.querySelector('.pg-node') ?? null;

beforeEach(() => {
  지금.mockReset();
  지금.mockResolvedValue(판({ cases: 덮음 }));
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('기능 그래프', () => {
  it('처음에는 기능 묶음만 접힌 채로 보이고 안에 요구사항 수를 적는다', async () => {
    render(<PrdGraph service="MKT" />);
    const 회원가입 = await 묶음('회원가입', 2);
    expect(회원가입.getAttribute('aria-expanded')).toBe('false');
    expect(회원가입.textContent).toContain('+2');
    expect(screen.getByText('기능 묶음 2건 · 요구사항 4건 · 케이스 3건')).toBeTruthy();
    expect(마디('#/prd/MKT-REQ-031')).toBeNull();
  });

  it('기능 묶음을 누르면 그 묶음의 요구사항과 케이스가 펼쳐지고, 다시 누르면 접힌다', async () => {
    render(<PrdGraph service="MKT" 케이스보나 />);
    const 회원가입 = await 묶음('회원가입', 2);
    fireEvent.click(회원가입);
    expect(회원가입.getAttribute('aria-expanded')).toBe('true');
    expect(마디('#/prd/MKT-REQ-031')).not.toBeNull();
    expect(마디(케이스주소('MKT-FN-001'))).not.toBeNull();
    // 다른 묶음은 그대로 접혀 있다
    expect(마디('#/prd/MKT-REQ-040')).toBeNull();
    fireEvent.click(회원가입);
    expect(마디('#/prd/MKT-REQ-031')).toBeNull();
  });

  it('키보드로도 펼친다 — Enter 와 스페이스', async () => {
    render(<PrdGraph service="MKT" />);
    const 로그인 = await 묶음('로그인', 2);
    fireEvent.keyDown(로그인, { key: 'Enter' });
    expect(로그인.getAttribute('aria-expanded')).toBe('true');
    fireEvent.keyDown(로그인, { key: ' ' });
    expect(로그인.getAttribute('aria-expanded')).toBe('false');
  });

  it('[모두 펼치기]는 모든 묶음을 펼치고 [모두 접기]로 변경된다', async () => {
    render(<PrdGraph service="MKT" />);
    await 묶음('회원가입', 2);
    fireEvent.click(screen.getByRole('button', { name: '모두 펼치기' }));
    expect(마디('#/prd/MKT-REQ-031')).not.toBeNull();
    expect(마디('#/prd/MKT-REQ-040')).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '모두 접기' }));
    expect(마디('#/prd/MKT-REQ-040')).toBeNull();
  });

  it('실행 칸이 있으면 판정을 그린다 — Fail 은 네모이고 접힌 묶음 곁에 Fail 수를 적는다', async () => {
    const 마지막 = vi.spyOn(api, 'lastByCase').mockResolvedValue({ items: [결과줄('MKT-FN-001', 'PASS'), 결과줄('MKT-FN-002', 'FAIL'), 결과줄('MKT-FN-010', 'PASS')] });
    render(<PrdGraph service="MKT" 결과보나 케이스보나 />);
    const 회원가입 = await 묶음('회원가입', 2);
    expect(마지막).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => expect(회원가입.textContent).toContain('Fail 1'));
    fireEvent.click(screen.getByRole('button', { name: '모두 펼치기' }));
    const 실패요구 = 마디('#/prd/MKT-REQ-031')!;
    expect(실패요구.classList.contains('v-fail')).toBe(true);
    expect(실패요구.querySelector('rect')).not.toBeNull();
    expect(마디('#/prd/MKT-REQ-040')!.classList.contains('v-pass')).toBe(true);
    // 케이스가 없는 요구사항은 미작성이다
    expect(마디('#/prd/MKT-REQ-032')!.classList.contains('v-none')).toBe(true);
    expect(마디(케이스주소('MKT-FN-002'))!.classList.contains('v-fail')).toBe(true);
  });

  it('실행 칸이 없으면 마지막 결과를 부르지 않고 판정 색을 쓰지 않는다. 케이스 칸이 없으면 케이스 마디에 고리를 달지 않는다', async () => {
    const 마지막 = vi.spyOn(api, 'lastByCase');
    render(<PrdGraph service="MKT" />);
    fireEvent.click(await 묶음('회원가입', 2));
    expect(마지막).not.toHaveBeenCalled();
    expect(마디('#/prd/MKT-REQ-031')!.classList.contains('v-unknown')).toBe(true);
    expect(마디(케이스주소('MKT-FN-001'))).toBeNull();
    expect(document.querySelectorAll('.pg-node.case').length).toBe(2);
  });

  it('PRD 가 아직 없으면 그래프 대신 빈 안내를 보인다', async () => {
    지금.mockResolvedValue(판({ version: 0, items: [] }));
    render(<PrdGraph service="MKT" />);
    expect((await screen.findAllByText('아직 PRD 가 없습니다')).length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: '모두 펼치기' })).toBeNull();
  });
});
