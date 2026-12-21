// BTS 「테스트 수정」 바퀴의 60초 점검 — 따로 적어 둔 할 일 없이 줄 상태와 작성 · 실행 기록에서 다음 단계를 찾는다 (도메인/BTS §3.12 「테스트 수정 바퀴」 6)
// 반영 끝 · 실행 끝 알림을 놓쳤거나 Issue Bunker 에 못 닿은 단계 · 작성이 PR 없이 끝난 줄이 여기서 이어진다

import type { FastifyInstance } from 'fastify';
import type { Pool } from 'pg';

import { 사슬식, 최신식 } from '../authoring/chainSql.js';
import { 버리기 } from '../authoring/stop.js';
import { BTS부르기, type 부르기함수 } from './client.js';
import { 게임작성끝살피기 } from './gameFix.js';
import { 정각묶기 } from './testFixBatch.js';
import { 작성끝글 } from './gameFixShared.js';
import { 고칠곳없음, 요약가리기, 제외복원, 케이스끝들 } from './testFixDrop.js';
import { 도는상태 } from './testFixIssue.js';
import { 테스트수정병합판정 } from './testFixMerge.js';
import { 걸기, 끝보기, 되돌리기, 이어가나, 줄읽기, type 줄 } from './testFixRerun.js';

async function db(): Promise<Pool> {
  const { pool } = await import('../db/index.js');
  return pool;
}

/** 고침 작성이 PR 없이 끝났거나 실패 · 멈춤 · 폐기됐으면 그 이유. 아직 돌거나 PR 을 열었으면 null */
async function 작성끝까닭(줄: 줄): Promise<string | null> {
  if (줄.request_id === null) return '테스트 수정 작성이 삭제됐어요';
  const r = (
    await (await db()).query<{ discarded: boolean; kind: string; status: string; stop_reason: string | null; pr_url: string | null }>(
      `WITH RECURSIVE ${사슬식('id = $1')}
       SELECT (SELECT discarded_at IS NOT NULL FROM authoring_request WHERE id = $1) AS discarded, a.kind, a.status, a.stop_reason, a.pr_url
         FROM authoring_request a WHERE a.id = ${최신식('사슬')}`,
      [줄.request_id],
    )
  ).rows[0];
  if (r === undefined) return null;
  if (r.discarded) return '테스트 수정 작성을 삭제했어요';
  // PR 을 연 뒤의 재실행 실패는 PR 이 그대로라 사람이 반영할 수 있다 — 되돌리지 않는다
  if (줄.state !== 'FIXING') return null;
  if (r.status === 'FAILED' || r.status === 'STOPPED') return 작성끝글(r.status, r.stop_reason);
  if (r.status === 'DONE' && r.kind !== 'MERGE' && r.pr_url === null) return 고칠곳없음;
  return null;
}

/**
 * PR 없이 완료된 고침 — 그 요청의 고치는 줄 전부를 결과의 케이스 끝대로 끝낸다(수정 전 통과는 FLAKY, 그 밖은 FAILED). 복원은 묶음정리가 한다.
 * 결과에 칸이 없으면(이전 버전 에이전트) 모두 "수정할 곳을 찾지 못했어요"다
 */
async function PR없이끝(뿌리번호: string): Promise<void> {
  const pool = await db();
  const 결과 = (
    await pool.query<{ result: unknown }>(`WITH RECURSIVE ${사슬식('id = $1')} SELECT a.result FROM authoring_request a WHERE a.id = ${최신식('사슬')}`, [뿌리번호])
  ).rows[0]?.result;
  const 끝들 = 케이스끝들(결과);
  const 줄들 = (await pool.query<{ id: string; tc_id: string }>(`SELECT id, tc_id FROM bts_test_fix WHERE request_id = $1 AND issue_key IS NOT NULL AND state = 'FIXING'`, [뿌리번호])).rows;
  for (const x of 줄들) {
    const 끝 = 끝들?.get(x.tc_id);
    const flaky = 끝?.끝 === 'FLAKY';
    await pool.query(`UPDATE bts_test_fix SET state = $2, reason = $3, updated_at = now() WHERE id = $1 AND state = 'FIXING'`, [
      x.id,
      flaky ? 'FLAKY' : 'FAILED',
      // 자식이 해 본 것은 실패 실행의 비밀값을 가려 남긴다. 반영 뒤 복원 댓글로 나간다
      flaky ? null : 끝?.끝 === 'FAILED' ? await 요약가리기(Number(뿌리번호), 끝.까닭) : 고칠곳없음,
    ]);
  }
}

