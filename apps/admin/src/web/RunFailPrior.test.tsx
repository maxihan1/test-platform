// @vitest-environment jsdom
// 지난 판정 · 흔들리는 테스트 검사. 다른 실행 · 작성 · Issue Bunker 에서 판정한 Fail 의 꼬리표와 판정 줄, 게임 같은 빌드 Pass 꼬리표 (도메인/리포팅 §7 priorJudgment · flakyPassRun)

import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, screen, within } from '@testing-library/react';

import { api, type FailureCase, type 지난판정 } from './api.js';
import { 그리기, 장치, 줄, 쪽, 케이스 } from './RunFailCard.fixture.js';
import { 줄안, 항목, 흐름그리기 } from './RunFlow.fixture.js';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const 지난 = (덮을것: Partial<지난판정>): 지난판정 => ({
  kind: 'BUG',
  at: '2026-12-10T01:00:00.000Z',
  byName: null,
  runId: null,
  requestId: null,
  issueKey: null,
  url: null,
  ...덮을것,
});

const 열기 = (덮을것: Partial<FailureCase>) => 그리기(쪽([케이스('ZZI-0001', '회원가입', [장치('desktop', 1)], 덮을것)]), [줄(1, 'ZZI-0001', 'desktop', 'FAIL')]);

describe('다른 실행 · 작성에서 판정한 Fail', () => {
  it('카드 헤더에 판정함 꼬리표가 서고, 판정 줄은 판정한 실행과 사람이다. 결정 필요 고리와 [화면이 맞음으로 변경]은 없다', async () => {
    열기({ priorJudgment: 지난({ kind: 'BUG', runId: 4990, byName: '박영희' }) });

    expect(await screen.findAllByText('판정함 · 결함')).toHaveLength(1);
    expect(screen.getByRole('link', { name: '판정함 · 결함' }).getAttribute('href')).toBe('#/runs/4990?tc=ZZI-0001');
    expect(screen.getByRole('link', { name: 'RUN 4990' }).getAttribute('href')).toBe('#/runs/4990?tc=ZZI-0001');
    expect(screen.getByText(/박영희/)).toBeTruthy();
    expect(screen.queryByRole('link', { name: '테스트 작성 › 결정 필요에서 판정합니다' })).toBeNull();
    expect(screen.queryByRole('button', { name: '화면이 맞음으로 변경' })).toBeNull();
  });

  it('작성 때 테스트 문제로 정한 Fail 은 그 작성 요청으로 간다', async () => {
    열기({ priorJudgment: 지난({ kind: 'TEST', requestId: 321, byName: '맥시' }) });

    expect(await screen.findAllByText('판정함 · 테스트 문제')).toHaveLength(1);
    expect(screen.getByRole('link', { name: '판정함 · 테스트 문제' }).getAttribute('href')).toBe('#/authoring/321');
    expect(screen.getByRole('link', { name: '작성 요청 #321' }).getAttribute('href')).toBe('#/authoring/321');
  });

  it('지난 판정이 없으면 꼬리표 없이 결정 필요로 가는 고리다', async () => {
    열기({ priorJudgment: null });

    await screen.findByRole('link', { name: '테스트 작성 › 결정 필요에서 판정합니다' });
    expect(screen.queryByText(/^판정함/)).toBeNull();
  });
});

describe('Issue Bunker 를 이은 프로젝트', () => {
  it('보일 등록이 없어도 닫힌 이슈의 지난 판정이 있으면 그 이슈 고리를 그린다', async () => {
    열기({ bts: null, priorJudgment: 지난({ kind: 'FLAKY', issueKey: 'DM-12', url: 'https://bts.example.com/issues/DM-12' }) });

    expect(await screen.findAllByText('판정함 · 흔들림')).toHaveLength(1);
    expect(screen.getByRole('link', { name: '판정함 · 흔들림' }).getAttribute('href')).toBe('https://bts.example.com/issues/DM-12');
    expect(screen.getByRole('link', { name: 'Issue Bunker DM-12 · 흔들림으로 닫힘' }).getAttribute('href')).toBe('https://bts.example.com/issues/DM-12');
  });

  it('이 실행의 이슈가 열려 있으면 판정 줄은 그 이슈 그대로이고, 지난 판정은 헤더 꼬리표가 보이고 누르면 그 이슈로 간다', async () => {
    열기({
      bts: { issueKey: 'DM-30', url: 'https://bts.example.com/issues/DM-30', state: 'SENT', reason: null, resolution: null },
      priorJudgment: 지난({ kind: 'ENV', issueKey: 'DM-12', url: 'https://bts.example.com/issues/DM-12' }),
    });

    expect(await screen.findAllByText('판정함 · 환경 문제')).toHaveLength(1);
    const 꼬리표 = screen.getByRole('link', { name: '판정함 · 환경 문제' });
    expect(꼬리표.getAttribute('href')).toBe('https://bts.example.com/issues/DM-12');
    expect(꼬리표.getAttribute('title')).toBe('Issue Bunker DM-12');
    expect(screen.getByRole('link', { name: 'Issue Bunker DM-30 에서 확인 중' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: /DM-12/ })).toBeNull();
  });
});

describe('게임 · 같은 빌드에서 Pass 한 Fail', () => {
  it('흔들리는 테스트 꼬리표가 Pass 한 실행에서 이 케이스 카드를 펼친 채 연다', async () => {
    열기({ flakyPassRun: 5002 });

    const 꼬리표 = await screen.findByRole('link', { name: '흔들리는 테스트' });
    expect(꼬리표.getAttribute('href')).toBe('#/runs/5002?tc=ZZI-0001');
    expect(꼬리표.getAttribute('title')).toBe('같은 빌드의 RUN 5002에서 Pass');
  });

  it('같은 빌드에서 Pass 한 실행이 없으면 꼬리표가 없다', async () => {
    열기({ flakyPassRun: null });

    await screen.findAllByText('회원가입');
    expect(screen.queryByRole('link', { name: '흔들리는 테스트' })).toBeNull();
  });

  it('실행 차례 표에서 Fail 줄을 펼쳐도 판정함 · 흔들리는 테스트 꼬리표가 하나씩 선다', async () => {
    vi.spyOn(api, 'failures').mockResolvedValue(
      쪽([케이스('B', '이름-B', [장치('android', 2)], { priorJudgment: 지난({ kind: 'SCREEN', requestId: 77 }), flakyPassRun: 5002 })]),
    );
    흐름그리기([항목(1, 'A', 'android', 'FAIL'), 항목(2, 'B', 'android', 'FAIL')]);
    fireEvent.click(within(줄안('B')).getAllByRole('button')[0]!);

    expect(await within(줄안('B')).findAllByText('판정함 · 화면이 맞음')).toHaveLength(1);
    expect(within(줄안('B')).getAllByRole('link', { name: '흔들리는 테스트' })).toHaveLength(1);
    expect(within(줄안('B')).getByRole('link', { name: '작성 요청 #77' }).getAttribute('href')).toBe('#/authoring/77');
  });
});
