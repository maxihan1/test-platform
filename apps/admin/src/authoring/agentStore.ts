// 작성 에이전트가 부르는 대기줄 쓰기 — 집기 · 되돌리기 · 단계(진척) · 사진 자리 · 끝내기 (도메인/작성 §7). store.ts 가 300줄을 넘어 뗐다

import type { PoolClient } from 'pg';

import { 열린반영식, 열린뿌리식 } from './chainSql.js';
import { type 셈칸, 커버리지칸 } from './coverage.js';
import { 고치기실행식 } from './edit.js';
import type { 로그줄 } from './log.js';
import { db, 빚기, 칸들, type 요청, type 행 } from './store.js';

/**
 * `별칭` 행이 그 애플리케이션의 게임 파일을 쓰는 작성인가. SQL 참거짓 식. 탐색과 서로 기다리는 쪽이다(fun QA 측정도 AUTHOR 라 든다).
 * 반영 · 케이스 고치기 · 그 다시 적용은 게임 파일을 안 써서 기다리지 않는다 (도메인/탐색적테스트 §3.18 "순서를 기다린다")
 */
export const 탐색과기다리나 = (별칭: string): string => `(${별칭}.kind IN ('AUTHOR', 'RERUN') AND NOT ${고치기실행식(별칭)})`;

/**
 * 줄에서 한 건 집어 간다.
 *
 * **한 줄 UPDATE 가 곧 잠금이다.** `WHERE status = 'PENDING'` 이 붙은 한 문장이라
 * 둘이 동시에 불러도 하나만 바꾼다. **먼저 읽고 나중에 고치는 두 문장으로 쓰면 둘이 같은 행을 집는다.**
 *
 * **그 서비스 것만 집는다** — 안 거르면 남의 서비스 행을 집어 주고, 그 행에는
 * `spec_text` 가 기획서 본문 통째로 실려 있다 (도메인/작성 §7). 같은 프로젝트의 노트 고치기 줄만 더 본다.
 *
 * `펀QA` 는 fun QA 전용 에이전트를 따로 띄운 서버만 준다. true 는 PC 에서 플레이하는 일(fun QA 측정 · 탐색)만, false 는 그 밖만, 없으면 전부다 (도메인/작성-에이전트 결정 1).
 *
 * 작성과 탐색이 서로 기다리는 조건은 다른 행을 보므로 한 문장으로는 부족하다. 에이전트 둘이 같은 때에 부르면 둘 다 "실행 중인 것 없음"을 본다.
 * 그래서 그 애플리케이션의 잠금을 쥔 뒤에 고른다. 문장마다 스냅샷을 새로 잡아(READ COMMITTED) 앞 집기의 결과가 보인다
 */
export async function 집기(서비스: number, 집는이: string, 펀QA?: boolean): Promise<요청 | null> {
  const 손 = await (await db()).connect();
  try {
    await 손.query('BEGIN');
    await 손.query(`SELECT pg_advisory_xact_lock(hashtext('authoring-claim'), ($1::bigint % 2147483647)::int)`, [서비스]);
    const 행 = await 하나고르기(손, 서비스, 집는이, 펀QA);
    await 손.query('COMMIT');
    return 행;
  } catch (e) {
    await 손.query('ROLLBACK');
    throw e;
  } finally {
    손.release();
  }
}