/**
 * 묶음의 도는 줄이 다 끝났으면 PR 에 들지 않은 줄의 이슈를 복원하고, 반영 없이 끝난 요청이면 서버가 삭제한다 —
 * 그대로 두면 끝난 작성이 열린 작성으로 남아 다음 정각 묶기가 영원히 기다린다 ("테스트 수정 묶음" 6)
 */
async function 묶음정리(뿌리번호: string, 부르기: 부르기함수): Promise<void> {
  const pool = await db();
  if (((await pool.query('SELECT 1 FROM bts_test_fix WHERE request_id = $1 AND state = ANY($2) LIMIT 1', [뿌리번호, 도는상태])).rowCount ?? 0) > 0) return;
  await 제외복원(뿌리번호, 부르기);
  const 최신 = (
    await pool.query<{ id: string; discarded: boolean; merged: boolean }>(
      `WITH RECURSIVE ${사슬식('id = $1')}
       SELECT a.id, (SELECT discarded_at IS NOT NULL FROM authoring_request WHERE id = $1) AS discarded, a.kind = 'MERGE' AND a.status = 'DONE' AS merged
         FROM authoring_request a WHERE a.id = ${최신식('사슬')}`,
      [뿌리번호],
    )
  ).rows[0];
  if (최신 === undefined || 최신.discarded || 최신.merged) return;
  if (!(await 버리기(Number(최신.id)))) console.error(`[bts] 테스트 수정 요청 ${뿌리번호} 를 삭제하지 못했다 — 열린 작성으로 남아 다음 묶기를 막을 수 있다`);
}

/**
 * 도는 줄이 하나도 남지 않았는데 PR 없이 완료돼 열린 작성으로 남은 묶음을 정리한다 — 묶은 뒤 사람이 이슈를 모두 옮겨 줄이 다 그만둬진 때다.
 * 위 작성끝살피기는 도는 줄에서 시작해 이 요청을 못 찾고, 그대로 두면 그 애플리케이션의 다음 정각 묶기가 영원히 기다린다. PR 을 연 요청은 사람이 반영하거나 삭제한다
 */
async function 남은묶음정리(부르기: 부르기함수): Promise<void> {
  const 뿌리들 = await (await db()).query<{ request_id: string }>(
    `WITH RECURSIVE ${사슬식(`id IN (SELECT f.request_id FROM bts_test_fix f JOIN authoring_request r ON r.id = f.request_id
                                       WHERE r.discarded_at IS NULL AND f.updated_at > now() - interval '7 days'
                                         AND NOT EXISTS (SELECT 1 FROM bts_test_fix g WHERE g.request_id = f.request_id AND g.state = ANY($1)))`)}
     SELECT DISTINCT 사슬.root_id AS request_id FROM 사슬
      WHERE 사슬.id = (SELECT max(s.id) FROM 사슬 s JOIN authoring_request x ON x.id = s.id WHERE s.root_id = 사슬.root_id AND NOT (x.kind = 'MERGE' AND x.status = 'FAILED'))
        AND EXISTS (SELECT 1 FROM authoring_request a WHERE a.id = 사슬.id AND a.status = 'DONE' AND a.kind <> 'MERGE' AND a.pr_url IS NULL)`,
    [도는상태],
  );
  for (const { request_id } of 뿌리들.rows) await 묶음정리(request_id, 부르기);
}

/** 고침 작성이 PR 없이 끝났거나 실패 · 중단 · 삭제됐으면 되돌리거나 케이스 끝대로 끝내고, 묶음이 다 끝났으면 정리한다 */
async function 작성끝살피기(줄: 줄, 부르기: 부르기함수): Promise<boolean> {
  if (줄.issue_key === null) return 게임작성끝살피기(줄);
  const 까닭 = await 작성끝까닭(줄);
  if (까닭 === null) return false;
  if (까닭 === 고칠곳없음 && 줄.request_id !== null) await PR없이끝(줄.request_id);
  else if (await 이어가나(줄, 부르기)) await 되돌리기(줄, 까닭);
  if (줄.request_id !== null) await 묶음정리(줄.request_id, 부르기);
  return true;
}

/**
 * 판정 전에 Issue Bunker 에 못 닿아 넘긴 줄을 다시 판정한다 — 끝난 그 PR 의 작성이 있고, 사람 확인 댓글도 자동 반영도 없을 때만.
 * 도는 실행 · 뒤 실행 때문에 넘긴 줄도 여기 걸리지만 판정이 다시 넘긴다
 */
