// 작성 중단·폐기 통로와 진척 모양 검사 · 상세의 중단 칸 (SPEC 도메인/작성 §7 「중단 · 폐기 · 진척」)
// routes.ts 가 등록한다 — app.ts 는 routes.ts 하나만 안다

import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { PoolClient } from 'pg';

import { QA리포트를맡긴다 } from '../reporting/qaReport.js';

import { 탐색과기다리나 } from './agentStore.js';
import { 고치기실행식, 고치기실행인가 } from './edit.js';
import { 도는실행있나, 뿌리, 사슬식, 위로식, 최신실행, 최신식 } from './history.js';
import { 깨진글 } from './log.js';
import { 번호 } from './params.js';
import { 진행다름모양검사 } from './specDiffers.js';
import { db, 보관일, 빚기, 이어받기되나, 칸들, 폴더남기나, 한건, type 요청, type 행 } from './store.js';

// 신호가 이보다 오래 없으면 에이전트가 죽은 것으로 본다. 에이전트는 30초마다 신호를 보낸다
export const 묵음 = `COALESCE(stage_at, started_at) < now() - interval '3 minutes'`;

const 정수칸 = ['elapsedSec', 'limitSec', 'caseFiles', 'tokens', 'screens'] as const;
const 필수칸 = new Set(['childRunning', 'elapsedSec', 'limitSec', 'caseFiles', 'tokens']);

const 정수 = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) >= 0;
const 글 = (v: unknown, 상한: number): boolean => typeof v === 'string' && v.length >= 1 && v.length <= 상한 && !깨진글.test(v);
const 시각 = (v: unknown): boolean => typeof v === 'string' && !Number.isNaN(Date.parse(v));
/** 정확히 이 키들만 가진 객체인가 — 모르는 키를 받으면 JSONB 에 아무 것이나 쌓인다 */
const 꼭맞는칸 = (v: unknown, 키들: string[]): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v) && Object.keys(v).length === 키들.length && 키들.every((k) => k in v);

// 작성 모니터링 선택 칸 (도메인/작성 §7 「작성 모니터링」) — 옛 에이전트는 안 보내므로 전부 선택이다
const 새칸검사: Record<string, (v: unknown) => boolean> = {
  sessions: (v) => Array.isArray(v) && v.length <= 50 && v.every(정수),
  steps: (v) =>
    Array.isArray(v) && v.length <= 100 && v.every((s) => 꼭맞는칸(s, ['name', 'sec']) && 글(s.name, 60) && 정수(s.sec)),
  contextPct: (v) => 정수(v) && v <= 100,
  lastSaid: (v) => 글(v, 160),
  lastSaidAt: 시각,
  requirements: (v) => 꼭맞는칸(v, ['target', 'done', 'total', 'covered', 'excluded']) && Object.values(v).every(정수),
  run: (v) => 꼭맞는칸(v, ['round', 'pass', 'fail', 'total']) && Object.values(v).every(정수),
  waiting: (v) => 꼭맞는칸(v, ['what', 'since']) && 글(v.what, 80) && 시각(v.since),
  // 작성 중 기획서와 다름 목록. 결정 목록이 이 목록으로 카드를 세운다 (작성-결정 "기획서와 다름 카드")
  specDiffers: (v) => 진행다름모양검사(v) !== null,
};
const 아는칸 = new Set([...필수칸, 'screens', 'lastAction', 'lastActionAt', ...Object.keys(새칸검사)]);

/**
 * 에이전트가 올린 진척이 정해진 모양인가. 아니면 null.
 * 서버가 가두지 않으면 JSONB 칸에 아무 것이나 쌓이고 화면이 그것을 그대로 그린다
 */
export function 진척검사(값: unknown): Record<string, unknown> | null {
  if (typeof 값 !== 'object' || 값 === null || Array.isArray(값)) return null;
  const 진척 = 값 as Record<string, unknown>;
  const 칸들 = Object.keys(진척);
  if (칸들.some((칸) => !아는칸.has(칸)) || [...필수칸].some((칸) => !(칸 in 진척))) return null;
  if (typeof 진척.childRunning !== 'boolean') return null;
  for (const 칸 of 정수칸) {
    const v = 진척[칸];
    if (v !== undefined && !(Number.isSafeInteger(v) && (v as number) >= 0)) return null;
  }
  const 동작 = 진척.lastAction;
  if (동작 !== undefined && (typeof 동작 !== 'string' || 동작.length < 1 || 동작.length > 160)) return null;
  const 때 = 진척.lastActionAt;
  if (때 !== undefined && (typeof 때 !== 'string' || Number.isNaN(Date.parse(때)))) return null;
  for (const [칸, 검사] of Object.entries(새칸검사)) {
    if (칸 in 진척 && !검사(진척[칸])) return null;
  }
  return 진척;
}

