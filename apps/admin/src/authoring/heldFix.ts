// 남은 Fail 수정 — 반영된 남은 Fail 보류 케이스 목록, [남은 Fail 수정] 요청 세우기, 세 조건을 지킨 PR 의 자동 반영 (작성-케이스 "남은 Fail 수정")
// Issue Bunker 를 거치지 않는다. 고치는 일은 params.testFix 의 held 종류로 에이전트의 테스트 수정 묶음 규칙을 그대로 탄다

import type { FastifyInstance } from 'fastify';
import type { PoolClient } from 'pg';

import { 게임수정요청자, 기획서변경읽기 } from '../bts/gameFixShared.js';
import { 걸린까닭읽기 } from '../bts/testFix.js';
import { 남은Fail보류인가 } from '../catalog/rules.js';
import { type 보류입력, 보류들 } from './held.js';
import { 사슬식, 뿌리잠그고 } from './history.js';
import { 머지세우기 } from './merge.js';
import { 열린작성 } from './openRoots.js';
import { 서비스번호 } from './routes.js';
import { 버리기 } from './stop.js';
import { db, 줄세우기, 한건 } from './store.js';

export interface 남은Fail케이스 {
  tcId: string;
  name: string;
  reason: string;
  env: string;
}

/**
 * 이 애플리케이션의 남은 Fail 보류 케이스 — 반영된 작성 결과를 반영 순서로 훑어 케이스마다 마지막으로 다룬 작성의 것을 본다.
 * 마지막 작성이 남은 Fail 보류로 두었고 [값 입력]에서 제거하지 않았고 카탈로그에 활성으로 있으면 대상이다. 뒤 작성이 다시 쓰면(result.cases) 그 작성 것으로 덮인다
 */
export async function 남은Fail케이스들(서비스: number, 손?: PoolClient): Promise<남은Fail케이스[]> {
  const 읽는손 = 손 ?? (await db());
  const r = await 읽는손.query<{ result: unknown; held_input: 보류입력 | null; env: string | null }>(
    `WITH RECURSIVE ${사슬식("service_id = $1 AND kind = 'AUTHOR'")},
     반영 AS (
       SELECT 사슬.root_id, max(m.finished_at) AS at FROM 사슬 JOIN authoring_request m ON m.id = 사슬.id
        WHERE m.kind = 'MERGE' AND m.status = 'DONE' GROUP BY 사슬.root_id
     ),
     최신 AS (
       SELECT DISTINCT ON (사슬.root_id) 사슬.root_id, a.result, a.held_input, a.env
         FROM 사슬 JOIN authoring_request a ON a.id = 사슬.id
        WHERE a.kind <> 'MERGE' AND a.status = 'DONE'
        ORDER BY 사슬.root_id, a.id DESC
     )
     SELECT 최신.result, 최신.held_input, 최신.env FROM 최신 JOIN 반영 USING (root_id) ORDER BY 반영.at, 최신.root_id`,
    [서비스],
  );
  const 마지막 = new Map<string, 남은Fail케이스 | null>();
  for (const 행 of r.rows) {
    const 쓴 = (행.result as { cases?: unknown } | null)?.cases;
    for (const c of Array.isArray(쓴) ? 쓴 : []) {
      const t = (c as { tcId?: unknown } | null)?.tcId;
      if (typeof t === 'string') 마지막.set(t, null);
    }
    for (const h of 보류들(행.result)) {
      const 남김 = 남은Fail보류인가(h.reason) && 행.held_input?.[h.tcId]?.removed !== true;
      마지막.set(h.tcId, 남김 ? { tcId: h.tcId, name: h.name ?? '', reason: h.reason, env: 행.env ?? '' } : null);
    }
  }
  const 후보 = [...마지막.values()].filter((x): x is 남은Fail케이스 => x !== null);
  if (후보.length === 0) return [];
  const 활성 = await 읽는손.query<{ tc_id: string; name: string }>('SELECT tc_id, name FROM test_case WHERE is_active AND tc_id = ANY($1::text[])', [후보.map((x) => x.tcId)]);
  const 이름 = new Map(활성.rows.map((x) => [x.tc_id, x.name]));
  return 후보.filter((x) => 이름.has(x.tcId)).map((x) => ({ ...x, name: 이름.get(x.tcId) || x.name }));
}

/**
 * [남은 Fail 수정] 요청을 세운다 — 열린 작성이 있으면 OPEN, 대상이 없으면 NONE.
 * 요청 하나는 대상 서버 하나다(묶음과 같다) — 가장 최근에 반영된 케이스의 대상 서버 것만 담고 나머지는 다음에 누를 때 맡는다
 */
