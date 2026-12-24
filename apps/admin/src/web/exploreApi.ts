// 탐색적 테스트 화면이 서버를 부르는 호출 모음. 응답 형태의 정본은 서버 explore/store.ts · explore/runs.ts 다 (도메인/탐색적테스트 §7)

import type { 탐색상세 as 서버상세 } from '../explore/runs.js';
import type { 탐색목록 } from '../explore/store.js';
import { call, json, type AuthoringLogLine } from './api.js';

export type { 탐색목록 };
export type 탐색목표 = 탐색목록['goals'][number];
export type 탐색줄 = 탐색목록['runs'][number];
/** 기록 줄의 종류는 작성 상세 "로그"와 같은 값이다 */
export type 탐색상세 = Omit<서버상세, 'log'> & { log: AuthoringLogLine[] };

const 질의 = (service: string): string => `?service=${encodeURIComponent(service)}`;

export const exploreApi = {
  list: (service: string) => call<탐색목록>(`/explore${질의(service)}`),
  run: (id: number) => call<탐색상세>(`/explore/runs/${String(id)}`),
  suggest: (service: string) => call<unknown>(`/explore/suggest${질의(service)}`, json({})),
  addGoal: (service: string, text: string) => call<{ id: number }>(`/explore/goals${질의(service)}`, json({ text })),
  /** 글을 다시 보내면 AI 가 다시 검토한다. 실패한 검토도 같은 글로 다시 부른다 */
  reviewGoal: (id: number, text: string) => call<void>(`/explore/goals/${String(id)}`, { ...json({ text }), method: 'PATCH' }),
  confirmGoal: (id: number) => call<void>(`/explore/goals/${String(id)}`, { ...json({ confirm: true }), method: 'PATCH' }),
  removeGoal: (id: number) => call<void>(`/explore/goals/${String(id)}`, { method: 'DELETE' }),
  /** 받은 순서대로 실행한다 */
  start: (service: string, goals: number[]) => call<{ id: number }>(`/explore/runs${질의(service)}`, json({ goals })),
  stop: (id: number) => call<{ status: 'STOPPED' | 'RUNNING' }>(`/explore/runs/${String(id)}/stop`, json({})),
  /** 같은 판정을 다시 누르면 null 로 보내 미판정으로 돌린다 */
  verdict: (id: number, verdict: 탐색상세['findings'][number]['verdict']) => call<unknown>(`/explore/findings/${String(id)}/verdict`, { ...json({ verdict }), method: 'PUT' }),
  issue: (id: number) => call<unknown>(`/explore/findings/${String(id)}/issue`, json({})),
};

/** 탐색 때 것과 재현 확인 때 것 */
export type 어느것 = 'explore' | 'repro';
export const 의심그림주소 = (id: number, which: 어느것): string => `/api/explore/findings/${String(id)}/image?which=${which}`;
export const 의심영상주소 = (id: number, which: 어느것, part: number): string => `/api/explore/findings/${String(id)}/video?which=${which}&part=${String(part)}`;

/** 실시간 PC 화면 (PcScreen.tsx) */
export const 탐색화면주소 = (id: number): string => `/api/explore/runs/${String(id)}/pc-screen`;
