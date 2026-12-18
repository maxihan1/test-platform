// @vitest-environment jsdom
// fun QA [실제 플레이] 칸 카드의 [영상 보기] — 녹화 위치가 있는 칸만 버튼이 보이고, 칸 시작 조각 · 초에서 재생해 칸 끝까지 조각을 이어 간다 (도메인/게임-플레이 "실제 플레이" 영상)
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { 펀QA리포트 } from '../authoring/funQa.js';

import { 실제플레이탭 } from './FunQaSimActual.js';
import { 영상자리 } from './FunQaVideo.js';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

type 칸타입 = NonNullable<펀QA리포트['sim']>['cells'][number];
const 칸 = (stage: string, 덮음: Partial<칸타입>): 칸타입 => ({ stage, waves: 3, reached: 3, hp: [50, 40, 30], teams: [], plants: [], actions: [], loadouts: [], shared: null, ...덮음 });
const 깸 = { result: 'clear' as const, reached: 3, hp: [50, 40, 30], sec: 400, why: null };
const 리포트: 펀QA리포트 = {
  summary: '영상 검사',
  stages: [
    { key: '눈@1P', name: '눈사람 1P', plays: 50, cleared: 30 },
    { key: '눈@4P', name: '눈사람 4P', plays: 50, cleared: 30 },
  ],
  items: [],
  sim: { maps: [{ key: '눈', baseHp: 50, base: null, paths: [] }], cells: [칸('눈@1P', { actual: 깸 }), 칸('눈@4P', { actual: { ...깸, video: { session: 'hold-1', from: 250, to: 760 } } })] },
};

describe('fun QA 실제 플레이 칸 영상', () => {
  it('녹화 시작부터의 초를 3분 조각 번호와 그 안의 초로 나눈다', () => {
    expect([0, 179, 180, 250].map(영상자리)).toEqual([
      { 조각: 1, 안초: 0 },
      { 조각: 1, 안초: 179 },
      { 조각: 2, 안초: 0 },
      { 조각: 2, 안초: 70 },
    ]);
  });

  it('녹화 위치가 있는 칸만 [영상 보기]가 보이고, 칸 시작 초에서 재생해 녹화 구간 끝(to)까지 조각을 이어 간 뒤 한 번 멈춘다. 끝은 플레이 초(sec)로 계산하지 않는다 — 부르기 사이 일시정지도 녹화에 남는다(#16839)', () => {
    const 멈춤 = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => undefined);
    render(<실제플레이탭 service="CAT" 번호={7} 리포트={리포트} sim={리포트.sim!} plans={['눈@1P', '눈@4P']} />);
    expect(screen.queryByRole('button', { name: '영상 보기' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '4P' }));
    fireEvent.click(screen.getByRole('button', { name: '영상 보기' }));
    const 창 = within(screen.getByRole('dialog'));
    const 영상 = () => 창.getByLabelText('눈사람 4P · 실제 플레이 영상') as HTMLVideoElement;
    expect(영상().getAttribute('src')).toBe(`/api/authoring/requests/7/funqa-video?service=CAT&cell=${encodeURIComponent('눈@4P')}&part=2`);
    fireEvent.loadedMetadata(영상());
    expect(영상().currentTime).toBe(70);
    expect(창.getByText('8분 30초 (이 칸 구간만)')).toBeTruthy();
    fireEvent.ended(영상());
    fireEvent.ended(영상());
    fireEvent.ended(영상());
    expect(영상().getAttribute('src')).toMatch(/part=5$/);
    fireEvent.loadedMetadata(영상());
    expect(영상().currentTime).toBe(0);
    fireEvent.ended(영상());
    expect(영상().getAttribute('src')).toMatch(/part=5$/);
    영상().currentTime = 39;
    fireEvent.timeUpdate(영상());
    expect(멈춤).not.toHaveBeenCalled();
    영상().currentTime = 41;
    fireEvent.timeUpdate(영상());
    fireEvent.timeUpdate(영상());
    expect(멈춤).toHaveBeenCalledTimes(1);
  });

  it('VISION 에 녹화가 없거나 PC 가 꺼져 영상을 못 읽으면 그 이유를 보인다', () => {
    render(<실제플레이탭 service="CAT" 번호={7} 리포트={리포트} sim={리포트.sim!} plans={['눈@1P', '눈@4P']} />);
    fireEvent.click(screen.getByRole('button', { name: '4P' }));
    fireEvent.click(screen.getByRole('button', { name: '영상 보기' }));
    const 창 = within(screen.getByRole('dialog'));
    fireEvent.error(창.getByLabelText('눈사람 4P · 실제 플레이 영상'));
    expect(창.getByRole('alert').textContent).toBe('영상을 열지 못했습니다. 30일이 지났거나 Windows PC 가 꺼져 있을 수 있습니다');
  });
});
