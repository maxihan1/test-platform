// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { 펀QA리포트 } from '../authoring/funQa.js';

import type { FunQa응답 } from './api.js';
import { FunQa } from './FunQa.js';
import { 막대폭, 표열 } from './funQaView.js';

let 답: FunQa응답;

vi.mock('./api.js', async () => {
  const 진짜 = await vi.importActual<typeof import('./api.js')>('./api.js');
  return { ...진짜, api: { getFunQa: () => Promise.resolve(답) } };
});

const 목록단추 = (이름: RegExp) => within(screen.getByRole('navigation', { name: '스테이지' })).getByRole('button', { name: 이름 });

const 항목 = (id: string, stage: string, name: string, value: string, 덮을것: Partial<펀QA리포트['items'][number]> = {}) => ({
  id,
  stage,
  name,
  value,
  plays: 10,
  ai: `${name} 해석`,
  where: '로그',
  unit: '초',
  span: '시작부터 클리어',
  agg: '중앙값',
  ...덮을것,
});

const 리포트: 펀QA리포트 = {
  summary: '초반은 빠르고 3스테이지에서 막힙니다',
  caveat: '2스테이지는 표본이 적습니다',
  build: '59',
  stages: [
    { key: 's1', name: '1스테이지', plays: 10, cleared: 9, line: '무난함' },
    { key: 's2', name: '2스테이지', plays: 2, cleared: 1 },
    { key: 's3', name: '3스테이지', plays: 10, cleared: 3, line: '여기서 막힘' },
    { key: 's4', name: '4스테이지', plays: 0, cleared: 0, note: '앞 스테이지를 못 깨서 못 감' },
  ],
  items: [
    항목('ARW-FQ-001', 's1', '클리어 시간', '42초'),
    항목('ARW-FQ-002', 's2', '클리어 시간', '80초', { plays: 2 }),
    항목('ARW-FQ-003', 's3', '클리어 시간', '300초', {
      sub: '상위 10% 기준',
      bars: [
        { label: '웨이브 1', value: 10, text: '10초' },
        { label: '웨이브 2', value: 40, text: '40초', hot: true },
      ],
      log: { head: ['때', '값'], rows: [['00:10', '3']] },
    }),
    항목('ARW-FQ-004', 's1', '시간당 골드', '900'),
  ],
};

afterEach(cleanup);

