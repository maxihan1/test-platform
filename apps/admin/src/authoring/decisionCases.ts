// 확인 필요 카드의 케이스 줄 — 요구사항마다 커버하는 케이스를 정식 실행 마지막 결과와 반영 전 작성 결과로 한 번씩 센다 (도메인/작성-결정 "이유 줄 · 케이스 줄" · 작성-통로-결정 §7 CHECK cases)

import type { PrdItem } from '@platform/kit';

import { lastByCase } from '../execution/history.js';
import { 서비스접두사, 케이스지도 } from '../prd/store.js';
import { 읽은결과, 케이스판정, type 결과읽기, type 덮는케이스 } from '../prd/trace.js';
import { 행케이스 } from './cases.js';
import { 사슬식 } from './chainSql.js';
import type { 손남은뿌리 } from './decisionReads.js';
import type { 케이스셈 } from './decisionItems.js';
import { 보류들, type 보류입력 } from './held.js';
import { 행다름 } from './specDiffers.js';
import { db } from './store.js';

type 판정 = 'pass' | 'fail' | 'specDiffers' | 'held' | 'notTested';

export interface 작성케이스 {
  tcId: string;
  reqs: string[];
  판정: 판정;
}

const 객체인가 = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * 반영 전 작성의 케이스마다 판정 — 승인 카드 막대(summaryResult.ts 판정숫자)와 같은 차례로 한 곳에만 든다.
 * 입력이 필요한 케이스 → 기획서와 다름 → 작성 중 마지막 판정. Fail 은 마지막 판정이 broken · mismatch 인 것뿐이다.
 * Blocked · 건너뜀 · 실행 기록 없음은 실행하지 않은 것이라 notTested 다. Blocked 는 판정값이 아니고(공통/2 §4) 정식 실행 쪽 NA 도 notTested 라서다.
 * [다음에 작성] · 제거로 뺀 입력이 필요한 케이스는 안 센다
 */
export function 작성케이스들(result: unknown, 입력: 보류입력 | null): 작성케이스[] {
  const 보류 = new Set(보류들(result).map((h) => h.tcId));
  const 다름 = new Set(행다름(result).map((d) => d.tcId));
  const trials = 객체인가(result) ? result.trials : undefined;
  const 기록 = 객체인가(trials) && 객체인가(trials.cases) ? trials.cases : undefined;
  return (행케이스(result) ?? []).flatMap((c): 작성케이스[] => {
    if (보류.has(c.tcId) && 입력?.[c.tcId]?.removed === true) return [];
    const 끝 = 기록?.[c.tcId];
    const 마지막 = 객체인가(끝) ? 끝.last : undefined;
    const 판정: 판정 =
      보류.has(c.tcId) ? 'held'
      : 다름.has(c.tcId) ? 'specDiffers'
      : 마지막 === 'pass' ? 'pass'
      : 마지막 === 'broken' || 마지막 === 'mismatch' ? 'fail'
      : 'notTested';
    return [{ tcId: c.tcId, reqs: c.reqs, 판정 }];
  });
}

/**
 * 요구사항마다 케이스 셈. 반영된 케이스는 정식 실행 마지막 결과(케이스 목록 · 추적표와 같은 케이스판정)이고 못 읽음 · 결과 없음은 notTested 다.
 * 반영 전 작성에 든 케이스는 그 작성 결과(커버하는 요구사항까지)를 쓴다. 지금 수정하는 중인 케이스라서다.
 * 같은 케이스가 반영 전 작성 둘에 있으면 뿌리 번호가 큰(늦게 시작한) 작성 것 하나만 쓴다
 */
export function 요구케이스셈(reqIds: string[], 지도: Record<string, 덮는케이스[]>, 결과: 결과읽기, 작성들: { rootId: number; cases: 작성케이스[] }[]): Map<string, 케이스셈> {
  const 작성중 = new Map<string, { 판정: 판정; root: number; reqs: string[] }>();
  for (const w of [...작성들].sort((a, b) => a.rootId - b.rootId)) for (const c of w.cases) 작성중.set(c.tcId, { 판정: c.판정, root: w.rootId, reqs: c.reqs });
  const 작성지도 = new Map<string, Map<string, { 판정: 판정; root: number }>>();
  for (const [tcId, x] of 작성중) for (const r of x.reqs) 작성지도.set(r, (작성지도.get(r) ?? new Map()).set(tcId, { 판정: x.판정, root: x.root }));
  return new Map(
    reqIds.map((reqId): [string, 케이스셈] => {
      const 케이스 = new Map<string, { 판정: 판정; root: number | null }>();
      for (const c of 지도[reqId] ?? []) {
        if (작성중.has(c.tcId) || 케이스.has(c.tcId)) continue;
        const 판 = 케이스판정(c.platforms.map((p) => 결과(c.tcId, p)));
        케이스.set(c.tcId, { 판정: 판 === 'PASS' ? 'pass' : 판 === 'FAIL' ? 'fail' : 'notTested', root: null });
      }
      for (const [tcId, x] of 작성지도.get(reqId) ?? []) 케이스.set(tcId, x);
      const 셈: 케이스셈 = { total: 케이스.size, pass: 0, fail: 0, specDiffers: 0, held: 0, notTested: 0, roots: [] };
      for (const x of 케이스.values()) 셈[x.판정] += 1;
      셈.roots = [...new Set([...케이스.values()].flatMap((x) => (x.root === null ? [] : [x.root])))].sort((a, b) => a - b);
      return [reqId, 셈];
    }),
  );
}

/** 반영 전 작성 — 뿌리의 최신 실행이 끝난 작성이거나 실패한 반영이면, 머지를 뺀 최신 작성 실행이 그 결과다(listTodo.ts 남은손들과 같은 행) */
async function 반영전작성들(뿌리들: number[]): Promise<{ rootId: number; cases: 작성케이스[] }[]> {
  if (뿌리들.length === 0) return [];
  const r = await (await db()).query<{ root_id: string; result: unknown; held_input: 보류입력 | null }>(
    `WITH RECURSIVE ${사슬식('id = ANY($1::bigint[])')}
     SELECT DISTINCT ON (사슬.root_id) 사슬.root_id, a.result, a.held_input
       FROM 사슬 JOIN authoring_request a ON a.id = 사슬.id
      WHERE a.kind <> 'MERGE'
      ORDER BY 사슬.root_id, a.id DESC`,
    [뿌리들],
  );
  return r.rows.map((x) => ({ rootId: Number(x.root_id), cases: 작성케이스들(x.result, x.held_input) }));
}

/** 확인 필요 요구사항마다 케이스 셈. 부르는 쪽이 (실행, read) 를 본다 — 없으면 부르지 않고 케이스 줄은 null 이다 */
export async function 확인케이스셈(서비스: number, 판: PrdItem[], 뿌리들: 손남은뿌리[]): Promise<Map<string, 케이스셈>> {
  const reqIds = 판.filter((x) => x.status === 'NEEDS_CHECK').map((x) => x.reqId);
  if (reqIds.length === 0) return new Map();
  const 대기 = 뿌리들.filter((x) => x.할일 === 'WAITING' || x.할일 === 'FAILED').map((x) => x.rootId);
  const [지도, 접두사, 작성들] = await Promise.all([케이스지도(서비스, reqIds), 서비스접두사(서비스), 반영전작성들(대기)]);
  const 결과표 = new Map((await lastByCase([접두사])).map((l) => [`${l.tcId}:${l.platform}`, 읽은결과(l)]));
  return 요구케이스셈(reqIds, 지도, (tcId, platform) => 결과표.get(`${tcId}:${platform}`), 작성들);
}
