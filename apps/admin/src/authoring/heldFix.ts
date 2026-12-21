// 남은 Fail 수정 — 반영된 남은 Fail 보류 케이스 목록, [남은 Fail 수정] 요청 세우기, 세 조건을 지킨 PR 의 자동 반영 (작성-케이스 "남은 Fail 수정")
// Issue Bunker 를 거치지 않는다. 고치는 일은 params.testFix 의 held 종류로 에이전트의 테스트 수정 묶음 규칙을 그대로 탄다

import type { FastifyInstance } from 'fastify';
import type { PoolClient } from 'pg';

import { 게임수정요청자, 기획서변경읽기 } from '../bts/gameFixShared.js';
import { 걸린이유읽기 } from '../bts/testFix.js';
import { 보류묶음 } from '../catalog/heldGroup.js';
import { type 보류입력, 보류들 } from './held.js';
import { 남은Fail고침인가, 남은Fail고침틀, 테스트수정사유 } from './heldFixShared.js';
import { 사슬식, 뿌리잠그고, 위로식 } from './history.js';
import { 머지세우기 } from './merge.js';
import { 열린작성 } from './openRoots.js';
import { 서비스번호 } from './routes.js';
import { 행다름 } from './specDiffers.js';
import { 버리기 } from './stop.js';
import { db, 줄세우기, 한건 } from './store.js';

export interface 남은Fail케이스 {
  tcId: string;
  name: string;
  reason: string;
  env: string;
}

/**
 * 이 애플리케이션의 남은 Fail 보류 케이스 — 뿌리(작성 · 케이스 수정)마다 마지막 반영이 반영한 실행을 반영 순서로 훑어 케이스마다 마지막으로 다룬 실행의 것을 본다.
 * 반영 안 된 다시 작성은 main 에 없어 보지 않는다. 대상 서버는 반영 행의 것이다 — 작성 행에는 대상 서버가 없다(대조 · API 작성만 있다).
 * 마지막 실행이 남은 Fail 보류(준비 불가는 뺀다)로 두었고 [값 입력]에서 제거하지 않았고 카탈로그에 활성으로 있으면 대상이다.
 * [결함 판정]에서 [테스트 수정]으로 판정한 기획서와 다름(그 뿌리에 verdict TEST)도 그 반영이 반영한 실행의 specDiffers 에 있으면 대상이다. held 줄이 없어 사유로 가른다.
 * 판정한 뒤에 남은 Fail 수정이 FIXED · FLAKY 로 반영한 케이스는 그 뿌리를 다시 반영해도(이어서 작성이 표시를 이어받는다) 대상이 아니고, 그 뒤에 다시 판정하면 대상이다.
 * 뒤 실행이 다시 쓰거나(result.cases) 케이스 수정이 다루거나(params.edits) 남은 Fail 수정이 FIXED · FLAKY 로 반영하면 대상에서 빠진다
 */