async function 판정다시(줄: 줄, 부르기: 부르기함수): Promise<void> {
  if (줄.merge !== null || 줄.held.length > 0 || 줄.pr_url === null || 줄.request_id === null) return;
  const pool = await db();
  // 게임 줄은 댓글 대신 줄에 이유를 적는다
  if (줄.issue_key === null && 줄.person_why.length > 0) return;
  const 댓글 = await pool.query(
    `SELECT 1 FROM bts_outbox WHERE project_id = $1 AND issue_key = $2 AND kind = 'COMMENT'
        AND starts_with(payload->>'body', '사람 확인이 필요해요') AND right(payload->>'body', length($3)) = $3`,
    [줄.project_id, 줄.issue_key, 줄.pr_url],
  );
  if ((댓글.rowCount ?? 0) > 0) return;
  // 사슬의 최신 실행이 그 PR 로 끝난 작성이고 반영을 한 번도 안 세웠을 때만 — 사람이 반영을 눌렀거나 뒤 실행이 돌면 그쪽이 이어 간다(매분 Issue Bunker 를 부르지 않게)
  const 끝 = (
    await pool.query<{ id: string; service_id: string; result: unknown }>(
      `WITH RECURSIVE ${사슬식('id = $1')}
       SELECT a.id, a.service_id, a.result FROM authoring_request a
        WHERE a.id = ${최신식('사슬')} AND a.status = 'DONE' AND a.kind <> 'MERGE' AND a.pr_url = $2
          AND NOT EXISTS (SELECT 1 FROM 사슬 s JOIN authoring_request m ON m.id = s.id WHERE m.kind = 'MERGE')`,
      [줄.request_id, 줄.pr_url],
    )
  ).rows[0];
  if (끝 !== undefined) await 테스트수정병합판정(Number(끝.id), Number(끝.service_id), Number(줄.request_id), 줄.pr_url, 끝.result, 부르기);
}

/**
 * 도는 줄마다 다음 단계를 찾아 한다. 다시 실행을 막 차지했는데 실행 번호를 못 적은 줄(그사이 admin 이 꺼짐)은 10분 뒤 끝 판정이 「기록 없음」으로 되돌린다.
 * 한 줄이 깨져도 다음 줄은 본다
 */
export async function 테스트수정점검(부르기: 부르기함수 = BTS부르기): Promise<void> {
  // 대기 줄을 먼저 묶는다 — 정각이 아니거나 열린 작성이 있으면 아무것도 안 한다 ("테스트 수정 묶음" 2)
  await 남은묶음정리(부르기);
  await 정각묶기(부르기);
  const 줄들 = await (await db()).query<{ id: string }>(
    `SELECT f.id FROM bts_test_fix f LEFT JOIN test_run r ON r.run_id = f.rerun_id
      WHERE f.state IN ('FIXING', 'WAIT_MERGE')
         OR (f.state = 'RERUNNING' AND r.status IS DISTINCT FROM 'RUNNING' AND (f.rerun_id IS NOT NULL OR f.updated_at < now() - interval '10 minutes'))
      ORDER BY f.id`,
  );
  for (const { id } of 줄들.rows) {
    try {
      const 줄 = await 줄읽기(id);
      if (줄 === undefined) continue;
      if (줄.state === 'RERUNNING') await 끝보기(줄, 부르기);
      else if (!(await 작성끝살피기(줄, 부르기)) && 줄.state === 'WAIT_MERGE') {
        await 걸기(줄, 부르기);
        await 판정다시(줄, 부르기);
      }
    } catch (err) {
      console.error(`[bts] 테스트 수정 줄 ${id} 점검이 깨졌다: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
}

/** admin 이 뜰 때 건다(app.ts 기동 경로) — 보낼줄켜기(outbox.ts)와 같은 틀 */
export function 테스트수정켜기(app: FastifyInstance): void {
  let 도는중 = false;
  const 점검 = setInterval(() => {
    if (도는중) return;
    도는중 = true;
    void 테스트수정점검()
      .catch((err: unknown) => app.log.error(`[bts] 테스트 수정 점검이 깨졌다: ${err instanceof Error ? err.message : String(err)}`))
      .finally(() => {
        도는중 = false;
      });
  }, 60_000);
  app.addHook('onClose', async () => clearInterval(점검));
}
