// @vitest-environment jsdom
// 대시보드 「게임 성능」 칸 검사 — PC 게임이면 배터리 온도 자리에 스터터를 보인다 (도메인/리포팅 §8.12 「종류별 칸」 · 2026-11-27 사용자)

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { 성능칸 } from './DashboardPerf.js';

afterEach(cleanup);

const 게임 = (pc: boolean) => ({
  runId: 31, serviceName: pc ? 'Cats Go! PC' : 'Boss Room 게임', device: pc ? 'pc-pc1' : 'SM-G996N', startedAt: '2026-11-27T03:00:00Z', verdict: 'FAIL' as const,
  avgCpu: 27.1, maxMemMb: 2010, launchMs: 54_000, jankPct: 0.5,
  avgFps: 59.1, low1Fps: 31.2, freezeCount: 0, maxTempC: pc ? null : 28.6, jankPerMin: 0.7, pc,
});

const 그리기 = (pc: boolean) =>
  render(<성능칸 성능={{ load: null, pages: null, app: null, game: 게임(pc) }} 종류들={new Set(['GAME'])} 실패유형={null} />);

describe('대시보드 부하 그래프', () => {
  it('95% 응답시간 선은 점선이다 — 초당 요청 선과 같은 파랑 계열이라 색 대신 모양으로 구분한다', () => {
    const load = {
      runId: 9, serviceName: 'ZDA 결제', scenarioName: '상품 둘러보기', startedAt: '2026-10-05T01:00:00.000Z', verdict: 'PASS' as const,
      peakVus: 50, maxTps: 50, p95Ms: 22, errorRate: 0, targets: { p95Ms: 2000, errorRate: 1 },
      series: [{ sec: 0, vus: 10, rps: 20, p95Ms: 12 }, { sec: 1, vus: 50, rps: 50, p95Ms: 47 }],
      hosts: null,
    };
    const { container } = render(<성능칸 성능={{ load, pages: null, app: null, game: null }} 종류들={new Set(['SCREEN'])} 실패유형={null} />);
    const 선들 = [...container.querySelectorAll('svg path[fill="none"]')].map((p) => [p.getAttribute('stroke'), p.getAttribute('stroke-dasharray')]);
    // 점선 아래의 판 색 띠 — 두 선이 같은 자리를 지나도 점선으로 보인다
    expect(선들).toEqual([['var(--blue-1)', null], ['var(--panel)', null], ['var(--accent)', '6 4']]);
  });
});

describe('대시보드 게임 성능 칸', () => {
  it('PC 게임은 배터리 온도 대신 스터터를 분당 횟수로 보인다', () => {
    그리기(true);
    expect(screen.getByText('스터터')).toBeTruthy();
    expect(screen.getByText('분당 0.7회')).toBeTruthy();
    expect(screen.queryByText('배터리 온도')).toBeNull();
  });

  it('모바일 게임은 그대로 배터리 온도다', () => {
    그리기(false);
    expect(screen.getByText('배터리 온도')).toBeTruthy();
    expect(screen.getByText('28.6℃')).toBeTruthy();
    expect(screen.queryByText('스터터')).toBeNull();
  });
});
