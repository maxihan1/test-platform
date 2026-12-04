// @vitest-environment jsdom
// 정기 실행 화면의 디바이스 예약 표시 검사 — 세트 카드 꼬리표 · 달력 칩 · 칸 창 문장 · 알림 서랍 줄 · 주소 (도메인/정기실행 §8.20 · 공통/5-화면공통 §8 "알림")

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';

import type { NoticeReserveFail, ServiceRow, User } from './api.js';
import { 서랍예약실패목록, 예약실패줄만들기 } from './noticeReserve.js';
import { route } from './route.js';
import { 서비스바꾼주소, 주소의서비스 } from './routeService.js';
import { Sched } from './Sched.js';
import { schedApi, type 세트, type 회차 } from './schedApi.js';

const 앱: ServiceRow = {
  id: 7,
  prefix: 'MTA',
  name: 'Mastodon 앱',
  color: '#667788',
  projectId: 18,
  projectName: 'Mastodon',
  envs: [],
  hasSlackWebhook: false,
  kind: 'APP',
  permissions: { cases: 'write', runs: 'write', authoring: 'write' },
} as ServiceRow;

const 세트하나 = (덮: Partial<세트>): 세트 => ({
  id: 1,
  name: '출시 전 점검',
  at: '10:00',
  tz: 'Asia/Seoul',
  days: [0, 1, 2, 3, 4, 5, 6],
  onceOn: null,
  isOn: true,
  isBase: false,
  report: null,
  items: [{ kind: 'FN', service: 'MTA', tcIds: null, label: '기능 전체' }],
  envs: [{ service: 'MTA', env: 'qa' }],
  skipped: [],
  missing: { cases: 0, tests: 0 },
  avgMinutes: null,
  last: null,
  baseable: true,
  devices: ['S21'],
  reserveMinutes: 60,
  reserve: { state: 'OK', failed: [] },
  ...덮,
});

const 실패줄: NoticeReserveFail = {
  kind: 'sched_reserve',
  projectId: 18,
  projectName: 'Mastodon',
  setId: 2,
  setName: '야간 회귀',
  plannedOn: '2026-12-08',
  at: '10:00',
  serials: ['A32'],
  reason: 'park 의 예약과 겹칩니다',
};

