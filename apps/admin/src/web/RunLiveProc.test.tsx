// @vitest-environment jsdom
// 진행 창의 테스트 프로시저 — 프로시저 헤더와 케이스 줄 · 케이스 경과 / 제한 · Blocked 알약 (도메인/실행 §8.9 · §3.2)

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';

import type { RunItemSummary } from './api.js';
import { 실행, 절차, 항목 } from './RunLiveCards.fixture.js';
import { RunProgressModal } from './RunProgressModal.js';
import { 장면통로 } from './TrialLive.js';

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(장면통로, '받기').mockResolvedValue({ 종류: 'empty' });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const 프로시저항목 = (n: number): RunItemSummary => ({
  ...항목(n, 'android'),
  execId: 3,
  execSeq: n,
  procId: 'MTA-TP-022',
  procName: '결제 흐름',
});

const 다섯 = [1, 2, 3, 4, 5].map(프로시저항목);

async function 그린다(진행목록: ReturnType<typeof 절차>[], items = 다섯) {
  render(<RunProgressModal data={실행(items)} 진행목록={진행목록} onClose={() => {}} />);
  await act(async () => {
    await vi.advanceTimersByTimeAsync(0);
  });
}

const 시간 = () => document.querySelector('.lv-steps-h .hint')?.textContent;

describe('프로시저 헤더와 케이스 줄', () => {
  it('헤더에 프로시저 이름 · 번호 · 건수가 서고 케이스가 차례 번호와 함께 선다', async () => {
    await 그린다([절차(3, { live: true })]);

    const 머리 = document.querySelector('.lv-proc')!;
    expect(머리.querySelector('.lv-proc-name')?.textContent).toBe('결제 흐름');
    expect(머리.querySelector('.lv-sub')?.textContent).toBe('MTA-TP-022 · 케이스 5건 · Not tested 2');
    const 줄들 = [...document.querySelectorAll('.lv-case')];
    expect(줄들.map((li) => [li.querySelector('.lv-seq')?.textContent, li.querySelector('.mono')?.textContent])).toEqual([
      ['1', 'ZZL-001'],
      ['2', 'ZZL-002'],
      ['3', 'ZZL-003'],
      ['4', 'ZZL-004'],
      ['5', 'ZZL-005'],
    ]);
  });

  it('지금 도는 케이스만 진행 중이고 앞선 케이스는 Not tested, 뒤는 대기다. 완료 수는 판정 난 것만 센다', async () => {
    await 그린다([절차(3, { live: true })]);

    const 줄들 = [...document.querySelectorAll('.lv-case')];
    expect(줄들.map((li) => li.querySelector('.pill')?.textContent)).toEqual(['Not tested', 'Not tested', '진행 중', '대기', '대기']);
    expect(줄들.map((li) => li.className)).toEqual(['lv-case', 'lv-case', 'lv-case cur', 'lv-case wait', 'lv-case wait']);
    expect(document.querySelector('.lv-sum .rl-row')?.textContent).toContain('0 / 5 완료');
  });

  it('테스트 실행기가 이미 알린 판정이 있으면 프로시저가 끝나기 전에도 그 판정으로 칠한다. 완료 수는 그대로 서버 집계다 (2026-12-09 사용자)', async () => {
    await 그린다([절차(3, { live: true, doneCases: [{ tcId: 'ZZL-001', status: 'FAIL' }, { tcId: 'ZZL-002', status: 'NA', blocked: true }] })]);

    const 줄들 = [...document.querySelectorAll('.lv-case')];
    expect(줄들.map((li) => li.querySelector('.pill')?.textContent)).toEqual(['Fail', 'Blocked', '진행 중', '대기', '대기']);
    expect(document.querySelector('.lv-sum .rl-row')?.textContent).toContain('0 / 5 완료');
  });

  it('테스트 실행기가 아직 지금 케이스로 알려도 판정이 왔으면 진행 중이 아니라 그 판정이다. 마지막 케이스는 다음 단계 알림이 없다', async () => {
    await 그린다([절차(3, { live: true, doneCases: [{ tcId: 'ZZL-003', status: 'PASS' }] })]);

    expect([...document.querySelectorAll('.lv-case')].map((li) => li.querySelector('.pill')?.textContent)).toEqual(['Not tested', 'Not tested', 'Pass', '대기', '대기']);
  });

  it('프로시저에 안 든 항목에는 헤더가 없고 차례 번호도 없다', async () => {
    await 그린다([절차(1, { live: true })], [항목(1, 'android')]);

    expect(document.querySelector('.lv-proc')).toBeNull();
    expect(document.querySelector('.lv-case .lv-seq')?.textContent).toBe('');
  });
});

