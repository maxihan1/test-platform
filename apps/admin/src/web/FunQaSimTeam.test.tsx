// @vitest-environment jsdom
// 설치물이 없는 게임(보스전처럼 캐릭터가 쓰러지면 지는 게임)의 fun QA 리포트는 HP 를 팀 HP 로 부르고, 빈 칸만 나오는 [최적 배치] · [로드아웃 순위]를 숨긴다 (2026-12-20 사용자)
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import type { 펀QA리포트 } from '../authoring/funQa.js';
import { 설치물없음 } from '../authoring/funQaSim.js';

import { FunQaSim } from './FunQaSim.js';
import { 실제플레이탭 } from './FunQaSimActual.js';

afterEach(cleanup);

type 칸타입 = NonNullable<펀QA리포트['sim']>['cells'][number];
const 칸 = (stage: string, 덮음: Partial<칸타입> = {}): 칸타입 => ({
  stage,
  waves: 1,
  reached: 1,
  hp: [900],
  teams: [{ team: ['전사'], result: 'clear', rate: 80, reached: 1, power: 1 }],
  plants: [],
  actions: [{ cat: 0, name: '전사', role: '공격수', lane: '-', attack: 5, plant: 0, grow: 0, feed: 0, pick: 0 }],
  loadouts: [],
  shared: null,
  ...덮음,
});
const 리포트: 펀QA리포트 = {
  summary: '보스전 요약',
  stages: [{ key: '보스방@1P', name: '보스 방 1P', plays: 50, cleared: 40, power: 1 }],
  items: [],
  sim: { maps: [{ key: '보스방', baseHp: 1200, base: null, paths: [] }], cells: [칸('보스방@1P', { actual: { result: 'clear', reached: 1, hp: [700], sec: 90, why: null } })] },
};

describe('설치물이 없는 게임의 fun QA 리포트', () => {
  it('어느 칸에도 심은 자리 · 로드아웃 비교가 없을 때만 설치물이 없는 게임으로 본다', () => {
    expect(설치물없음(리포트.sim!)).toBe(true);
    expect(설치물없음({ ...리포트.sim!, cells: [칸('보스방@1P', { loadouts: [{ cat: 0, name: '전사', ranks: [] }] })] })).toBe(false);
    expect(설치물없음({ ...리포트.sim!, cells: [칸('보스방@1P', { plants: [{ cat: 0, kind: '해바라기', level: 1, at: [1, 1] }] })] })).toBe(false);
  });

  it('[시뮬레이션 결과]는 웨이브별 팀 HP 를 보이고 [최적 배치] · [로드아웃 순위]를 숨기며, 배수 설명은 캐릭터 공격 · 스킬 · 아이템 재사용 속도다', () => {
    render(<FunQaSim 리포트={리포트} sim={리포트.sim!} />);
    expect(screen.getByRole('heading', { name: '웨이브별 팀 HP (Team HP per Wave)' })).toBeTruthy();
    expect(screen.getByRole('img', { name: '웨이브별 남은 팀 체력' })).toBeTruthy();
    for (const 이름 of ['웨이브별 거점 HP (Base HP per Wave)', '최적 배치 (Optimal Placement)', '로드아웃 순위 (Loadout Ranking)']) {
      expect(screen.queryByRole('heading', { name: 이름 })).toBeNull();
    }
    expect(screen.getByText(/캐릭터 공격 · 스킬 · 아이템 재사용 속도가 지금의 몇 배/)).toBeTruthy();
  });

  it('[실제 플레이] 탭은 시뮬 예측 · 실제 플레이의 마지막 HP 와 그림을 팀 HP 로 부른다', () => {
    render(<실제플레이탭 service="BRM" 번호={7} 리포트={리포트} sim={리포트.sim!} plans={['보스방@1P']} />);
    expect(screen.getByText('클리어 · 1/1 웨이브 · 마지막 팀 HP 900')).toBeTruthy();
    expect(screen.getByText('클리어 · 1/1 웨이브 · 마지막 팀 HP 700 · 1분 30초')).toBeTruthy();
    expect(screen.getByRole('img', { name: '웨이브별 팀 HP, 시뮬 예측과 실제 플레이' })).toBeTruthy();
    expect(screen.queryByText(/거점/)).toBeNull();
  });
});