beforeEach(() => {
  // 2026-12-04(금) 09:00 서울
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-04T00:00:00Z'));
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('정기 실행 디바이스 예약 표시', () => {
  it('세트 카드에 예약 없음 · 예약 실패 꼬리표를 달고, 예약하지 못한 날의 칩과 칸 창에 거절 문장과 다시 시도 시각을 적는다', async () => {
    const 지난회차: 회차 = {
      id: 9,
      setId: 3,
      plannedOn: '2026-12-03',
      plannedAt: '2026-12-03T01:00:00Z',
      startedAt: '2026-12-03T01:00:00Z',
      finishedAt: '2026-12-03T01:40:00Z',
      state: 'DONE',
      verdict: 'PASS',
      suspects: 0,
      reportId: null,
      runs: [
        { runId: 51, kind: 'FN', service: 'MTA', title: '정기 · 기능', status: 'FINISHED', passed: 3, failed: 0, other: 0 },
        { runId: 52, kind: 'UI', service: 'MTA', title: '정기 · UI', status: 'FINISHED', passed: 2, failed: 0, other: 0 },
      ],
      notes: [
        { kind: null, service: null, reason: 'DEVICE_NOT_RESERVED' },
        { kind: 'FN', service: 'MTA', reason: 'MULTI_DEVICE_ONE' },
      ],
    };
    vi.spyOn(schedApi, 'sets').mockResolvedValue({
      items: [
        세트하나({ id: 1, name: '옛 세트', devices: null, reserveMinutes: null, reserve: { state: 'NONE', failed: [] } }),
        세트하나({ id: 2, name: '야간 회귀', at: '10:00', reserve: { state: 'FAILED', failed: [{ on: '2026-12-08', reason: 'park 의 예약과 겹칩니다' }] } }),
        세트하나({ id: 3, name: '웹 점검', at: '11:00', reserve: null }),
      ],
    });
    vi.spyOn(schedApi, 'calendar').mockResolvedValue({ occurrences: [지난회차] });
    render(<Sched service={앱} 앱들={[앱]} 쓰나 처음날="2026-12-08" />);

    const 카드 = (이름: string) => screen.getByRole('button', { name: new RegExp(이름, 'u'), pressed: false }).closest('li')!;
    await screen.findByRole('button', { name: /옛 세트/u, pressed: false });
    expect(카드('옛 세트').textContent).toContain('디바이스 예약 없음');
    expect(카드('야간 회귀').textContent).toContain('디바이스 예약 실패');
    expect(카드('웹 점검').textContent).not.toContain('디바이스 예약');

    // 12/8 칩에만 예약 실패가 붙는다
    const 칩들 = screen.getAllByRole('button', { name: /야간 회귀\s*10:00 예정/u });
    const 실패칩 = 칩들.filter((b) => (b.textContent ?? '').includes('디바이스 예약 실패'));
    expect(실패칩).toHaveLength(1);
    fireEvent.click(실패칩[0]!);
    expect(screen.getByText('디바이스 예약 실패 · park 의 예약과 겹칩니다 · 10:00 전까지 다시 시도합니다')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '닫기' }));

    fireEvent.click(screen.getByRole('button', { name: /웹 점검\s*Pass/u }));
    expect(screen.getByText('디바이스를 예약하지 못해 예약 없이 선택한 디바이스로 실행했습니다')).toBeTruthy();
    expect(screen.getByText('디바이스가 1대라 멀티 디바이스 케이스는 빼고 실행했습니다')).toBeTruthy();
  });

  it('알림 서랍 줄은 세트 · 날짜(요일) · 시각과 프로젝트이고, 누르면 그 프로젝트 · 날짜로 연다', () => {
    const 줄 = 예약실패줄만들기(실패줄, 'ko');
    expect(줄).toEqual({ 열쇠: 'sched_reserve:2:2026-12-08', 머리: '디바이스 예약 실패 · 야간 회귀 · 12월 8일(화) 10:00', 서비스: 'Mastodon', 열기: '#/sched?project=18&on=2026-12-08' });
    expect(route(줄.열기)).toEqual({ name: 'sched', project: 18, on: '2026-12-08' });
    expect(route('#/sched?project=x&on=12-08')).toEqual({ name: 'sched' });
    expect(서랍예약실패목록([실패줄], new Set(), 'run')).toEqual([]);
    expect(서랍예약실패목록([실패줄], new Set([줄.열쇠]), 'unread')).toEqual([]);
    expect(서랍예약실패목록([실패줄], new Set([줄.열쇠]), 'all')).toEqual([실패줄]);

    // 띠는 그 프로젝트에서 실행을 볼 수 있는 첫 애플리케이션으로 옮기고, 띠를 다시 바꾸면 프로젝트 · 날짜를 뗀다
    const 줄앱 = (prefix: string, projectId: number, runs: 'none' | 'read') => ({ ...앱, prefix, projectId, permissions: { cases: 'read', runs, authoring: 'none' } }) as ServiceRow;
    const 나 = { username: 'kim', displayName: '김', role: 'member', dashboard: 'read', mustChangePassword: false, services: [줄앱('WEB', 1, 'read'), 줄앱('MDW', 18, 'none'), 줄앱('MTA', 18, 'read')] } as User;
    expect(주소의서비스(줄.열기, 나)).toBe('MTA');
    expect(주소의서비스('#/sched?project=99&on=2026-12-08', 나)).toBe(null);
    expect(서비스바꾼주소(줄.열기, 'MTA', 'WEB')).toBe('#/sched');
  });
});
