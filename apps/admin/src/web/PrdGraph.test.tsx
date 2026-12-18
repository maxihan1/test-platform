// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { 덮는케이스 } from '../prd/trace.js';
import { api, type CasePage, type CaseRow, type LastResult } from './api.js';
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

const 스키마 = { type: 'object' as const, properties: {} };
const 케이스줄 = (tcId: string, name: string, 기대: string[]): CaseRow => ({ tcId, name, verifyStatements: 기대, platforms: ['desktop'], precondition: [], filePath: `mkt/${tcId}.spec.ts`, paramSchema: 스키마, expectedSchema: 스키마, isActive: true, scannedAt: '2026-12-17T00:00:00Z' });
const 페이지 = (items: CaseRow[], total = items.length, page = 1): CasePage => ({ items, total, page, pageSize: 50 });
const 이름들 = [케이스줄('MKT-FN-001', '4자 아이디로 가입한다', ['가입 완료 화면이 보인다']), 케이스줄('MKT-FN-002', '3자 아이디는 막는다', ['오류 문구가 보인다', '가입 버튼이 꺼진다'])];
const 라벨 = (주소: string) => 마디(주소)?.querySelector('.pg-label')?.textContent ?? null;
const 설명 = (주소: string) => 마디(주소)?.querySelector('title')?.textContent ?? null;