/** 요청한 사람이거나 admin 인가. 자료 올리기·줄 세우기와 같은 규칙에 admin 을 더했다 (§7) */
function 손댈수있나(req: FastifyRequest, 행: 요청): boolean {
  return 행.requestedBy === req.user?.username || req.user?.role === 'admin';
}

/** `뿌리로` 면 요청한 사람을 맨 처음 요청으로 본다 — 폐기는 요청 통째라 다시 돌린 사람이 남의 요청을 버리면 안 된다 (2026-09-29 검사) */
async function 내행(req: FastifyRequest, reply: FastifyReply, 뿌리로 = false): Promise<요청 | null> {
  const id = 번호((req.params as { id?: string }).id);
  if (id === null) {
    await reply.code(400).send({ error: 'BAD_ID' });
    return null;
  }
  const 행 = await 한건(id);
  if (행 === null) {
    await reply.code(404).send({ error: 'NOT_FOUND' });
    return null;
  }
  // 서비스 경계는 문이 봤다(라우트표 「작성요청」 종류). 여기서는 같은 서비스의 남을 막는다
  const 주인 = 뿌리로 ? await 한건((await 뿌리(행.id)) ?? 행.id) : 행;
  if (주인 === null || !손댈수있나(req, 주인)) {
    await reply.code(403).send({ error: 'NOT_REQUESTER' });
    return null;
  }
  return 행;
}

/**
 * 멈춘다. **한 문장이 판정이다** — 읽고 나서 고치면 그 사이에 에이전트가 끝내거나 집는다.
 * 대기 중·신호 끊김은 곧장 STOPPED, 자식 전(progress NULL)이거나 자식이 도는 중이면 요청만 적는다(처음 누른 사람을 지킨다).
 * 자식 전 요청은 에이전트가 자식을 띄우기 직전에 보고 안 띄운다.
 * 탐색은 실행 중이면 언제든 받는다. 닫은 뒤의 정리까지 한 트랜잭션이어야 해서 탐색 중단 통로(explore/runs.ts)가 `손` 을 준다
 */
export async function 멈추기(id: number, 누가: string, 손?: PoolClient): Promise<'STOPPED' | 'RUNNING' | null> {
  const 곧장 = `(status = 'PENDING' OR ${묵음})`;
  const r = await (손 ?? (await db())).query<{ status: 'STOPPED' | 'RUNNING' }>(
    `UPDATE authoring_request
        SET status = CASE WHEN ${곧장} THEN 'STOPPED' ELSE status END,
            stop_reason = CASE WHEN status = 'PENDING' THEN 'USER' WHEN ${묵음} THEN 'AGENT_LOST' ELSE stop_reason END,
            stopped_by = CASE WHEN ${곧장} THEN $2 ELSE stopped_by END,
            finished_at = CASE WHEN ${곧장} THEN now() ELSE finished_at END,
            stop_requested_at = COALESCE(stop_requested_at, now()),
            stop_requested_by = COALESCE(stop_requested_by, $2)
      WHERE id = $1 AND kind <> 'MERGE' AND discarded_at IS NULL
        -- 고치기 실행은 자식이 없어 도는 동안 멈춤 요청을 볼 자리가 없다 — 대기 중이거나 신호가 끊겼을 때만 (§3.6 「★ 케이스 고치기」).
        -- 끊긴 것까지 막으면 다른 이름으로 다시 켜진 에이전트가 안 닫아 폐기 · 다시 적용 · 새 고치기가 모두 막힌다
        AND (status = 'PENDING' OR ${묵음} OR NOT ${고치기실행식('authoring_request')})
        AND (status = 'PENDING'
             OR (status = 'RUNNING' AND (${묵음} OR kind = 'EXPLORE' OR progress IS NULL OR progress->>'childRunning' = 'true')))
      RETURNING status`,
    [id, 누가],
  );
  return r.rows[0]?.status ?? null;
}

/**
 * 폐기는 요청 통째 — 그 뿌리의 실행을 모두 폐기한다. 판정(끝난 것만)은 누른 그 실행으로 본다 (§7 「실행 기록」).
 * 결정 목록의 「반려」도 이것이다 — 그 진행의 잠금 안에서 돌도록 연결을 받는다(§3.6 「★ 결정 목록」)
 */
