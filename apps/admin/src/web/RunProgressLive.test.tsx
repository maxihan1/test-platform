// @vitest-environment jsdom
// 정식 실행 진행 창이 실행 항목 · 진행 조회를 실행 중 화면으로 옮길 때의 규칙 — 반복 회차 순서 · 따라가는 항목 · 장면 키 없음 · 두 건 · 띠 케이스 수 (2026-12-07 끝 검사 지적)

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';

import type { RunItemSummary } from './api.js';
import { 실행, 절차, 항목 } from './RunLiveCards.fixture.js';
import { RunProgressModal } from './RunProgressModal.js';
import { 장면통로 } from './TrialLive.js';

beforeEach(() => {
  vi.spyOn(장면통로, '받기').mockResolvedValue({ 종류: 'empty' });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const 회차 = (n: number, execId: number, execSeq: number, 덧: Partial<RunItemSummary> = {}): RunItemSummary => ({
  ...항목(n, 'android'),
  tcId: `ZZL-P${String(execSeq)}`,
  execId,
  execSeq,
  procId: 'ZZL-TP-1',
  procName: '주문 흐름',
  ...덧,
});
const 알약들 = () => [...document.querySelectorAll('.lv-case')].map((li) => li.querySelector('.pill')?.textContent);

describe('정식 실행 중 화면 옮기기', () => {
  it('같은 프로시저를 반복하면 회차(실행 단위)끼리 모여 차례대로 선다', () => {
    const 끝 = { status: 'PASS' as const, finishedAt: '2026-11-05T00:01:00.000Z' };
    const items = [회차(1, 10, 1, 끝), 회차(2, 11, 1), 회차(3, 10, 2, 끝), 회차(4, 11, 2)];
    render(<RunProgressModal data={실행(items, { counts: { total: 4, pass: 2, fail: 0, na: 0, running: 2 } })} 진행목록={[]} onClose={() => {}} />);

    expect(알약들()).toEqual(['Pass', 'Pass', '진행 중', '대기']);
  });

  it('웹 실행은 모든 케이스의 PC 를 먼저 실행하고 모바일을 나중에 실행하므로 목록도 그 차례로 선다', () => {
    const 웹 = (n: number, tc: string, platform: 'desktop' | 'mobile', 덧: Partial<RunItemSummary> = {}): RunItemSummary => ({ ...항목(n, platform), tcId: tc, execId: n, ...덧 });
    const items = [웹(1, 'ZZL-A', 'desktop', { finishedAt: '2026-11-05T00:01:00.000Z' }), 웹(2, 'ZZL-A', 'mobile'), 웹(3, 'ZZL-B', 'desktop'), 웹(4, 'ZZL-B', 'mobile')];
    const 줄들 = () => [...document.querySelectorAll('.lv-case')].map((li) => `${li.querySelector('.lv-sub')?.textContent ?? ''} ${li.querySelector('.pill')?.textContent ?? ''}`);
    const 기대 = ['ZZL-A · PC Pass', 'ZZL-B · PC 진행 중', 'ZZL-A · 모바일 대기', 'ZZL-B · 모바일 대기'];
    const data = 실행(items, { counts: { total: 4, pass: 1, fail: 0, na: 0, running: 3 } });

    const { rerender } = render(<RunProgressModal data={data} 진행목록={[절차(3)]} onClose={() => {}} />);
    expect(줄들()).toEqual(기대);

    rerender(<RunProgressModal data={data} 진행목록={[]} onClose={() => {}} />);
    expect(줄들()).toEqual(기대);
  });

  it('두 건이 동시에 실행 중이면 테스트 실행기 답 순서가 바뀌어도 단계 목록은 실행 단위가 앞선 항목을 따라간다', () => {
    const items = [{ ...항목(1, 'desktop'), execId: 1 }, { ...항목(2, 'desktop'), execId: 2 }];
    const 답 = (순서: number[]) => 순서.map((n) => 절차(n, { seq: 1, title: `${String(n)}번 단계`, stepTitles: [`${String(n)}번 단계`] }));
    const { rerender } = render(<RunProgressModal data={실행(items)} 진행목록={답([1, 2])} onClose={() => {}} />);
    expect(document.querySelector('.trial-now-steps li')?.textContent).toContain('1번 단계');

    rerender(<RunProgressModal data={실행(items)} 진행목록={답([2, 1])} onClose={() => {}} />);
    expect(document.querySelector('.trial-now-steps li')?.textContent).toContain('1번 단계');
  });

  it('두 건이 동시에 실행 중이면 장면 헤더마다 그 항목의 케이스 · 단계 · 경과/제한을 적는다 — 단계 목록은 하나만 보여서다', () => {
    const items = [{ ...항목(1, 'desktop'), execId: 1 }, { ...항목(2, 'desktop'), execId: 2 }];
    render(<RunProgressModal data={실행(items)} 진행목록={[절차(1, { seq: 3 }), 절차(2, { seq: 6 })]} onClose={() => {}} />);

    expect([...document.querySelectorAll('.lv-scene-info')].map((s) => s.textContent)).toEqual(['ZZL-001 · 3단계 · 12초 / 제한 30초', 'ZZL-002 · 6단계 · 12초 / 제한 30초']);
  });

  it('한 건만 실행 중이면 장면 헤더에 케이스 정보를 적지 않는다 — 케이스 목록과 단계 헤더가 적는다', () => {
    render(<RunProgressModal data={실행([항목(1, 'desktop')])} 진행목록={[절차(1)]} onClose={() => {}} />);

    expect(document.querySelector('.lv-scene-info')).toBeNull();
  });

  it('장면 키가 없는 항목은 단계가 진행되면 여는 중이 아니라 보여 줄 화면이 없다고, 디바이스를 할당받았으면 Device VISION 에서 보라고 적는다', () => {
    const { unmount } = render(<RunProgressModal data={실행([항목(1, 'desktop')])} 진행목록={[절차(1, { live: false })]} onClose={() => {}} />);
    expect(document.querySelector('.lv-scene .live-wait')?.textContent).toBe('지금은 보여 줄 화면이 없습니다');
    unmount();

    render(<RunProgressModal data={실행([항목(2, 'android')])} 진행목록={[절차(2, { live: false, vision: { url: 'https://vision.example/d' } })]} onClose={() => {}} />);
    expect(document.querySelector('.lv-scene .live-wait')?.textContent).toBe('디바이스 화면은 Device VISION 에서 봅니다');
  });

  it('맨 위 띠의 케이스 수는 케이스 수다 — PC · 모바일 두 줄이어도 한 건이다', () => {
    render(<RunProgressModal data={실행([항목(1, 'desktop'), { ...항목(2, 'mobile'), tcId: 'ZZL-001' }])} 진행목록={[]} onClose={() => {}} />);

    expect(document.querySelector('.start-band.lv-band')?.textContent).toContain('케이스 1건');
  });
});
