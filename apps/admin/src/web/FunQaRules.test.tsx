// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { 펀QA리포트 } from '../authoring/funQa.js';
import type { 시뮬배움 } from '../authoring/funQaSim.js';

import type { FunQa응답 } from './api.js';
import { FunQa } from './FunQa.js';

let 답: FunQa응답;

vi.mock('./api.js', async () => {
  const 진짜 = await vi.importActual<typeof import('./api.js')>('./api.js');
  return { ...진짜, api: { getFunQa: () => Promise.resolve(답), listFunQaRuns: () => Promise.resolve({ runs: [] }) } };
});

afterEach(cleanup);

type 칸타입 = NonNullable<펀QA리포트['sim']>['cells'][number];
const 칸 = (stage: string, 덮음: Partial<칸타입>): 칸타입 => ({ stage, waves: 3, reached: 3, hp: [50, 40, 30], teams: [], plants: [], actions: [], loadouts: [], shared: null, ...덮음 });

const 배움: 시뮬배움 = {
  rules: [
    { map: null, text: '처치하면 고기 1개가 떨어진다', source: '게임 코드:Crawler.Gameplay:MeatDrop::Drop', status: 'code' },
    { map: '눈', text: '1웨이브는 유령 15마리다', source: 'game-calc/winter.json#웨이브[0]', status: 'measured' },
    { map: '절벽', text: '절벽 길은 하나다', source: 'stage:Fall2', status: 'assumed' },
  ],
  hand: [
    { action: '심기', tries: 22, ok: 20, sec: 3.93 },
    { action: '근접 공격', tries: 5, ok: 0, sec: 0.5 },
  ],
  maps: [
    { map: '눈', sync: 0.96, why: null, refSync: 0.95 },
    { map: '절벽', sync: null, why: '측정 기록이 없습니다', refSync: null },
  ],
  reference: [{ stage: '눈@1P', clear: 0.902, plan: '루미 · 쌍둥이 꽃' }],
};

function 리포트(learn?: 시뮬배움): 펀QA리포트 {
  return {
    summary: '시뮬 요약',
    stages: [
      { key: '눈@1P', name: '눈사람 1P', plays: 1000, cleared: 0, level: '쉬움', power: 1 },
      { key: '눈@2P', name: '눈사람 2P', plays: 1000, cleared: 940, level: '쉬움', power: 1 },
      { key: '절벽@1P', name: '절벽 1P', plays: 50, cleared: 20, level: '어려움', power: 1 },
    ],
    items: [],
    sim: {
      maps: [
        { key: '눈', baseHp: 50, base: null, paths: [] },
        { key: '절벽', baseHp: 50, base: null, paths: [] },
      ],
      cells: [
        칸('눈@1P', { mc: { runs: 1000, wins: 0, waveLoss: [0.7, 0.3, 0] } }),
        칸('눈@2P', { teams: [{ team: ['루미', '캣피'], result: 'clear', rate: 86, reached: 3, power: 1 }], mc: { runs: 1000, wins: 940, waveLoss: [0.06, 0, 0] } }),
        칸('절벽@1P', { teams: [{ team: ['보보'], result: 'clear', rate: 40, reached: 3, power: 1 }] }),
      ],
      ...(learn === undefined ? {} : { learn }),
    },
  };
}

const 열기 = async (report: 펀QA리포트, plans: string[] = []) => {
  답 = { canStart: true, options: { maps: [], players: [1] }, request: { id: 80, finishedAt: null, requestedByName: '테스터', buildNo: '59' }, report, plans };
  render(<FunQa service="CAT" 번호={80} />);
  await screen.findByRole('heading', { name: '난이도 곡선 (Difficulty Curve)' });
};
const 구획 = (이름: string) => within(screen.getByRole('region', { name: 이름 }));