async function 세우기(서비스: number, 누가: string, 이름: string): Promise<{ id: number; count: number } | 'OPEN' | 'NONE'> {
  const 손 = await (await db()).connect();
  try {
    await 손.query('BEGIN');
    const 끝 = async <T>(값: T): Promise<T> => {
      await 손.query('ROLLBACK');
      return 값;
    };
    if ((await 열린작성(서비스, 손)).length > 0) return await 끝('OPEN' as const);
    const 대상 = await 남은Fail케이스들(서비스, 손);
    const env = 대상.at(-1)?.env;
    if (env === undefined) return await 끝('NONE' as const);
    const cases = 대상.filter((x) => x.env === env).map(({ tcId, reason }) => ({ tcId, env, reason }));
    const id = await 줄세우기({ 서비스, kind: 'AUTHOR', 기획서: null, 값: { prdApply: true, testFix: { held: true, cases, note: '' }, decision: { after: [], count: cases.length } }, 누가, 이름 }, 손);
    await 손.query('COMMIT');
    return { id, count: cases.length };
  } catch (e) {
    await 손.query('ROLLBACK');
    throw e;
  } finally {
    손.release();
  }
}

/**
 * 남은 Fail 수정 작성이 PR 을 열었다 — 세 조건(기대 결과 그대로 · 확인 문장 수 그대로 · 일부러 고장 내 보기)을 다 지켰고 기획서를 안 바꿨으면 반영을 세운다.
 * 못 지켰거나 반영을 못 세우면 아무것도 안 한다 — 사람이 작성 목록에서 [반영]한다. Issue Bunker 로 보내는 것이 없다
 */
export async function 남은Fail병합판정(요청번호: number, 서비스: number, 뿌리번호: number, 결과: unknown): Promise<'AUTO' | null> {
  if (걸린까닭읽기(결과).length > 0 || 기획서변경읽기(결과).length > 0) return null;
  return 뿌리잠그고(뿌리번호, async (손) => {
    const 행 = await 한건(요청번호, 손);
    if (행 === null) return null;
    const 사람 = { username: 게임수정요청자.누가, displayName: 게임수정요청자.이름 };
    // 테스트 수정 묶음(testFixMerge.ts)과 같다 — 대상 서버를 묻는 반영이면 그 작성의 대상 서버로 한 번 더
    let 세움 = await 머지세우기(손, 행, 서비스, undefined, 사람);
    if ('error' in 세움 && 세움.error === 'BAD_ENV' && !행.compare && 행.env !== null) 세움 = await 머지세우기(손, 행, 서비스, 행.env, 사람);
    return 'error' in 세움 ? null : 'AUTO';
  });
}

/**
 * 남은 Fail 수정 작성이 PR 없이 끝났다(모든 케이스가 끝까지 Fail 이라 PR 에 든 파일이 없다) — 요청을 삭제한다.
 * 안 하면 반영할 것 없는 작성이 열린 채 남아 그 애플리케이션의 다음 작성을 막는다(게임 자동 수정과 같다)
 */
export async function 남은FailPR없음(요청번호: number): Promise<void> {
  if (!(await 버리기(요청번호))) console.error(`[held-fix] 요청 ${String(요청번호)} 을 삭제하지 못했다 — 열린 작성으로 남아 다음 작성을 막을 수 있다`);
}

export default async function authoringHeldFixRoutes(app: FastifyInstance): Promise<void> {
  // 버튼 표시 — 대상 케이스와 열린 작성 여부
  app.get<{ Querystring: { service?: string } }>('/authoring/held-fail', async (req, reply) => {
    const 서비스 = await 서비스번호(req, reply);
    if (서비스 === null) return reply;
    const [cases, 열린] = await Promise.all([남은Fail케이스들(서비스), 열린작성(서비스)]);
    return { cases, open: 열린.length > 0 };
  });

  app.post<{ Querystring: { service?: string } }>('/authoring/held-fail', async (req, reply) => {
    const 서비스 = await 서비스번호(req, reply);
    if (서비스 === null) return reply;
    // 부른 사람은 로그인한 세션에서 채운다 — 기획서대로 다시 쓰기와 같다
    const 결과 = await 세우기(서비스, req.user?.username ?? '', req.user?.displayName ?? '');
    if (결과 === 'OPEN') return reply.code(409).send({ error: 'AUTHORING_OPEN' });
    if (결과 === 'NONE') return reply.code(409).send({ error: 'NO_HELD_FAIL' });
    return reply.code(201).send(결과);
  });
}