async function 하나고르기(손: PoolClient, 서비스: number, 집는이: string, 펀QA: boolean | undefined): Promise<요청 | null> {
  const r = await 손.query<행>(
    // 읽은 버전 — 작성 · 재실행 · 반영 요청 실행만 적는다. 케이스 고치기(그 다시 적용은 params.edits)와 머지는 표준 기획서를 안 읽는다. 프로시저 안 케이스의 삭제(procDelete)는 현재 버전이 아니라 기준 버전으로 돈다.
    // 표준 기획서가 없으면 비운다 (도메인/작성 §7 「표준 기획서 통로」)
    `WITH RECURSIVE ${열린반영식('$1')}
     UPDATE authoring_request
        -- 앞 집기의 MCP 열쇠는 지운다 — 열쇠는 집을 때마다 새로 난다(mcp/jobKey.ts · 도메인/BTS 결정 20)
        SET status = 'RUNNING', claimed_by = $2, started_at = now(), mcp_key_hash = NULL,
            -- 노트 고치기 줄(서비스 칸이 빔)은 표준 기획서를 안 읽는다 — 집은 애플리케이션의 판을 적으면 틀린 판이 남는다
            prd_version = CASE WHEN service_id IS NOT NULL AND (kind = 'AUTHOR' OR (kind = 'RERUN' AND NOT (params ? 'edits'))) AND NOT (params ? 'procDelete') AND NOT (params ? 'specRewrite')
                               THEN (SELECT max(version) FROM prd_version WHERE service_id = $1) END
      WHERE id = (
              SELECT id FROM authoring_request 줄
               -- 같은 프로젝트의 노트 고치기(그 RERUN 포함)도 번호 차례로 같이 본다 — 프로젝트 안 어느 애플리케이션 집기에서나 한 번만 집힌다
               -- (공통/4-데이터모델 「NOTE 줄을 집는 길」)
               WHERE (service_id = $1 OR (service_id IS NULL AND project_id = (SELECT project_id FROM service WHERE id = $1)))
                 AND status = 'PENDING'
                 AND ($3::boolean IS NULL OR (줄.fun_qa OR 줄.kind = 'EXPLORE') = $3)
                 -- 작성과 탐색은 같은 게임 파일 폴더를 쓴다. 한쪽이 실행 중이면 다른 쪽을 주지 않는다. 노트 줄은 애플리케이션이 없어 걸리지 않는다
                 AND NOT EXISTS (SELECT 1 FROM authoring_request 도는
                                  WHERE 도는.service_id = 줄.service_id AND 도는.status = 'RUNNING'
                                    AND ((줄.kind = 'EXPLORE' AND ${탐색과기다리나('도는')}) OR (도는.kind = 'EXPLORE' AND ${탐색과기다리나('줄')})))
                 -- 이어받는 줄은 보관 폴더가 있는 에이전트만 — 원본을 집었던 쪽이다. 아무도 안 집었으면 폴더가 없어 누구나 (§7 「이어하기」)
                 AND (줄.resume_from IS NULL
                      OR COALESCE((SELECT 멈춘것.claimed_by FROM authoring_request 멈춘것 WHERE 멈춘것.id = 줄.resume_from), $2) = $2)
                 -- 반영은 앞 반영이 병합 · 폐기될 때까지 기다린다 — 기준 버전이 하나라 둘이 같이 돌면 병합 뒤 「반영 안 됨」이 틀어진다 (PRD-F9-20).
                 -- 사슬은 반영 요청만 담아 다른 줄은 늘 통과한다. 병합(MERGE)은 자기 PR 을 닫는 일이라 기다리지 않는다
                 AND (줄.kind = 'MERGE'
                      OR NOT EXISTS (SELECT 1 FROM 열린반영 앞, 사슬 내것 WHERE 내것.id = 줄.id AND 앞.root_id < 내것.root_id))
                 -- 결정 진행이 세운 요청은 그때 열려 있던 작성 · 앞서 세운 요청이 다 열린 작성이 아니게 될 때까지 기다린다 — 한 번에 하나씩 돈다 (§7 「결정 목록 통로」).
                 -- 기획서대로 다시 쓰기로 나눠 세운 요청도 같다(specRewrite.after)
                 AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements_text(COALESCE(줄.params->'decision'->'after', 줄.params->'specRewrite'->'after', '[]'::jsonb)) 앞(id)
                                  WHERE ${열린뿌리식('앞.id::bigint')})
               ORDER BY id
               LIMIT 1
            )
        AND status = 'PENDING'
      RETURNING ${칸들}`,
    [서비스, 집는이, 펀QA ?? null],
  );
  const row = r.rows[0];
  return row === undefined ? null : 빚기(row);
}

/**
 * 집은 것을 줄로 되돌린다. 집은 사람 것만.
 *
 * 집기가 행을 RUNNING 으로 커밋한 뒤 응답을 채우다 던지면 맥은 500 만 받고 번호를 모른다.
 * 되돌리지 않으면 그 행은 아무도 안 끝내는 RUNNING 으로 영원히 남는다.
 */
export async function 집기되돌리기(id: number, 집는이: string): Promise<boolean> {
  const pool = await db();
  const r = await pool.query(
    `UPDATE authoring_request
        SET status = 'PENDING', claimed_by = NULL, started_at = NULL, mcp_key_hash = NULL
      WHERE id = $1 AND status = 'RUNNING' AND claimed_by = $2`,
    [id, 집는이],
  );
  return r.rowCount === 1;
}

/**
 * 작업 단계를 올린다. 도는 중인 행에만 붙는다 — 아니면 false 를 주고 라우트가 409 를 낸다.
 * 진척이 없으면 자식이 끝났다는 뜻이라 childRunning 만 내린다. 아직 NULL(자식 전)이면 그대로 둔다 —
 * 반쪽 진척을 만들면 화면이 빈 칸을 그린다. stop 은 멈춤 요청이 있고 자식 전이거나 자식이 도는 중일 때 참 (§7).
 * 탐색은 세션 사이에 빈 PC 를 오래 기다리고 잃을 PR 이 없어, 멈춤 요청이 있으면 늘 참이다 (도메인/탐색적테스트 "중단과 정리")
 */