describe('fun QA 화면 (도메인/게임 결정 42)', () => {
  it('머리에 메타와 AI 요약 · 주의를 보이고 「전체」는 스테이지 표다 — 세 곳 넘게 나온 지표 이름만 열이 된다', async () => {
    답 = { canStart: true, options: { maps: [], players: [1] }, request: { id: 77, finishedAt: '2026-11-30T03:00:00.000Z', requestedByName: '테스터' }, report: 리포트 };
    render(<FunQa service="ARW" />);
    expect(await screen.findByRole('heading', { level: 1, name: /fun QA/ })).toBeTruthy();
    expect(screen.getByText('작성 #77').getAttribute('href')).toBe('#/authoring/77');
    expect(screen.getByText('빌드 59')).toBeTruthy();
    expect(screen.getByText('플레이 22회')).toBeTruthy();
    expect(screen.getByText('스테이지 4개')).toBeTruthy();
    expect(screen.getByText('항목 4건')).toBeTruthy();
    expect(screen.getByText('초반은 빠르고 3스테이지에서 막힙니다')).toBeTruthy();
    expect(screen.getByText(/2스테이지는 표본이 적습니다/)).toBeTruthy();

    const 표 = screen.getByRole('table', { name: '스테이지별 지표' });
    const 머리 = within(표).getAllByRole('columnheader').map((x) => x.textContent);
    expect(머리).toEqual(['스테이지', '플레이 횟수', '클리어 횟수', '클리어 시간', '요약']);
    const 줄 = within(표).getByRole('row', { name: /3스테이지/ });
    expect(within(줄).getByText('300초')).toBeTruthy();
    expect(within(줄).getByText('여기서 막힘')).toBeTruthy();
  });

  it('왼쪽에 클리어 횟수 / 플레이 횟수가 서고, 표의 스테이지 이름을 누르면 그 스테이지 기록지로 간다', async () => {
    답 = { canStart: true, options: { maps: [], players: [1] }, request: { id: 77, finishedAt: '2026-11-30T03:00:00.000Z', requestedByName: '테스터' }, report: 리포트 };
    render(<FunQa service="ARW" />);
    await screen.findByRole('table', { name: '스테이지별 지표' });
    expect(within(목록단추(/^3스테이지/)).getByText('3 / 10')).toBeTruthy();

    fireEvent.click(within(screen.getByRole('table')).getByRole('button', { name: '3스테이지' }));
    expect(screen.queryByRole('table', { name: '스테이지별 지표' })).toBeNull();
    const 카드 = screen.getByRole('article', { name: '클리어 시간' });
    expect(within(카드).getByText('300초')).toBeTruthy();
    expect(within(카드).getByText('상위 10% 기준')).toBeTruthy();
    expect(within(카드).getByText('클리어 시간 해석')).toBeTruthy();
    expect(within(카드).getByText('데이터 위치')).toBeTruthy();
    expect(within(카드).getByText('측정 구간')).toBeTruthy();
    expect(within(카드).getByText('집계 방식')).toBeTruthy();
    expect(within(카드).getByText('10회 시뮬레이션해서 측정한 값입니다')).toBeTruthy();
    expect(within(카드).queryByText('횟수 적음')).toBeNull();
    expect(within(카드).getByText('40초').closest('li')!.className).toBe('hot');
    expect(within(카드).getByText('웨이브 1').closest('li')!.className).toBe('');
    fireEvent.click(within(카드).getByText('로그 보기'));
    expect(within(카드).getByText('00:10')).toBeTruthy();

    fireEvent.click(within(screen.getByRole('navigation', { name: '스테이지' })).getByRole('button', { name: '전체' }));
    expect(screen.getByRole('table', { name: '스테이지별 지표' })).toBeTruthy();
  });

  it('세 번보다 적게 시뮬레이션해서 측정한 값은 「횟수 적음」과 흔들릴 수 있다는 글을 단다', async () => {
    답 = { canStart: true, options: { maps: [], players: [1] }, request: { id: 77, finishedAt: '2026-11-30T03:00:00.000Z', requestedByName: '테스터' }, report: 리포트 };
    render(<FunQa service="ARW" />);
    await screen.findByRole('table', { name: '스테이지별 지표' });
    fireEvent.click(목록단추(/^2스테이지/));
    const 카드 = screen.getByRole('article', { name: '클리어 시간' });
    expect(within(카드).getByText('2회 시뮬레이션해서 측정한 값입니다')).toBeTruthy();
    expect(within(카드).getByText('횟수 적음')).toBeTruthy();
    expect(within(카드).getByText('플레이 횟수가 적어 값이 흔들릴 수 있습니다')).toBeTruthy();
  });

  it('플레이하지 않은 스테이지는 사정(note)과 항목이 없다는 글만 보인다', async () => {
    답 = { canStart: true, options: { maps: [], players: [1] }, request: { id: 77, finishedAt: '2026-11-30T03:00:00.000Z', requestedByName: '테스터' }, report: 리포트 };
    render(<FunQa service="ARW" />);
    await screen.findByRole('table', { name: '스테이지별 지표' });
    fireEvent.click(목록단추(/^4스테이지/));
    expect(screen.getByText('앞 스테이지를 못 깨서 못 감')).toBeTruthy();
    expect(screen.getByText('아직 플레이하지 않아 항목이 없습니다')).toBeTruthy();
    expect(screen.queryByRole('article')).toBeNull();
  });

  it('리포트가 없으면 빈 화면 안내를 보이고, 게임 기능 작성이 먼저 끝나야 하는지로 안내가 갈린다', async () => {
    답 = { canStart: true, options: { maps: [], players: [1] }, request: null, report: null };
    render(<FunQa service="ARW" />);
    expect(await screen.findByText('아직 fun QA 리포트가 없습니다')).toBeTruthy();
    expect(screen.getByText(/작성 종류를 fun QA 로 선택하면 리포트가 생성됩니다/)).toBeTruthy();
    expect(screen.getByRole('link', { name: '테스트 작성으로 이동' }).getAttribute('href')).toBe('#/authoring');
    cleanup();

    답 = { canStart: false, options: { maps: [], players: [1] }, request: null, report: null };
    render(<FunQa service="ARW" />);
    expect(await screen.findByText('게임 기능 작성이 완료되어야 fun QA 를 작성할 수 있습니다')).toBeTruthy();
  });
});

describe('fun QA 계산', () => {
  it('열은 세 스테이지 이상에 나온 지표 이름뿐이고, 막대는 가장 큰 값이 꽉 찬다', () => {
    expect(표열(리포트)).toEqual(['클리어 시간']);
    const 막대 = 리포트.items[2]!.bars!;
    expect(막대폭(막대, 막대[1]!)).toBe(100);
    expect(막대폭(막대, 막대[0]!)).toBe(25);
    expect(막대폭([{ label: 'a', value: 0, text: '0' }], { label: 'a', value: 0, text: '0' })).toBe(0);
  });
});