describe('경과와 제한', () => {
  it('케이스 경과를 주면 "케이스 15초 / 제한 2분"이다. 프로시저 전체 경과가 아니다', async () => {
    await 그린다([절차(3, { live: true, caseElapsedMs: 15000, itemElapsedMs: 95000, timeoutMs: 120000 })]);

    expect(시간()).toBe('케이스 15초 / 제한 2분');
  });

  it('케이스 경과가 있어도 한도가 0이면 "제한 0초"를 적지 않고 경과만 적는다', async () => {
    await 그린다([절차(3, { live: true, caseElapsedMs: 15000, itemElapsedMs: 95000, timeoutMs: 0 })]);

    expect(시간()).toBe('15초');
  });

  it('프로시저인데 케이스 경과가 없으면(옛 테스트 실행기) 제한 없이 경과만 적는다', async () => {
    await 그린다([절차(3, { live: true, itemElapsedMs: 95000, timeoutMs: 120000 })]);

    expect(시간()).toBe('1분 35초');
  });

  it('프로시저가 아니면 케이스 경과 없이 "경과 / 제한"이다', async () => {
    await 그린다([절차(1, { live: true, itemElapsedMs: 41000, timeoutMs: 30000 })], [항목(1, 'android')]);

    expect(시간()).toBe('41초 / 제한 30초');
  });
});

describe('Blocked 알약', () => {
  const 막힌 = (n: number, 덮을것: Partial<RunItemSummary> = {}): RunItemSummary => ({
    ...프로시저항목(n),
    status: 'NA',
    blockedBy: 'ZZL-001',
    error: { message: 'BLOCKED' },
    finishedAt: '2026-11-05T00:01:00.000Z',
    ...덮을것,
  });

  it('도는 중 Not tested 알약 뒤에 (Blocked n)을 단다', () => {
    const items = [{ ...프로시저항목(1), status: 'FAIL' as const, finishedAt: '2026-11-05T00:00:30.000Z' }, 막힌(2), 막힌(3), 프로시저항목(4)];
    render(<RunProgressModal data={실행(items, { counts: { total: 4, pass: 0, fail: 1, na: 2, running: 1, blocked: 2 } })} 진행목록={[]} onClose={() => {}} />);

    expect(document.querySelector('.rl-pills')?.textContent).toContain('Not tested');
    expect(document.querySelector('.rl-pills')?.textContent).toContain('(Blocked 2)');
  });

  it('Blocked 가 없으면 괄호도 없다', () => {
    render(<RunProgressModal data={실행([프로시저항목(1)], { counts: { total: 1, pass: 0, fail: 0, na: 0, running: 1, blocked: 0 } })} 진행목록={[]} onClose={() => {}} />);

    expect(document.querySelector('.rl-pills')?.textContent).not.toContain('Blocked');
  });

  it('끝난 줄의 알약 글자는 막힌 줄만 Blocked 이고 그냥 미실행은 Not tested 다', () => {
    const 그냥 = { ...프로시저항목(5), status: 'NA' as const, error: null, finishedAt: '2026-11-05T00:01:00.000Z' };
    render(<RunProgressModal data={실행([막힌(4), 그냥])} 진행목록={[]} onClose={() => {}} />);

    const 알약들 = [...document.querySelectorAll('.lv-case .pill')].map((el) => el.textContent);
    expect(알약들).toEqual(['Blocked', 'Not tested']);
  });
});