describe('fun QA 게임 규칙 탭 · 몬테카를로 (결정 48)', () => {
  it('규칙 확인 데이터(learn)가 없는 리포트에는 [게임 규칙] 탭이 없다', async () => {
    await 열기(리포트());
    expect(screen.queryByRole('tab', { name: '게임 규칙' })).toBeNull();
  });

  it('[게임 규칙] 탭은 엔진 싱크 · 사람 기록 비교 · 도우미 실력 · 맵별 규칙을 보인다', async () => {
    await 열기(리포트(배움));
    fireEvent.click(screen.getByRole('tab', { name: '게임 규칙' }));
    const 싱크 = 구획('엔진 싱크 (Engine Sync)');
    expect(싱크.getByText('96%')).toBeTruthy();
    expect(싱크.getByText('95%')).toBeTruthy();
    expect(싱크.getByText('측정 기록이 없습니다')).toBeTruthy();
    const 비교 = 구획('사람 기록과 비교 (Reference)');
    expect(비교.getByText('눈사람 1P')).toBeTruthy();
    expect(비교.getByText('0%')).toBeTruthy();
    expect(비교.getByText('90.2%')).toBeTruthy();
    const 손 = 구획('도우미 실력 (Helper Skill)');
    expect(손.getByText('20/22 · 90.9%')).toBeTruthy();
    expect(손.getByText('0/5 · 0%').className).toContain('fqs-low');
    const 규칙 = 구획('게임 규칙 (Game Rules)');
    expect(규칙.getByText('1웨이브는 유령 15마리다')).toBeTruthy();
    expect(규칙.getByText('처치하면 고기 1개가 떨어진다')).toBeTruthy();
    expect(규칙.queryByText('절벽 길은 하나다')).toBeNull();
    fireEvent.change(규칙.getByRole('combobox', { name: '맵' }), { target: { value: '절벽' } });
    expect(규칙.getByText('절벽 길은 하나다')).toBeTruthy();
    expect(규칙.queryByText('1웨이브는 유령 15마리다')).toBeNull();
    expect(규칙.getByText('추정')).toBeTruthy();
  });

  it('클리어 매트릭스는 몬테카를로 칸에서 예상 클리어율을 쓰고, 팀 구성 티어는 같은 칸이라도 % 없는 팀 비교 점수를 쓴다', async () => {
    await 열기(리포트());
    const 표 = within(screen.getByRole('table', { name: '인원별 클리어 매트릭스 (Clear Matrix)' }));
    expect(표.getByText('예상 클리어율 94%')).toBeTruthy();
    expect(표.queryByText('팀 비교 점수 86')).toBeNull();
    expect(표.getByText('팀 비교 점수 40')).toBeTruthy();
    expect(구획('팀 구성 티어 (Team Comp Tier)').getByText('팀 비교 점수 86')).toBeTruthy();
  });

  it('맵별 상세의 웨이브별 패배 비율은 몬테카를로 칸에만 서고 웨이브마다 진 비율과 클리어 비율을 보인다', async () => {
    await 열기(리포트());
    const 막대 = 구획('웨이브별 패배 비율 (Wave Loss Rate)');
    expect(막대.getByText('1웨이브에서 패배')).toBeTruthy();
    expect(막대.getByText('6%')).toBeTruthy();
    expect(막대.getByText('94%')).toBeTruthy();
    fireEvent.change(screen.getByRole('combobox', { name: '맵' }), { target: { value: '절벽' } });
    expect(screen.queryByRole('region', { name: '웨이브별 패배 비율 (Wave Loss Rate)' })).toBeNull();
  });

  it('[실제 플레이] 탭은 몬테카를로 클리어가 0회여도 작전이 저장된 1P 맵을 카드로 남긴다', async () => {
    await 열기(리포트(), ['눈']);
    fireEvent.click(screen.getByRole('tab', { name: '실제 플레이' }));
    const 비교 = 구획('시뮬 예측 vs 실제 플레이 (Sim vs Actual)');
    expect(비교.getByRole('button', { name: '미플레이 맵 1곳 실제 플레이' })).toBeTruthy();
    expect(비교.queryByText(/혼자\(1P\) 클리어하지 못한 맵/)).toBeNull();
  });
});