beforeEach(() => {
  지금.mockReset();
  지금.mockResolvedValue(판({ cases: 덮음 }));
  vi.spyOn(api, 'cases').mockResolvedValue(페이지([]));
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('기능 그래프', () => {
  it('처음에는 기능 묶음만 접힌 채로 보이고 안에 펼치면 나올 마디 수를 적는다', async () => {
    render(<PrdGraph service="MKT" />);
    const 회원가입 = await 묶음('회원가입', 2);
    expect(회원가입.getAttribute('aria-expanded')).toBe('false');
    // 요구사항 2건 + 케이스 2건
    expect(회원가입.querySelector('.pg-in')!.textContent).toBe('+4');
    expect(회원가입.querySelector('.pg-label')!.textContent).toBe('회원가입');
    expect(screen.getByText('기능 묶음 2건 · 요구사항 4건 · 케이스 3건')).toBeTruthy();
    expect(마디('#/prd/MKT-REQ-031')).toBeNull();
  });

  it('기능 묶음을 누르면 그 묶음의 요구사항과 케이스가 펼쳐지고, 다시 누르면 접힌다', async () => {
    render(<PrdGraph service="MKT" 케이스보나 />);
    const 회원가입 = await 묶음('회원가입', 2);
    fireEvent.click(회원가입);
    expect(회원가입.getAttribute('aria-expanded')).toBe('true');
    // 펼친 묶음에는 수 대신 접는 표시를 적는다
    expect(회원가입.querySelector('.pg-in')!.textContent).toBe('−');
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

  it('라벨은 아이디가 아니라 요구사항 문장과 케이스 이름이다. 케이스 마디의 설명에는 기대 결과를 싣는다', async () => {
    const 목록 = vi.spyOn(api, 'cases').mockResolvedValue(페이지(이름들));
    render(<PrdGraph service="MKT" 케이스보나 />);
    const 회원가입 = await 묶음('회원가입', 2);
    // 접힌 그림에는 케이스 마디가 없어 이름을 안 읽는다
    expect(목록).not.toHaveBeenCalled();
    fireEvent.click(회원가입);
    // 긴 문장은 끝을 줄이고 전체는 설명에 둔다
    expect(라벨('#/prd/MKT-REQ-032')).toBe('아이디 칸에는 12자까지만 들어간다');
    expect(라벨('#/prd/MKT-REQ-031')).toBe('아이디는 영문 소문자·숫자 4~12자이고, 맞…');
    expect(설명('#/prd/MKT-REQ-031')).toContain('맞지 않으면');
    await vi.waitFor(() => expect(라벨(케이스주소('MKT-FN-001'))).toBe('정상: 4자 아이디로 가입한다'));
    expect(목록).toHaveBeenCalledWith({ service: 'MKT' });
    expect(설명(케이스주소('MKT-FN-002'))).toBe('MKT-FN-002\n3자 아이디는 막는다\n기대 결과: 오류 문구가 보인다 / 가입 버튼이 꺼진다');
  });

  it('케이스가 50건을 넘으면 남은 페이지도 읽는다', async () => {
    const 목록 = vi.spyOn(api, 'cases').mockImplementation(({ page = 1 }) => Promise.resolve(페이지(page === 3 ? 이름들 : [], 120, page)));
    render(<PrdGraph service="MKT" 케이스보나 />);
    fireEvent.click(await 묶음('회원가입', 2));
    await vi.waitFor(() => expect(라벨(케이스주소('MKT-FN-001'))).toBe('정상: 4자 아이디로 가입한다'));
    expect(목록.mock.calls.map(([q]) => q.page ?? 1)).toEqual([1, 2, 3]);
  });

  it('케이스 칸이 없으면 케이스 이름을 부르지 않고 TC ID 를 적는다', async () => {
    const 목록 = vi.spyOn(api, 'cases');
    render(<PrdGraph service="MKT" />);
    fireEvent.click(await 묶음('회원가입', 2));
    expect([...document.querySelectorAll('.pg-node.case .pg-label')].map((el) => el.textContent)).toEqual(['정상: MKT-FN-001', '정상: MKT-FN-002']);
    expect(목록).not.toHaveBeenCalled();
  });

  it('케이스 이름을 못 읽으면 알리고 그래프는 TC ID 로 그린다', async () => {
    vi.spyOn(api, 'cases').mockRejectedValue(new Error('서버가 답하지 않습니다'));
    render(<PrdGraph service="MKT" 케이스보나 />);
    fireEvent.click(await 묶음('회원가입', 2));
    expect(await screen.findByText(/케이스 이름을 못 읽었습니다/)).toBeTruthy();
    expect(라벨(케이스주소('MKT-FN-001'))).toBe('정상: MKT-FN-001');
  });

  it('케이스로 가는 선은 점선이다', async () => {
    render(<PrdGraph service="MKT" />);
    fireEvent.click(await 묶음('회원가입', 2));
    const 선들 = [...document.querySelectorAll('.pg-edge')];
    expect(선들.filter((선) => 선.classList.contains('dash')).map((선) => 선.getAttribute('data-id'))).toEqual(['MKT-REQ-031/MKT-FN-001', 'MKT-REQ-031/MKT-FN-002']);
    // 애플리케이션 → 묶음 둘, 묶음 → 요구사항 둘, 요구사항 → 케이스 둘
    expect(선들.length).toBe(6);
  });

  it('마디에 마우스를 가져가면 이어진 것만 남기고 나머지를 흐린다', async () => {
    render(<PrdGraph service="MKT" />);
    fireEvent.click(await 묶음('회원가입', 2));
    const 켜진 = () => [...document.querySelectorAll('.pg-node.on')].map((el) => el.getAttribute('data-id'));
    expect(document.querySelector('.pg-tree')!.classList.contains('pg-hover')).toBe(false);
    fireEvent.pointerOver(마디('#/prd/MKT-REQ-031')!.querySelector('circle')!);
    expect(document.querySelector('.pg-tree')!.classList.contains('pg-hover')).toBe(true);
    // 위로는 애플리케이션까지, 아래로는 딸린 케이스까지다. 같은 묶음의 다른 요구사항과 다른 묶음은 흐려진다
    expect(켜진()).toEqual(['app', 'f:회원가입', 'MKT-REQ-031', 'MKT-REQ-031/MKT-FN-001', 'MKT-REQ-031/MKT-FN-002']);
    expect([...document.querySelectorAll('.pg-edge.on')].map((el) => el.getAttribute('data-id'))).toEqual(['f:회원가입', 'MKT-REQ-031', 'MKT-REQ-031/MKT-FN-001', 'MKT-REQ-031/MKT-FN-002']);
    fireEvent.pointerLeave(마디('#/prd/MKT-REQ-031')!.parentElement!.parentElement!);
    expect(켜진()).toEqual([]);
  });

  it('묶음이 가운데에서 움직이면서 퍼진다', async () => {
    render(<PrdGraph service="MKT" />);
    const 회원가입 = await 묶음('회원가입', 2);
    const 처음 = 회원가입.getAttribute('transform');
    expect(처음).toMatch(/^translate\(/);
    await vi.waitFor(() => expect(회원가입.getAttribute('transform')).not.toBe(처음));
    // 가운데로 가는 선이 묶음을 따라간다
    const 선 = document.querySelector('.pg-edge[data-id="f:회원가입"]')!;
    expect(`translate(${선.getAttribute('x2')!} ${선.getAttribute('y2')!})`).toBe(회원가입.getAttribute('transform'));
  });

  it('움직임 줄이기를 켰으면 자리가 다 정해진 그림을 바로 보인다', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
    try {
      render(<PrdGraph service="MKT" />);
      const 회원가입 = await 묶음('회원가입', 2);
      const 자리 = 회원가입.getAttribute('transform');
      fireEvent.click(회원가입);
      // 펼친 줄도 뻗는 중간 없이 제자리에 선다 — 요구사항 마디가 묶음 마디와 다른 자리다
      const [묶음자리, 요구자리] = [회원가입.getAttribute('transform'), 마디('#/prd/MKT-REQ-031')!.getAttribute('transform')];
      expect(요구자리).not.toBe(묶음자리);
      await new Promise((끝) => setTimeout(끝, 60));
      expect(마디('#/prd/MKT-REQ-031')!.getAttribute('transform')).toBe(요구자리);
      expect(자리).toMatch(/^translate\(/);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('키보드 초점이 요구사항 · 케이스 고리에 와도 이어진 것을 강조한다', async () => {
    render(<PrdGraph service="MKT" />);
    fireEvent.click(await 묶음('회원가입', 2));
    // 초점과 마우스 가리킴은 고리(a)에 온다 — data-id 는 그 안쪽 g 에 있다
    fireEvent.pointerOver(마디('#/prd/MKT-REQ-032')!.parentElement!);
    expect([...document.querySelectorAll('.pg-node.on')].map((el) => el.getAttribute('data-id'))).toEqual(['app', 'f:회원가입', 'MKT-REQ-032']);
  });

  it('사람이 확대해 둔 화면은 케이스 이름이 늦게 와도 옮기지 않는다', async () => {
    let 풀기: (p: CasePage) => void = () => {};
    vi.spyOn(api, 'cases').mockReturnValue(new Promise((끝) => { 풀기 = 끝; }));
    render(<PrdGraph service="MKT" 케이스보나 />);
    fireEvent.click(await 묶음('회원가입', 2));
    const 뿌리 = document.querySelector('.pg-tree')!;
    fireEvent.wheel(document.querySelector('.pg-svg')!, { deltaY: -400, clientX: 300, clientY: 200 });
    const 확대한 = 뿌리.getAttribute('transform');
    // 이름이 길어 딸린 줄의 폭이 변경된다 — 묶음들이 자리를 다시 정한다
    풀기(페이지([케이스줄('MKT-FN-001', '4자 아이디로 가입하면 가입 완료 화면으로 이동하고 환영 문구가 보인다', [])]));
    await vi.waitFor(() => expect(라벨(케이스주소('MKT-FN-001'))).toContain('4자 아이디로 가입하면'));
    await new Promise((끝) => setTimeout(끝, 120));
    expect(뿌리.getAttribute('transform')).toBe(확대한);
  });

  it('요구사항이 하나도 없는 PRD 도 애플리케이션 마디를 화면 가운데에 둔다', async () => {
    지금.mockResolvedValue(판({ items: [] }));
    render(<PrdGraph service="MKT" />);
    await screen.findByRole('button', { name: '모두 펼치기' });
    // jsdom 은 그림 크기를 1000 × 620 으로 본다 — 범례 자리만큼 아래로 내린 가운데다
    expect(document.querySelector('.pg-tree')!.getAttribute('transform')).toBe('translate(500.0 324.0) scale(1.0000)');
  });

  it('케이스 이름은 한꺼번에 네 페이지까지만 부른다', async () => {
    let 가는중 = 0;
    let 최대 = 0;
    vi.spyOn(api, 'cases').mockImplementation(async ({ page = 1 }) => {
      가는중 += 1;
      최대 = Math.max(최대, 가는중);
      await new Promise((끝) => setTimeout(끝, 5));
      가는중 -= 1;
      return 페이지(page === 12 ? 이름들 : [], 600, page);
    });
    render(<PrdGraph service="MKT" 케이스보나 />);
    fireEvent.click(await 묶음('회원가입', 2));
    await vi.waitFor(() => expect(라벨(케이스주소('MKT-FN-001'))).toBe('정상: 4자 아이디로 가입한다'));
    expect(최대).toBe(4);
  });

  it('PRD 가 아직 없으면 그래프 대신 빈 안내를 보인다', async () => {
    지금.mockResolvedValue(판({ version: 0, items: [] }));
    render(<PrdGraph service="MKT" />);
    expect((await screen.findAllByText('아직 PRD 가 없습니다')).length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: '모두 펼치기' })).toBeNull();
  });
});
