// @vitest-environment jsdom
// 대시보드 fun QA 칸 검사 (도메인/리포팅 §8.12 「fun QA」)

import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';

import type { 대시보드응답 } from '../reporting/dashboardResults.js';
import { 펀QA칸 } from './DashboardFunQa.js';

type 프로젝트 = 대시보드응답['project'];

const 리포트 = {
  requestId: 16054,
  buildNo: '59',
  finishedAt: '2026-11-25T16:30:00.000Z',
  summary: '두 맵 모두 클리어하지 못했어요. 첫 맵은 보스 웨이브에서 실패했어요',
  stages: [
    { key: 'stage:튜토리얼', name: '튜토리얼', plays: 0, cleared: 0 },
    { key: 'stage:첫맵', name: '첫 맵', plays: 12, cleared: 0 },
    { key: 'stage:둘째맵', name: '둘째 맵', plays: 40, cleared: 3 },
  ],
  plays: 52,
  items: 9,
  basis: 'map' as const,
};

function 프로젝트(funQa: 프로젝트['funQa']): 프로젝트 {
  return {
    apps: [
      { serviceId: 7, name: 'Cats Go! PC', prefix: 'CGP', kind: 'GAME', prd: null, cases: { fn: 0, ui: 0 }, last: { pass: 0, fail: 0, notRun: 0, blocked: 0 }, scenarios: 0, extra: { pageLcp: null, fps: null, p95Ms: null } },
    ],
    e2e: { pass: 0, fail: 0, notRun: 0, total: 0, recent: [] },
    perf: { load: null, pages: null, app: null, game: null },
    decisionItems: [],
    funQa,
  };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('대시보드 fun QA 칸', () => {
  it('게임 애플리케이션이 없으면 칸이 없다', () => {
    render(<펀QA칸 프로젝트={프로젝트([])} 서비스열기={() => {}} />);
    expect(screen.queryByRole('heading', { name: 'fun QA' })).toBeNull();
  });

  it('카드 머리에 번호 · 빌드 · 한국 날짜, 숫자 넷은 리포트 첫 장과 같은 셈이다', () => {
    render(<펀QA칸 프로젝트={프로젝트([{ serviceId: 7, name: 'Cats Go! PC', report: 리포트 }])} 서비스열기={() => {}} />);
    const 카드 = screen.getByRole('region', { name: 'Cats Go! PC' });
    expect(within(카드).getByText('fun QA #16054 · 빌드 59 · 11/26')).toBeTruthy();
    const 칸 = (이름: string) => within(카드).getByText(이름).nextElementSibling?.textContent;
    expect(칸('클리어한 스테이지')).toBe('1 / 3');
    expect(칸('플레이한 스테이지')).toBe('2개');
    expect(칸('플레이 횟수')).toBe('52회');
    expect(칸('측정한 지표')).toBe('9개');
  });

  it('스테이지 격자는 클리어 / 플레이 횟수이고, 플레이하지 않은 스테이지는 「—」로 흐리게 둔다', () => {
    render(<펀QA칸 프로젝트={프로젝트([{ serviceId: 7, name: 'Cats Go! PC', report: 리포트 }])} 서비스열기={() => {}} />);
    const 값 = (이름: string) => screen.getByText(이름).nextElementSibling;
    expect(값('첫 맵')?.textContent).toBe('0 / 12');
    expect(값('둘째 맵')?.textContent).toBe('3 / 40');
    expect(값('튜토리얼')?.textContent).toBe('—');
    expect(screen.getByText('튜토리얼').parentElement?.className).toBe('off');
  });

  it('시뮬 리포트(칸마다 요구 전력)는 숫자 넷 · 격자 대신 난이도 곡선 한 장과 요약 한 줄이다', () => {
    const 시뮬 = {
      ...리포트,
      stages: [
        { key: 'stage:Winter@1P', name: '소심한 눈사람 1P', plays: 50, cleared: 32, level: '쉬움', power: 0.5 },
        { key: 'stage:Winter@2P', name: '소심한 눈사람 2P', plays: 50, cleared: 0, level: '쉬움', power: null },
      ],
      plays: 100,
    };
    const { container } = render(<펀QA칸 프로젝트={프로젝트([{ serviceId: 7, name: 'Cats Go! PC', report: 시뮬 }])} 서비스열기={() => {}} />);
    expect(screen.getByText(/난이도 곡선 \(Difficulty Curve\) · 맵 1곳 · 1P~2P · 시뮬 100회 · 클리어 칸 1\/2/)).toBeTruthy();
    expect(container.querySelector('.dash-fq-curve svg')?.getAttribute('aria-label')).toContain('난이도 곡선');
    expect(screen.queryByText('클리어한 스테이지')).toBeNull();
    expect(screen.getByText('AI 요약')).toBeTruthy();
  });

  it('헤더는 근거를 싣지 않고, 시뮬 카드마다 요약 첫 문장과 같은 기준의 근거 한 줄을 단다', () => {
    const 시뮬 = (basis: 'map' | 'rules' | 'skill') => ({ ...리포트, stages: [{ key: 'stage:W@1P', name: '소심한 눈사람 1P', plays: 50, cleared: 32, level: '쉬움', power: 0.5 }], plays: 50, basis });
    render(
      <펀QA칸
        프로젝트={프로젝트([
          { serviceId: 7, name: '옛 게임', report: 시뮬('map') },
          { serviceId: 8, name: '규칙 게임', report: 시뮬('rules') },
          { serviceId: 9, name: '실력 게임', report: 시뮬('skill') },
        ])}
        서비스열기={() => {}}
      />,
    );
    expect(screen.getByText('게임마다 가장 최근 fun QA 리포트')).toBeTruthy();
    expect(within(screen.getByRole('region', { name: '옛 게임' })).getByText('지도 값으로 시뮬레이션한 결과')).toBeTruthy();
    expect(within(screen.getByRole('region', { name: '규칙 게임' })).getByText('지도 값과 게임 규칙으로 시뮬레이션한 결과')).toBeTruthy();
    expect(within(screen.getByRole('region', { name: '실력 게임' })).getByText('지도 값과 게임 규칙, 측정한 도우미 실력으로 시뮬레이션한 결과')).toBeTruthy();
  });

  it('시뮬 리포트가 아닌 카드(AI 가 직접 플레이한 리포트)에는 근거 줄이 없다', () => {
    render(<펀QA칸 프로젝트={프로젝트([{ serviceId: 7, name: 'Cats Go! PC', report: 리포트 }])} 서비스열기={() => {}} />);
    expect(screen.queryByText(/시뮬레이션한 결과/)).toBeNull();
  });

  it('빌드가 비면 머리에서 빌드를 뺀다', () => {
    render(<펀QA칸 프로젝트={프로젝트([{ serviceId: 7, name: 'Cats Go! PC', report: { ...리포트, buildNo: null } }])} 서비스열기={() => {}} />);
    expect(screen.getByText('fun QA #16054 · 11/26')).toBeTruthy();
  });

  it('AI 요약을 싣고 지표 이름은 싣지 않는다', () => {
    render(<펀QA칸 프로젝트={프로젝트([{ serviceId: 7, name: 'Cats Go! PC', report: 리포트 }])} 서비스열기={() => {}} />);
    expect(screen.getByText(/두 맵 모두 클리어하지 못했어요/)).toBeTruthy();
    expect(screen.getByText('AI 요약')).toBeTruthy();
  });

  it('fun QA 가 아직 없는 게임은 「fun QA 기록 없음」 한 줄이다', () => {
    render(<펀QA칸 프로젝트={프로젝트([{ serviceId: 7, name: 'Cats Go! PC', report: null }])} 서비스열기={() => {}} />);
    const 카드 = screen.getByRole('region', { name: 'Cats Go! PC' });
    expect(within(카드).getByText('fun QA 기록 없음')).toBeTruthy();
    expect(within(카드).queryByText('클리어한 스테이지')).toBeNull();
  });

  it('「fun QA 보기」는 그 애플리케이션을 고른 채 fun QA 화면으로 간다', () => {
    const 열기 = vi.fn();
    render(<펀QA칸 프로젝트={프로젝트([{ serviceId: 7, name: 'Cats Go! PC', report: 리포트 }])} 서비스열기={열기} />);
    const 링크 = screen.getByRole('link', { name: 'fun QA 보기 →' });
    expect(링크.getAttribute('href')).toBe('#/funqa?service=CGP');
    fireEvent.click(링크);
    expect(열기).toHaveBeenCalledWith(7);
  });
});