export async function 버리기(id: number, 손?: PoolClient): Promise<boolean> {
  const r = await (손 ?? (await db())).query(
    `WITH RECURSIVE ${위로식('$1')}, ${사슬식('id = (SELECT id FROM 위 WHERE source_id IS NULL)')}
     UPDATE authoring_request SET discarded_at = now()
      WHERE id IN (SELECT id FROM 사슬) AND discarded_at IS NULL
        -- 병합 전 DONE 도 — 못 버리면 고치기는 그 tcId 가 계속 EDIT_OPEN 에, 작성은 「반영 대기」로 남는다 (PRD-F9-16).
        -- 병합된 반영(MERGE DONE)이 최신이면 안 된다 — 이미 main 에 들어갔다
        AND EXISTS (SELECT 1 FROM authoring_request 누른것
                     WHERE 누른것.id = $1 AND 누른것.discarded_at IS NULL
                       AND 누른것.kind <> 'EXPLORE'  -- 탐색은 폐기가 없다. 결과와 판정은 [결과]에 남는다
                       AND (누른것.status IN ('FAILED', 'STOPPED', 'DRAFT')
                            OR (누른것.status = 'DONE' AND 누른것.kind <> 'MERGE')))
        -- 누른 것이 최신 실행이고 도는 실행이 없을 때만 — 옛 번호로 누르면 방금 선 실행 · 끝난 머지까지 버린다 (2026-09-29 검사)
        AND $1::bigint = ${최신식('사슬')}
        AND NOT EXISTS (SELECT 1 FROM 사슬 s JOIN authoring_request x ON x.id = s.id WHERE x.status IN ('PENDING', 'RUNNING'))`,
    [id],
  );
  return (r.rowCount ?? 0) > 0;
}

/** 폐기한 사슬의 끝난 fun QA 가운데 빌드를 받은 것 — 그 빌드 리포트에서 빼려고 다시 만든다 (도메인/리포팅 §3.17 「fun QA — 묶음 · 결과 요약 · 구획」) */
async function 폐기한펀QA(id: number): Promise<number[]> {
  const r = await (await db()).query<{ id: string }>(
    `WITH RECURSIVE ${위로식('$1')}, ${사슬식('id = (SELECT id FROM 위 WHERE source_id IS NULL)')}
     SELECT a.id FROM 사슬 s JOIN authoring_request a ON a.id = s.id WHERE a.fun_qa AND a.status = 'DONE' AND a.build_no IS NOT NULL`,
    [id],
  );
  return r.rows.map((x) => Number(x.id));
}

/**
 * 이 사람이 이 행을 폐기할 수 있나 — 상세 canDiscard 와 fun QA [측정 기록] canDiscard 가 같이 쓴다.
 * 폐기는 요청 통째라 맨 처음 요청한 사람 · 최신 실행 · 도는 실행 없음을 버리기(위)와 같게 본다
 */
export async function 버릴수있나(req: FastifyRequest, 행: 요청): Promise<boolean> {
  if (행.kind === 'EXPLORE' || 행.discardedAt !== null || !(['FAILED', 'STOPPED', 'DRAFT'].includes(행.status) || (행.status === 'DONE' && 행.kind !== 'MERGE'))) return false;
  const 뿌리번호 = (await 뿌리(행.id)) ?? 행.id;
  const 주인 = 뿌리번호 === 행.id ? 행 : await 한건(뿌리번호);
  return 주인 !== null && 손댈수있나(req, 주인) && (await 최신실행(뿌리번호)) === 행.id && !(await 도는실행있나(뿌리번호));
}

/**
 * 상세 한 건을 한 번에 읽는다 — 행과 중단 칸을 따로 읽으면 그 사이에 상태가 바뀌어 버튼이 어긋난다.
 * 버튼 두 개는 부른 사람 기준으로 서버가 정한다 — 화면은 이것만 보고 그린다
 */