export async function 남은Fail케이스들(서비스: number, 손?: PoolClient): Promise<남은Fail케이스[]> {
  const 읽는손 = 손 ?? (await db());
  const r = await 읽는손.query<{ result: unknown; held_input: 보류입력 | null; params: unknown; env: string | null; merged_at: Date | null; test_fix: { tcId: string; at: number }[] }>(
    `WITH RECURSIVE ${사슬식("service_id = $1 AND kind IN ('AUTHOR', 'EDIT')")},
     반영 AS (
       SELECT DISTINCT ON (사슬.root_id) 사슬.root_id, m.source_id, m.env, m.finished_at, m.id
         FROM 사슬 JOIN authoring_request m ON m.id = 사슬.id
        WHERE m.kind = 'MERGE' AND m.status = 'DONE'
        ORDER BY 사슬.root_id, m.id DESC
     )
     SELECT a.result, a.held_input, a.params, 반영.env, 반영.finished_at AS merged_at,
            COALESCE((SELECT json_agg(json_build_object('tcId', t.tc_id, 'at', t.at)) FROM (
                        SELECT d.tc_id, (extract(epoch FROM max(d.marked_at)) * 1000)::float8 AS at
                          FROM authoring_case_diff d JOIN 사슬 s ON s.id = d.request_id
                         WHERE s.root_id = 반영.root_id AND d.verdict = 'TEST' GROUP BY d.tc_id) t), '[]') AS test_fix
       FROM 반영 JOIN authoring_request a ON a.id = 반영.source_id
      ORDER BY 반영.finished_at, 반영.id`,
    [서비스],
  );
  // 다시 다룬 케이스는 뒤로 옮긴다 — 차례가 반영 순서여야 마지막 케이스의 대상 서버가 가장 최근 반영의 것이다
  const 마지막 = new Map<string, 남은Fail케이스 | null>();
  // 남은 Fail 수정이 케이스를 FIXED · FLAKY 로 반영한 시각 — 그보다 앞선 [테스트 수정] 판정은 그 수정이 맡은 것이다
  const 수정반영 = new Map<string, number>();
  const 덮기 = (t: unknown, 값: 남은Fail케이스 | null) => {
    if (typeof t !== 'string') return;
    마지막.delete(t);
    마지막.set(t, 값);
  };
  for (const 행 of r.rows) {
    const 목록 = (x: unknown): unknown[] => (Array.isArray(x) ? x : []);
    const 고친 = 남은Fail고침인가(행.params) ? (행.result as { testFix?: { cases?: unknown } } | null)?.testFix?.cases : undefined;
    for (const c of 목록((행.params as { edits?: unknown } | null)?.edits)) 덮기((c as { tcId?: unknown } | null)?.tcId, null);
    for (const c of 목록((행.result as { cases?: unknown } | null)?.cases)) 덮기((c as { tcId?: unknown } | null)?.tcId, null);
    for (const c of 목록(고친)) {
      const 끝 = c as { tcId?: unknown; outcome?: unknown } | null;
      if (끝?.outcome === 'FIXED' || 끝?.outcome === 'FLAKY') {
        덮기(끝.tcId, null);
        if (typeof 끝.tcId === 'string') 수정반영.set(끝.tcId, 행.merged_at?.getTime() ?? 0);
      }
    }
    for (const h of 보류들(행.result)) {
      // 준비 불가는 전제를 만들 수단이 없어 AI 가 수정해도 남는다. 사람이 [케이스 제외] · [다음에 작성]으로 정한다 (2026-12-20 사용자)
      const 남김 = 보류묶음(h.reason) === 'AI' && 행.held_input?.[h.tcId]?.removed !== true;
      덮기(h.tcId, 남김 ? { tcId: h.tcId, name: h.name ?? '', reason: h.reason, env: 행.env ?? '' } : null);
    }
    // 사람이 케이스가 화면을 잘못 읽었다고 판정한 기획서와 다름이다. held 줄이 없어 자식이 사유 앞부분으로 가르고 기대 결과는 그대로 둔 채 수정한다 (작성-케이스 "남은 Fail 수정" 5)
    const 판정때 = new Map(행.test_fix.map((x) => [x.tcId, x.at]));
    for (const d of 행다름(행.result)) {
      const 때 = 판정때.get(d.tcId);
      if (때 !== undefined && 때 > (수정반영.get(d.tcId) ?? -Infinity)) 덮기(d.tcId, { tcId: d.tcId, name: '', reason: `${테스트수정사유}${d.statement}`, env: 행.env ?? '' });
    }
  }
  const 후보 = [...마지막.values()].filter((x): x is 남은Fail케이스 => x !== null);
  if (후보.length === 0) return [];
  const 활성 = await 읽는손.query<{ tc_id: string; name: string }>('SELECT tc_id, name FROM test_case WHERE is_active AND tc_id = ANY($1::text[])', [후보.map((x) => x.tcId)]);
  const 이름 = new Map(활성.rows.map((x) => [x.tc_id, x.name]));
  return 후보.filter((x) => 이름.has(x.tcId)).map((x) => ({ ...x, name: 이름.get(x.tcId) || x.name }));
}

/**
 * 다음 요청 하나에 담을 케이스 — 요청 하나는 대상 서버 하나다(집기가 첫 케이스의 대상 서버로 계정 · 앱 줄을 고른다 · claimTarget.ts).
 * 가장 최근에 반영된 케이스의 대상 서버 것만 담고 나머지는 그 작성을 반영한 뒤 다시 누를 때 맡는다. 대상 서버가 빈 글자면 작성이 고른다
 */
export function 다음묶음(대상: readonly 남은Fail케이스[]): 남은Fail케이스[] {
  const env = 대상.at(-1)?.env;
  return env === undefined ? [] : 대상.filter((x) => x.env === env);
}

