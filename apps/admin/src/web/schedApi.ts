// 정기 실행 화면이 서버를 부르는 호출 · 응답 모양 (도메인/정기실행 §7)

import { call, json } from './api.js';
import type { 후보 } from './schedForm.js';

export type 줄종류 = 'FN' | 'UI' | 'E2E' | 'COMPAT';
export type 회차판정 = 'PASS' | 'FAIL' | 'NONE';
export type 리포트기간 = 'WEEK' | 'MONTH';

/** 세트줄 (§7 GET /api/sched/sets) */
export interface 세트 {
  id: number;
  name: string;
  at: string;
  tz: string;
  /** 0(일) ~ 6(토). 한 번만이면 null 이고 onceOn 이 찬다 */
  days: number[] | null;
  onceOn: string | null;
  isOn: boolean;
  isBase: boolean;
  /** 리포트 일정이면 담을 기간 — 그때 items · envs 는 비었다 (§3.16 「리포트 일정」) */
  report: 리포트기간 | null;
  items: { kind: 줄종류; service: string; tcIds: string[] | null; scenarioId?: number; compatSetId?: number; label: string }[];
  envs: { service: string; env: string }[];
  skipped: { seq: number; reason: string }[];
  missing: { cases: number; tests: number };
  avgMinutes: number | null;
  last: { occurrenceId: number; state: 'RUNNING' | 'DONE'; plannedAt: string; startedAt: string | null; verdict: 회차판정; suspects: number; runIds: number[]; reportId: number | null } | null;
  baseable: boolean;
  /** 예약할 디바이스 번호 · 예약 길이(분). 예약하지 않는 세트 · 이 기능 전 세트는 null (§3.16 "디바이스 예약") */
  devices: string[] | null;
  reserveMinutes: number | null;
  /** 디바이스를 쓰는 줄이 없으면 null. NONE 은 이 기능 전 세트, FAILED 는 앞으로 14일 안에 예약하지 못한 날이 있다 */
  reserve: { state: 'OK' | 'NONE' | 'FAILED'; failed: { on: string; reason: string }[] } | null;
}

/** 마법사가 저장 전에 보는 다른 예약 (§7 GET /api/sched/device-busy) */
export interface 다른예약 {
  serial: string;
  from: string;
  to: string;
  owner: string;
}

export interface 회차실행 {
  runId: number;
  kind: 'UI' | 'FN' | 'SCENARIO' | 'COMPAT';
  service: string;
  title: string;
  status: string;
  passed: number;
  failed: number;
  other: number;
  suspects?: number;
}

/** 달력 한 줄 (§7 GET /api/sched/calendar) */
export interface 회차 {
  id: number;
  setId: number;
  plannedOn: string;
  plannedAt: string;
  startedAt: string | null;
  finishedAt: string | null;
  state: 'QUEUED' | 'RUNNING' | 'DONE' | 'SKIPPED';
  verdict: 회차판정;
  suspects: number;
  /** 리포트 일정 회차가 만든 프로젝트 리포트 */
  reportId: number | null;
  runs: 회차실행[];
  notes: { kind: string | null; service: string | null; reason: string }[];
}

export const schedApi = {
  sets: (projectId: number) => call<{ items: 세트[] }>(`/sched/sets?projectId=${String(projectId)}`),
  calendar: (projectId: number, from: string, to: string) =>
    call<{ occurrences: 회차[] }>(`/sched/calendar?projectId=${String(projectId)}&from=${from}&to=${to}`),
  setOn: (id: number, isOn: boolean) =>
    call<unknown>(`/sched/sets/${String(id)}`, { ...json({ isOn }), method: 'PATCH' }),
  /** 안정화 기준 정하기 · 풀기 (§3.16 「기준 정하기 · 풀기」) */
  setBase: (id: number, isBase: boolean) =>
    call<unknown>(`/sched/sets/${String(id)}`, { ...json({ isBase }), method: 'PATCH' }),
  candidates: (projectId: number) => call<후보>(`/sched/candidates?projectId=${String(projectId)}`),
  create: (body: 세트본문 & { projectId: number; tz: string }) => call<{ id: number }>('/sched/sets', json(body)),
  update: (id: number, body: 세트본문) => call<unknown>(`/sched/sets/${String(id)}`, { ...json(body), method: 'PUT' }),
  deviceBusy: (q: { projectId: number; serials: string[]; at: string; tz: string; minutes: number; days: number[] | null; onceOn: string | null; setId: number | null }) => {
    const p = new URLSearchParams({ projectId: String(q.projectId), serials: q.serials.join(','), at: q.at, tz: q.tz, minutes: String(q.minutes) });
    if (q.days === null) p.set('onceOn', q.onceOn ?? '');
    else p.set('days', q.days.join(','));
    if (q.setId !== null) p.set('setId', String(q.setId));
    return call<{ conflicts: 다른예약[] }>(`/sched/device-busy?${p.toString()}`);
  },
};

/** POST · PUT 본문 (§7) — items 한 줄은 종류마다 칸이 다르다 */
export interface 세트본문 {
  name: string;
  at: string;
  days?: number[];
  onceOn?: string;
  items: { kind: 줄종류; service?: string; tcIds?: string[] | null; scenarioId?: number; compatSetId?: number }[];
  envs: { service: string; env: string }[];
  report?: 리포트기간;
  devices?: string[];
  reserveMinutes?: number;
}