export async function 상세읽기(req: FastifyRequest, id: number) {
  const r = await (await db()).query<
    행 & {
      progress: Record<string, unknown> | null;
      stopped_by: string | null;
      stopped_by_name: string | null;
      stale: boolean;
      resumable: boolean;
      keep: boolean;
      resumed_by: string | null;
      waiting_explore: string | null;
    }
  >(
    `SELECT ${칸들}, progress, stopped_by,
            (SELECT display_name FROM app_user WHERE username = stopped_by) AS stopped_by_name,
            ${묵음} AS stale,
            ${이어받기되나('authoring_request')} AS resumable,
            ${폴더남기나('authoring_request')} AS keep,
            (SELECT 이은것.id FROM authoring_request 이은것 WHERE 이은것.resume_from = authoring_request.id) AS resumed_by,
            (SELECT 탐색.id FROM authoring_request 탐색
              WHERE authoring_request.status = 'PENDING' AND ${탐색과기다리나('authoring_request')}
                AND 탐색.service_id = authoring_request.service_id AND 탐색.kind = 'EXPLORE' AND 탐색.status = 'RUNNING') AS waiting_explore
       FROM authoring_request WHERE id = $1`,
    [id],
  );
  const row = r.rows[0];
  if (row === undefined) return null;
  const { progress, stopped_by, stopped_by_name: display_name, stale, resumable, keep, resumed_by, waiting_explore } = row;
  const 행 = 빚기(row);
  const 됨 = 손댈수있나(req, 행) && 행.discardedAt === null;
  // 자식 전(NULL)도 멈출 수 있다 — 에이전트가 자식을 띄우기 직전에 요청을 본다 (§7 고침 3)
  const 도는중 = (progress === null || progress.childRunning === true) && 행.stopRequestedAt === null;
  const 고치기 = 고치기실행인가(행);
  return {
    ...행,
    progress,
    stoppedBy: stopped_by,
    stoppedByName: stopped_by === null || stopped_by === 'system' ? null : (display_name ?? stopped_by),
    canStop:
      됨 &&
      행.kind !== 'MERGE' &&
      행.kind !== 'EXPLORE' &&
      (행.status === 'PENDING' || (행.status === 'RUNNING' && (stale === true || (!고치기 && 도는중)))),
    canDiscard: await 버릴수있나(req, 행),
    // 이어서 작성은 재실행과 같은 규칙 — 요청한 사람만이 아니라 작성 권한이면 누구나 (§7 「이어하기」)
    canResume: resumable,
    // 화면이 「10월 5일까지」를 그린다 — 보관일을 화면에 또 적지 않게 여기서 날짜로 준다
    resumeUntil:
      resumable && 행.finishedAt !== null
        ? new Date(Date.parse(행.finishedAt) + 보관일 * 86_400_000).toISOString()
        : null,
    resumedBy: resumed_by === null ? null : Number(resumed_by),
    // 대기 중인 작성이 기다리는 탐색 (도메인/탐색적테스트 §7)
    waitingExplore: waiting_explore === null ? null : Number(waiting_explore),
    // 에이전트가 남은 폴더를 훑을 때 묻는다 — 보관일은 서버 한 곳에만 둔다
    keepWorkspace: keep,
  };
}

export async function 중단통로(app: FastifyInstance): Promise<void> {
  app.post<{ Params: { id: string } }>('/authoring/requests/:id/stop', async (req, reply) => {
    const 행 = await 내행(req, reply);
    if (행 === null) return reply;
    // 머지는 멈추는 통로가 없다 — 저장소를 반쯤 바꾼 채 멈추면 되돌릴 쪽이 없다
    // 탐색은 자기 통로(POST /api/explore/runs/:id/stop)로만 중단한다. 여기서 닫으면 목표 · 결함 의심 · 실시간 화면 정리가 빠진다
    if (행.kind === 'MERGE' || 행.kind === 'EXPLORE') return reply.code(409).send({ error: 'NOT_STOPPABLE' });
    const 결과 = await 멈추기(행.id, req.user?.username ?? '');
    if (결과 !== null) return { status: 결과 };
    // 자식이 끝나 올리는 중이면 PR 을 잃으므로 안 받는다. 그 밖은 멈출 것이 없다
    const 지금 = await 한건(행.id);
    const 올리는중 = 지금?.status === 'RUNNING' && 지금.discardedAt === null;
    return reply.code(409).send({ error: 올리는중 ? 'NOT_STOPPABLE' : 'NOT_RUNNING' });
  });

  app.post<{ Params: { id: string } }>('/authoring/requests/:id/discard', async (req, reply) => {
    const 행 = await 내행(req, reply, true);
    if (행 === null) return reply;
    if (!(await 버리기(행.id))) return reply.code(409).send({ error: 'NOT_DISCARDABLE' });
    for (const funqaId of await 폐기한펀QA(행.id)) void QA리포트를맡긴다({ funqaId });
    return { ok: true };
  });
}