/** [남은 Fail 수정] 요청을 세운다 — 열린 작성이 있으면 그 번호들, 대상이 없으면 NONE */
async function 세우기(서비스: number, 누가: string, 이름: string): Promise<{ id: number; count: number } | { open: number[] } | 'NONE'> {
  const 손 = await (await db()).connect();
  try {
    await 손.query('BEGIN');
    const 끝 = async <T>(값: T): Promise<T> => {
      await 손.query('ROLLBACK');
      return 값;
    };
    const 열린 = await 열린작성(서비스, 손);
    if (열린.length > 0) return await 끝({ open: 열린 });
    const 묶음 = 다음묶음(await 남은Fail케이스들(서비스, 손));
    if (묶음.length === 0) return await 끝('NONE' as const);
    const cases = 묶음.map(({ tcId, env, reason }) => ({ tcId, env, reason }));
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
  if (걸린이유읽기(결과).length > 0 || 기획서변경읽기(결과).length > 0) return null;
  return 뿌리잠그고(뿌리번호, async (손) => {
    const 행 = await 한건(요청번호, 손);
    if (행 === null) return null;
    const 사람 = { username: 게임수정요청자.누가, displayName: 게임수정요청자.이름 };
    // 테스트 수정 묶음(testFixMerge.ts)과 같다 — 대상 서버를 묻는 반영이면 케이스의 대상 서버로 한 번 더. 작성 행에는 대상 서버가 없어 params 에서 읽는다
    let 세움 = await 머지세우기(손, 행, 서비스, undefined, 사람);
    const env = 남은Fail고침틀.safeParse((행.params as { testFix?: unknown } | null)?.testFix).data?.cases[0]?.env ?? '';
    if ('error' in 세움 && 세움.error === 'BAD_ENV' && env !== '') 세움 = await 머지세우기(손, 행, 서비스, env, 사람);
    return 'error' in 세움 ? null : 'AUTO';
  });
}

/**
 * 남은 Fail 수정 작성이 PR 없이 끝났다(모든 케이스가 끝까지 Fail 이라 PR 에 든 파일이 없다) — 요청을 삭제한다.
 * 안 하면 반영할 것 없는 작성이 열린 채 남아 그 애플리케이션의 다음 작성을 막는다(게임 자동 수정과 같다).
 * 같은 사슬의 앞 실행이 연 PR 이 있으면 그것을 반영할 수 있게 둔다
 */
export async function 남은FailPR없음(요청번호: number): Promise<void> {
  const r = await (await db()).query<{ pr: boolean }>(
    `WITH RECURSIVE ${위로식('$1')}, ${사슬식('id = (SELECT id FROM 위 WHERE source_id IS NULL)')}
     SELECT bool_or(a.pr_url IS NOT NULL) AS pr FROM 사슬 JOIN authoring_request a ON a.id = 사슬.id`,
    [요청번호],
  );
  if (r.rows[0]?.pr === true) return;
  if (!(await 버리기(요청번호))) console.error(`[held-fix] 요청 ${String(요청번호)} 을 삭제하지 못했다 — 열린 작성으로 남아 다음 작성을 막을 수 있다`);
}

export default async function authoringHeldFixRoutes(app: FastifyInstance): Promise<void> {
  // 버튼 표시 — 대상 케이스와 열린 작성 여부
  app.get<{ Querystring: { service?: string } }>('/authoring/held-fail', async (req, reply) => {
    const 서비스 = await 서비스번호(req, reply);
    if (서비스 === null) return reply;
    const [대상, 열린] = await Promise.all([남은Fail케이스들(서비스), 열린작성(서비스)]);
    const cases = 다음묶음(대상);
    // 버튼 · 확인 창은 누르면 세울 케이스만 보인다 — 대상 서버가 다른 나머지는 수만
    return { cases, rest: 대상.length - cases.length, open: 열린.length > 0 };
  });

  app.post<{ Querystring: { service?: string } }>('/authoring/held-fail', async (req, reply) => {
    const 서비스 = await 서비스번호(req, reply);
    if (서비스 === null) return reply;
    // 부른 사람은 로그인한 세션에서 채운다 — 기획서대로 다시 쓰기와 같다
    const 결과 = await 세우기(서비스, req.user?.username ?? '', req.user?.displayName ?? '');
    if (결과 !== 'NONE' && 'open' in 결과) return reply.code(409).send({ error: 'AUTHORING_OPEN', detail: 결과.open.join(',') });
    if (결과 === 'NONE') return reply.code(409).send({ error: 'NO_HELD_FAIL' });
    return reply.code(201).send(결과);
  });
}
