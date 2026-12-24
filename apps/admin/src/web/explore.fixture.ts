// [탐색적 테스트] 화면 검사가 같이 쓰는 가짜 서버와 예시 데이터. 요청을 적어 두고 정해 준 답을 낸다 (검사 전용)

import { vi } from 'vitest';

import type { 탐색목록, 탐색목표, 탐색상세, 탐색줄 } from './exploreApi.js';

export const 목표 = (id: number, 덮어: Partial<탐색목표> = {}): 탐색목표 => ({
  id, source: 'AI', angle: 'TIMING', title: `후보 ${String(id)}`, how: '방법', watch: '고기 수', why: `이유 ${String(id)}`, question: null, state: 'READY', failed: false, text: null, ...덮어,
});
export const 직접 = (id: number, 덮어: Partial<탐색목표> = {}): 탐색목표 =>
  목표(id, { source: 'PERSON', angle: 'MINE', title: `직접 ${String(id)}`, text: `적은 글 ${String(id)}`, state: 'REVIEWED', why: 'CAT-FN-PLANT-003', ...덮어 });
export const 줄 = (id: number, 덮어: Partial<탐색줄> = {}): 탐색줄 => ({
  id, status: 'DONE', stopReason: null, startedAt: '2026-12-23T06:20:00.000Z', buildNo: '2.1.3', by: '테스터', goals: 5, findings: 4, unjudged: 3, ...덮어,
});
export const 목록 = (덮어: Partial<탐색목록> = {}): 탐색목록 => ({ learned: true, suggest: { status: 'DONE', error: null, finishedAt: '2026-12-24T00:00:00.000Z', stale: false }, goals: [], runs: [], ...덮어 });

type 실행목표 = 탐색상세['goals'][number];
type 의심 = 탐색상세['findings'][number];
export const 실행목표 = (seq: number, 덮어: Partial<실행목표> = {}): 실행목표 => ({
  seq, angle: 'RULE', title: `목표 ${String(seq)}`, how: '방법', watch: '볼 것', status: 'WAITING', endReason: null, device: null, startedAt: null, finishedAt: null, tried: [], notTried: [], questions: [], map: null, ...덮어,
});
export const 의심 = (id: number, goalSeq: number, 덮어: Partial<의심> = {}): 의심 => ({
  id, goalSeq, title: `의심 ${String(id)}`, steps: ['던진다'], look: '고기 수', expected: '준다', actual: '줄지 않는다', basis: 'PRD', basisText: 'REQ-001', tries: 3, hits: 2, values: [], errors: null, pos: null, image: false, video: null,
  repro: { state: 'WAITING', seen: [], why: null, image: false, video: null }, verdict: null, judgedBy: null, judgedAt: null, issue: null, ...덮어,
});
export const 상세 = (id: number, 덮어: Partial<탐색상세> = {}): 탐색상세 => ({
  id, status: 'RUNNING', stopReason: null, error: null, createdAt: '2026-12-24T01:10:00.000Z', startedAt: '2026-12-24T01:12:00.000Z', finishedAt: null, buildNo: '2.1.3', by: '테스터', tokens: null, btsLinked: true, stalled: false, screen: false, log: [],
  goals: [실행목표(1)], findings: [], ...덮어,
});

export interface 요청 {
  method: string;
  path: string;
  body: unknown;
}

/** 가짜 서버. 지금 답은 `목록` · `상세` 이고 `거절` 에 넣은 요청만 그 오류로 답한다. `기다림` 을 걸면 변경 요청의 답을 붙잡아 둔다 */
export function 가짜서버() {
  const 서버 = {
    목록: 목록(),
    상세: null as 탐색상세 | null,
    거절: {} as Record<string, { status: number; body: object }>,
    기다림: null as Promise<void> | null,
    /** 변경 요청이 성공한 뒤 데이터를 변경한다 */
    뒤: (_요청: 요청): void => undefined,
    요청들: [] as 요청[],
    읽은번: 0,
    변경들: (): 요청[] => 서버.요청들.filter((r) => r.method !== 'GET'),
  };
  vi.stubGlobal('fetch', async (주소: string, init?: RequestInit): Promise<Response> => {
    const 요청 = { method: init?.method ?? 'GET', path: 주소, body: typeof init?.body === 'string' ? (JSON.parse(init.body) as unknown) : undefined };
    서버.요청들.push(요청);
    const 답 = (값: unknown, status = 200) => new Response(status === 204 ? null : JSON.stringify(값), { status });
    const 거절 = 서버.거절[`${요청.method} ${주소.split('?')[0] ?? ''}`];
    if (요청.method === 'GET') {
      if (주소.endsWith('/pc-screen')) return new Response(null, { status: 404 });
      서버.읽은번 += 1;
      if (거절 !== undefined) return 답(거절.body, 거절.status);
      return 답(주소.startsWith('/api/explore/runs/') ? 서버.상세 : 서버.목록);
    }
    if (서버.기다림 !== null) await 서버.기다림;
    if (거절 !== undefined) return 답(거절.body, 거절.status);
    서버.뒤(요청);
    if (주소.endsWith('/suggest')) return 답({}, 202);
    if (주소.endsWith('/stop')) return 답({ status: 'RUNNING' });
    return 요청.method === 'POST' ? 답({ id: 900 }, 201) : 답(null, 204);
  });
  return 서버;
}
