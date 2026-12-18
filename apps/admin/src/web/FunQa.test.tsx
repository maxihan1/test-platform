// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { 펀QA리포트 } from '../authoring/funQa.js';

import type { FunQa실행, FunQa응답 } from './api.js';
import { FunQa } from './FunQa.js';
import { 막대폭, 표열 } from './funQaView.js';

let 답: FunQa응답;
let 실행들: FunQa실행[] = [];
const 만든본문: unknown[] = [];

vi.mock('./api.js', async () => {
  const 진짜 = await vi.importActual<typeof import('./api.js')>('./api.js');
  return {
    ...진짜,
    api: {
      getFunQa: () => Promise.resolve(답),
      listFunQaRuns: () => Promise.resolve({ runs: 실행들 }),
      createAuthoringRequest: (_service: string, body: unknown) => {
        만든본문.push(body);
        return Promise.resolve({ id: 90 });
      },
      submitAuthoringRequest: () => Promise.resolve({ ok: true }),
      discardAuthoring: () => Promise.resolve({}),
    },
  };
});

beforeEach(() => {
  만든본문.length = 0;
  실행들 = [];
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
    답 = { canStart: true, options: { maps: [], players: [1] }, request: { id: 77, finishedAt: '2026-11-30T03:00:00.000Z', requestedByName: '테스터', buildNo: '59' }, report: 리포트 };
    render(<FunQa service="ARW" 번호={77} />);
    expect(await screen.findByRole('heading', { level: 1, name: /리포트 #77/ })).toBeTruthy();
    expect(screen.getByText('← 리포트 목록').getAttribute('href')).toBe('#/funqa');
    expect(screen.getByText('측정 #77').closest('a')).toBeNull();
    expect(screen.getByText('빌드 59')).toBeTruthy();
    expect(screen.getByText('플레이 22회')).toBeTruthy();
    expect(screen.queryByRole('tab')).toBeNull();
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
    답 = { canStart: true, options: { maps: [], players: [1] }, request: { id: 77, finishedAt: '2026-11-30T03:00:00.000Z', requestedByName: '테스터', buildNo: '59' }, report: 리포트 };
    render(<FunQa service="ARW" 번호={77} />);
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
    답 = { canStart: true, options: { maps: [], players: [1] }, request: { id: 77, finishedAt: '2026-11-30T03:00:00.000Z', requestedByName: '테스터', buildNo: '59' }, report: 리포트 };
    render(<FunQa service="ARW" 번호={77} />);
    await screen.findByRole('table', { name: '스테이지별 지표' });
    fireEvent.click(목록단추(/^2스테이지/));
    const 카드 = screen.getByRole('article', { name: '클리어 시간' });
    expect(within(카드).getByText('2회 시뮬레이션해서 측정한 값입니다')).toBeTruthy();
    expect(within(카드).getByText('횟수 적음')).toBeTruthy();
    expect(within(카드).getByText('플레이 횟수가 적어 값이 흔들릴 수 있습니다')).toBeTruthy();
  });

  it('플레이하지 않은 스테이지는 사정(note)과 항목이 없다는 글만 보인다', async () => {
    답 = { canStart: true, options: { maps: [], players: [1] }, request: { id: 77, finishedAt: '2026-11-30T03:00:00.000Z', requestedByName: '테스터', buildNo: '59' }, report: 리포트 };
    render(<FunQa service="ARW" 번호={77} />);
    await screen.findByRole('table', { name: '스테이지별 지표' });
    fireEvent.click(목록단추(/^4스테이지/));
    expect(screen.getByText('앞 스테이지를 못 깨서 못 감')).toBeTruthy();
    expect(screen.getByText('아직 플레이하지 않아 항목이 없습니다')).toBeTruthy();
    expect(screen.queryByRole('article')).toBeNull();
  });

  it('리포트 목록은 끝난 원래 측정만 한 줄씩이고 줄 번호가 그 리포트로 간다. 없으면 [측정]으로 안내한다', async () => {
    render(<FunQa service="ARW" />);
    expect(await screen.findByText('아직 fun QA 리포트가 없습니다')).toBeTruthy();
    expect(screen.getByRole('link', { name: '측정으로 이동' }).getAttribute('href')).toBe('#/funqa/run');
    cleanup();

    const 줄 = (덮을: Partial<FunQa실행>): FunQa실행 => ({ id: 1, status: 'DONE', createdAt: '2026-12-09T01:00:00.000Z', finishedAt: '2026-12-09T02:00:00.000Z', buildNo: '59', maps: ['a', 'b'], players: [1, 2], replayOf: null, play: true, requestedByName: '테스터', stage: null, error: null, cleared1P: 2, playedByPlayers: [{ players: 1, played: 1, cells: 2 }, { players: 2, played: 0, cells: 2 }], canResume: false, canDiscard: false, ...덮을 });
    실행들 = [줄({ id: 5, status: 'RUNNING', finishedAt: null }), 줄({ id: 4, replayOf: 3, maps: ['a'], players: [1] }), 줄({ id: 3 }), 줄({ id: 2, maps: [], players: [], cleared1P: null, playedByPlayers: [] })];
    render(<FunQa service="ARW" />);
    const 표 = await screen.findByRole('table');
    expect(within(표).getAllByRole('row').slice(1).map((r) => within(r).getAllByRole('cell').map((c) => c.textContent).filter((_, i) => [0, 2, 3, 4, 5].includes(i)))).toEqual([
      ['#3', '59', '맵 2곳 · 1P · 2P', '2곳', '1P 1/22P 0/2'],
      ['#2', '59', '시뮬레이션 전 버전', '—', '—'],
    ]);
    expect(within(표).getByRole('link', { name: '#3' }).getAttribute('href')).toBe('#/funqa/3');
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

describe('fun QA 시뮬 화면 (결정 47)', () => {
  type 칸타입 = NonNullable<펀QA리포트['sim']>['cells'][number];
  const 순위 = (loadout: string, rate: number) => ({ loadout, clear: true, rate, reached: 5 });
  const 칸 = (stage: string, 덮음: Partial<칸타입>): 칸타입 => ({
    stage,
    waves: 6,
    reached: 6,
    hp: [50, 40, 30],
    teams: [],
    plants: [],
    actions: [],
    loadouts: [],
    shared: null,
    ...덮음,
  });
  const 행동 = (cat: number, name: string) => ({ cat, name, role: '공격', lane: '왼길', attack: 5, plant: 2, grow: 1, feed: 0, pick: 0 });
  const 시뮬: 펀QA리포트 = {
    summary: '시뮬 요약',
    stages: [
      { key: '눈@1P', name: '눈사람 1P', plays: 50, cleared: 30, level: '쉬움', power: 1 },
      { key: '눈@2P', name: '눈사람 2P', plays: 0, cleared: 0, level: '쉬움' },
      { key: '절벽@1P', name: '절벽 1P', plays: 50, cleared: 0, level: '어려움', power: 0.5 },
      { key: '절벽@2P', name: '절벽 2P', plays: 50, cleared: 20, level: '어려움', power: 0.5 },
      { key: '유적@1P', name: '유적 1P', plays: 50, cleared: 0, level: '지옥', power: null },
      { key: '유적@2P', name: '유적 2P', plays: 50, cleared: 0, level: '지옥', power: 3 },
    ],
    items: [],
    sim: {
      maps: [
        { key: '눈', baseHp: 50, base: [0, 0], paths: [{ name: '길1', points: [[0, 0], [10, 10]] }] },
        { key: '절벽', baseHp: 50, base: [0, 0], paths: [] },
        { key: '유적', baseHp: 50, base: null, paths: [] },
      ],
      cells: [
        칸('눈@1P', {
          teams: [{ team: ['캣피'], result: 'clear', rate: 80, reached: 6, power: 1 }, { team: ['루미'], result: 'fail', rate: 0, reached: 3, power: null }],
          actions: [행동(0, '캣피')],
          loadouts: [{ cat: 0, name: '캣피', ranks: [순위('가나다', 80)] }, { cat: 0, name: '루미', ranks: [순위('라마바', 60)] }],
          plants: [{ cat: 0, kind: '해바라기', level: 2, at: [5, 5] }],
        }),
        칸('절벽@1P', { reached: 3, teams: [{ team: ['보보'], result: 'fail', rate: 0, reached: 3, power: 0.5 }], actions: [행동(0, '보보')], loadouts: [{ cat: 0, name: '보보', ranks: [순위('사아자', 10)] }] }),
        칸('절벽@2P', {
          teams: [{ team: ['캣피', '루미'], result: 'clear', rate: 70, reached: 6, power: 0.5 }],
          actions: [행동(0, '캣피'), 행동(1, '루미')],
          loadouts: [{ cat: 0, name: '캣피', ranks: [순위('가나다', 70)] }, { cat: 1, name: '루미', ranks: [순위('라마바', 70)] }],
          shared: { clear: true, reached: 6 },
        }),
        칸('유적@1P', { reached: 1, teams: [{ team: ['보보'], result: 'fail', rate: 0, reached: 1, power: null }] }),
        칸('유적@2P', { reached: 2, teams: [{ team: ['보보', '루미'], result: 'fail', rate: 0, reached: 2, power: 3 }] }),
      ],
    },
  };
  const 열기 = async (plans: string[] = ['눈@1P']) => {
    답 = { canStart: true, options: { maps: [], players: [1] }, request: { id: 78, finishedAt: '2026-12-08T03:00:00.000Z', requestedByName: '테스터', buildNo: '59' }, report: 시뮬, plans };
    render(<FunQa service="CAT" 번호={78} />);
    await screen.findByRole('heading', { name: '난이도 곡선 (Difficulty Curve)' });
  };
  const 구획 = (이름: string) => screen.getByRole('region', { name: 이름 });
  const 팀 = () => within(구획('팀 구성 티어 (Team Comp Tier)'));

  it('시안 순서의 구획이 보이고 옛 스테이지 목록 · 표는 없다', async () => {
    await 열기();
    for (const 이름 of ['난이도 곡선 (Difficulty Curve)', '인원별 클리어 매트릭스 (Clear Matrix)', '맵별 상세', '팀 구성 티어 (Team Comp Tier)', '웨이브별 거점 HP (Base HP per Wave)', '최적 배치 (Optimal Placement)', '역할 분담 (Role Split)', '로드아웃 순위 (Loadout Ranking)', '자원 공유 비교 (Shared Economy)', '난이도 역전 (Difficulty Inversion)']) {
      expect(screen.getByRole('heading', { name: 이름 })).toBeTruthy();
    }
    expect(screen.getByText('시뮬 요약')).toBeTruthy();
    expect(screen.queryByRole('navigation', { name: '스테이지' })).toBeNull();
    expect(screen.queryByRole('table', { name: '스테이지별 지표' })).toBeNull();
  });

  it('핵심 숫자 · 매트릭스 칸 · 난이도 역전을 계산해 보인다', async () => {
    await 열기();
    expect(screen.getByText('혼자(1P) 클리어한 맵').previousElementSibling!.textContent).toBe('1');
    expect(screen.getByText('2명 안에 클리어한 맵').previousElementSibling!.textContent).toBe('2');
    expect(screen.getByText('2명도 실패한 맵').previousElementSibling!.textContent).toBe('1');
    expect(screen.getByText('실패한 맵 중 가장 작은 요구 전력 (Required Power)').previousElementSibling!.textContent).toBe('3×');
    const 표 = within(screen.getByRole('table', { name: '인원별 클리어 매트릭스 (Clear Matrix)' }));
    expect(표.getByText('팀 비교 점수 80')).toBeTruthy();
    expect(표.getByText('추정')).toBeTruthy();
    expect(표.getByText('3/6 웨이브')).toBeTruthy();
    expect(within(구획('난이도 역전 (Difficulty Inversion)')).getByText('눈사람 (쉬움) 1× > 절벽 (어려움) 0.5×')).toBeTruthy();
    expect(within(구획('자원 공유 비교 (Shared Economy)')).getByText('절벽 · 2P')).toBeTruthy();
  });

  it('인원 단추를 누르면 팀 구성 티어 · 역할 분담 · 로드아웃이 그 칸으로 바뀐다', async () => {
    await 열기();
    fireEvent.change(screen.getByRole('combobox', { name: '맵' }), { target: { value: '절벽' } });
    expect(팀().getByText('보보')).toBeTruthy();
    expect(within(구획('역할 분담 (Role Split)')).getAllByText(/공격 5/)).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: '2P' }));
    expect(팀().getByText('캣피 · 루미')).toBeTruthy();
    expect(팀().queryByText('보보')).toBeNull();
    expect(within(구획('역할 분담 (Role Split)')).getAllByText(/공격 5/)).toHaveLength(2);
    const 선택 = within(구획('로드아웃 순위 (Loadout Ranking)')).getByRole('combobox', { name: '캐릭터' });
    expect(within(선택).getByRole('option', { name: '루미 (2번)' })).toBeTruthy();
    fireEvent.change(선택, { target: { value: '1' } });
    expect(within(구획('로드아웃 순위 (Loadout Ranking)')).getByText('라마바')).toBeTruthy();
  });

  it('맵을 바꾸면 팀 구성 티어가 그 맵으로 바뀌고, 1P 로드아웃은 줄 순서로 고른다', async () => {
    await 열기();
    expect(팀().getByText('캣피')).toBeTruthy();
    const 선택 = within(구획('로드아웃 순위 (Loadout Ranking)')).getByRole('combobox', { name: '캐릭터' });
    expect(within(선택).getAllByRole('option').map((o) => o.textContent)).toEqual(['캣피', '루미']);
    expect(within(구획('로드아웃 순위 (Loadout Ranking)')).getByText('팀 비교 점수 80')).toBeTruthy();
    fireEvent.change(선택, { target: { value: '1' } });
    expect(within(구획('로드아웃 순위 (Loadout Ranking)')).getByText('라마바')).toBeTruthy();
    fireEvent.change(screen.getByRole('combobox', { name: '맵' }), { target: { value: '절벽' } });
    expect(팀().getByText('보보')).toBeTruthy();
    expect(팀().queryByText('캣피')).toBeNull();
    expect(within(구획('로드아웃 순위 (Loadout Ranking)')).getByText('사아자')).toBeTruthy();
  });

  it('칸이 없는 인원은 건너뛴 칸이라는 한 줄만 보인다', async () => {
    await 열기();
    fireEvent.click(screen.getByRole('button', { name: '2P' }));
    expect(screen.getByText('더 작은 인원이 클리어해 건너뛴 칸입니다')).toBeTruthy();
    expect(screen.queryByRole('region', { name: '팀 구성 티어 (Team Comp Tier)' })).toBeNull();
    expect(screen.queryByRole('region', { name: '웨이브별 거점 HP (Base HP per Wave)' })).toBeNull();
  });

  const 실제탭 = () => fireEvent.click(screen.getByRole('tab', { name: '실제 플레이' }));

  it('리포트 상세 맨 위에 [시뮬레이션 결과] · [실제 플레이] 탭이 있고, 실제 플레이 비교는 [실제 플레이] 탭에만 있다', async () => {
    await 열기();
    expect(screen.getByRole('tab', { name: '시뮬레이션 결과' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.queryByRole('region', { name: '시뮬 예측 vs 실제 플레이 (Sim vs Actual)' })).toBeNull();
    실제탭();
    expect(screen.queryByRole('heading', { name: '난이도 곡선 (Difficulty Curve)' })).toBeNull();
    expect(구획('시뮬 예측 vs 실제 플레이 (Sim vs Actual)')).toBeTruthy();
  });

  it('미플레이 맵은 카드와 [실제 플레이] 버튼이 서고, 누르고 확인하면 그 맵만 플레이하는 측정을 건 뒤 [측정]으로 간다', async () => {
    await 열기();
    실제탭();
    const 비교 = within(구획('시뮬 예측 vs 실제 플레이 (Sim vs Actual)'));
    expect(비교.getByText('미플레이')).toBeTruthy();
    expect(비교.getByText('1P 맵 2곳은 저장된 최선 작전이 없어 실제 플레이 대상이 아닙니다')).toBeTruthy();
    fireEvent.click(비교.getByRole('button', { name: '1P 미플레이 맵 1곳 실제 플레이' }));
    expect(screen.getByText('눈사람 · 1P · 이 리포트의 최선 작전으로 Windows PC 에서 플레이합니다. 결과는 이 리포트에 덧붙습니다')).toBeTruthy();
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: '실제 플레이' }));
    await waitFor(() => expect(window.location.hash).toBe('#/funqa/run'));
    expect(만든본문).toEqual([{ kind: 'AUTHOR', params: { funQa: true, replayOf: 78, maps: ['눈'], players: [1] } }]);
  });

  it('인원 버튼으로 2P 칸 카드를 보고, 2P 칸의 [실제 플레이]는 그 맵 · 2P 로 측정을 건다', async () => {
    await 열기(['눈@1P', '절벽@2P']);
    실제탭();
    const 비교 = within(구획('시뮬 예측 vs 실제 플레이 (Sim vs Actual)'));
    expect(비교.getByRole('button', { name: '1P' }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(비교.getByRole('button', { name: '2P' }));
    expect(비교.getByRole('heading', { name: /절벽 · 캣피 \+ 루미/ })).toBeTruthy();
    expect(비교.queryByRole('heading', { name: /눈사람/ })).toBeNull();
    expect(비교.getByText('2P 맵 2곳은 저장된 최선 작전이 없어 실제 플레이 대상이 아닙니다')).toBeTruthy();
    fireEvent.click(비교.getByRole('button', { name: '실제 플레이' }));
    expect(screen.getByText('절벽 · 2P · 이 리포트의 최선 작전으로 Windows PC 에서 플레이합니다. 결과는 이 리포트에 덧붙습니다')).toBeTruthy();
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: '실제 플레이' }));
    await waitFor(() => expect(window.location.hash).toBe('#/funqa/run'));
    expect(만든본문).toEqual([{ kind: 'AUTHOR', params: { funQa: true, replayOf: 78, maps: ['절벽'], players: [2] } }]);
  });

  it('작전이 저장되지 않은 리포트는 버튼이 꺼지고 다시 측정하라고 안내한다', async () => {
    await 열기([]);
    실제탭();
    const 비교 = within(구획('시뮬 예측 vs 실제 플레이 (Sim vs Actual)'));
    expect((비교.getByRole('button', { name: '실제 플레이' }) as HTMLButtonElement).disabled).toBe(true);
    expect(비교.queryByRole('button', { name: /미플레이 맵/ })).toBeNull();
    expect(비교.getByText('저장된 최선 작전이 없어 여기서 실제 플레이를 시작할 수 없습니다. 실제 플레이는 Windows PC 게임에서 최선 작전을 저장한 측정만 할 수 있습니다')).toBeTruthy();
  });

  it('실제 플레이 결과가 있는 칸마다 시뮬 예측과 실제를 나란히 보이고, 예측과 다르면 다름 배지와 이유 · [다시 플레이]를 단다', async () => {
    const 원래 = 시뮬.sim!.cells[0]!;
    시뮬.sim!.cells[0] = { ...원래, actual: { result: 'fail', reached: 4, hp: [50, 40, 30, 20, 0], sec: 305, why: '5웨이브에서 거점이 무너졌다' } };
    try {
      await 열기();
      실제탭();
      const 비교 = within(구획('시뮬 예측 vs 실제 플레이 (Sim vs Actual)'));
      expect(비교.getByRole('heading', { name: /눈사람 · 캣피/ })).toBeTruthy();
      expect(비교.getByText('예측과 다름')).toBeTruthy();
      expect(비교.getByText('클리어 · 6/6 웨이브 · 마지막 거점 HP 30')).toBeTruthy();
      expect(비교.getByText('4/6 웨이브까지 버티고 실패했습니다 · 5분 5초')).toBeTruthy();
      expect(비교.getByText('5웨이브에서 거점이 무너졌다')).toBeTruthy();
      expect(비교.getByRole('img', { name: '웨이브별 거점 HP, 시뮬 예측과 실제 플레이' })).toBeTruthy();
      expect(비교.getByRole('button', { name: '다시 플레이' })).toBeTruthy();
      expect(비교.queryByRole('button', { name: /미플레이 맵/ })).toBeNull();
    } finally {
      시뮬.sim!.cells[0] = 원래;
    }
  });

  it('시뮬이 클리어하지 못한 칸도 작전이 있으면 클리어 칸 뒤에 카드가 서고, 같은 웨이브까지 버티고 실패하면 예측과 같음이다', async () => {
    await 열기(['눈@1P', '절벽@1P']);
    실제탭();
    const 비교 = within(구획('시뮬 예측 vs 실제 플레이 (Sim vs Actual)'));
    expect(비교.getAllByRole('heading', { level: 4 }).map((h) => h.textContent)).toEqual(['눈사람 · 캣피미플레이', '절벽 · 보보미플레이']);
    expect(비교.getByText('클리어하지 못함 · 3/6 웨이브까지 버팀')).toBeTruthy();
    expect(비교.getByText('1P 맵 1곳은 저장된 최선 작전이 없어 실제 플레이 대상이 아닙니다')).toBeTruthy();
    expect(비교.getByRole('button', { name: '1P 미플레이 맵 2곳 실제 플레이' })).toBeTruthy();
    cleanup();
    const 원래 = 시뮬.sim!.cells[1]!;
    시뮬.sim!.cells[1] = { ...원래, actual: { result: 'fail', reached: 3, hp: [50, 30, 10, 0], sec: 200, why: '4웨이브에서 실패했습니다(마지막으로 읽은 거점 HP 10)' } };
    try {
      await 열기(['눈@1P', '절벽@1P']);
      실제탭();
      const 다시 = within(구획('시뮬 예측 vs 실제 플레이 (Sim vs Actual)'));
      expect(다시.getByRole('heading', { name: /절벽 · 보보/ }).textContent).toContain('예측과 같음');
      expect(다시.getByText('3/6 웨이브까지 버티고 실패했습니다 · 3분 20초')).toBeTruthy();
    } finally {
      시뮬.sim!.cells[1] = 원래;
    }
  });

  it('플레이하지 못한 칸(none)은 미플레이로 세어 [실제 플레이] 버튼이 선다', async () => {
    const 원래 = 시뮬.sim!.cells[0]!;
    시뮬.sim!.cells[0] = { ...원래, actual: { result: 'none', reached: 0, hp: [], sec: 0, why: 'PC 를 쓸 수 없어 플레이하지 못했습니다' } };
    try {
      await 열기();
      실제탭();
      const 비교 = within(구획('시뮬 예측 vs 실제 플레이 (Sim vs Actual)'));
      expect(비교.getByText('플레이하지 못했습니다')).toBeTruthy();
      expect(비교.getByRole('button', { name: '1P 미플레이 맵 1곳 실제 플레이' })).toBeTruthy();
      expect(비교.getByRole('button', { name: '실제 플레이' })).toBeTruthy();
    } finally {
      시뮬.sim!.cells[0] = 원래;
    }
  });
});