export async function 단계올리기(
  id: number,
  단계: string,
  진척?: Record<string, unknown>,
  기록: 로그줄[] = [],
): Promise<false | { stop: boolean }> {
  const pool = await db();
  // 한 문장이라 진척 UPDATE 와 기록 INSERT 가 같이 서거나 같이 안 선다 — 행이 RUNNING 이 아니면 기록도 안 들어간다
  const r = await pool.query<{ stop: boolean }>(
    `WITH 올림 AS (
       UPDATE authoring_request
          SET stage = $2, stage_at = now(),
              progress = COALESCE($3::jsonb, progress || '{"childRunning": false}'::jsonb)
        WHERE id = $1 AND status = 'RUNNING'
        RETURNING (stop_requested_at IS NOT NULL
                   AND (kind = 'EXPLORE' OR progress IS NULL OR progress->>'childRunning' = 'true')) AS stop
     ), 넣기 AS (
       INSERT INTO authoring_log (request_id, at, kind, text, until_at)
       SELECT $1, (e->>'at')::timestamptz, e->>'kind', e->>'text', (e->>'until')::timestamptz
         FROM jsonb_array_elements($4::jsonb) WITH ORDINALITY AS t(e, n)
        WHERE EXISTS (SELECT 1 FROM 올림)
        ORDER BY n
     )
     SELECT stop FROM 올림`,
    [id, 단계, 진척 === undefined ? null : JSON.stringify(진척), JSON.stringify(기록)],
  );
  const 행 = r.rows[0];
  return 행 === undefined ? false : { stop: 행.stop };
}

/** 사진 폴더를 적어 둔다. 도는 중인 행에만 붙는다 */
export async function 사진자리적기(id: number, 자리: string): Promise<boolean> {
  const pool = await db();
  const r = await pool.query(
    `UPDATE authoring_request
        SET screenshot_dir = $2
      WHERE id = $1 AND status = 'RUNNING'`,
    [id, 자리],
  );
  return r.rowCount === 1;
}

/**
 * 끝났다고 알린다. **도는 중인 행에만 붙는다** — 끝난 행에 또 오면 false 다.
 * 안 막으면 판정과 PR 주소가 덮어써진다 (2026-09-22 검토가 잡았다).
 * `손` 은 뿌리 잠금을 쥔 연결이다 — 반영 뒤 저장값 지우기가 이 UPDATE 와 한 트랜잭션이어야 반쪽이 안 남는다
 */
export async function 끝내기(
  id: number,
  결과: {
    status: 'DONE' | 'FAILED' | 'STOPPED';
    // STOPPED 일 때만. USER 면 멈춤을 요청한 사람이, 그 밖이면 system 이 멈춘 사람이다 (§7)
    stopReason?: string;
    result?: unknown;
    testSource?: unknown;
    prUrl?: string;
    error?: string;
    /** 앞 실행에서 옮겨 온 보류 입력. 이미 들어온 입력이 이긴다 — 옮긴 것이 사람이 방금 넣은 값을 덮으면 안 된다 */
    heldInput?: object | null;
    /** result.coverage 를 옮긴 칸. 없으면 전부 비운다 — 셈은 result 와 같은 끝내기에서만 선다 */
    coverage?: 셈칸;
  },
  손?: PoolClient,
): Promise<boolean> {
  const 칸 = 결과.coverage ?? 커버리지칸(null);
  const r = await (손 ?? (await db())).query(
    `UPDATE authoring_request
        SET status = $2,
            result = COALESCE($3::jsonb, result),
            test_source = COALESCE($4::jsonb, test_source),
            pr_url = COALESCE($5, pr_url),
            error = COALESCE($6, error),
            stop_reason = $7::text,
            stopped_by = CASE WHEN $7::text IS NULL THEN NULL WHEN $7::text = 'USER' THEN stop_requested_by ELSE 'system' END,
            finished_at = now(),
            held_input = CASE WHEN $8::jsonb IS NULL THEN held_input ELSE $8::jsonb || COALESCE(held_input, '{}'::jsonb) END,
            coverage_total = $9, coverage_cased = $10, coverage_held = $11, coverage_excluded = $12, coverage_missing = $13,
            coverage_cased_fn = $14, coverage_cased_ui = $15
      WHERE id = $1 AND status = 'RUNNING'`,
    [
      id,
      결과.status,
      결과.result === undefined ? null : JSON.stringify(결과.result),
      결과.testSource === undefined ? null : JSON.stringify(결과.testSource),
      결과.prUrl ?? null,
      결과.error ?? null,
      결과.stopReason ?? null,
      결과.heldInput ? JSON.stringify(결과.heldInput) : null,
      칸.total,
      칸.cased,
      칸.held,
      칸.excluded,
      칸.missing,
      칸.casedFn,
      칸.casedUi,
    ],
  );
  return r.rowCount === 1;
}
