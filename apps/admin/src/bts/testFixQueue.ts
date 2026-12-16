// 테스트 수정 대기열에 넣기 — [테스트 수정] · 닫기 사유 [화면이 맞음] · [테스트 문제]가 작성을 바로 세우지 않고 케이스마다 QUEUED 줄을 둔다 (도메인/BTS §3.12 "테스트 수정 묶음" 1 · 8)
// 알림 수신(testFix.ts) · 닫기 사유(close.ts) · 정각 묶기(testFixBatch.ts)가 같이 쓴다 — 서로 가져오기 고리가 생기지 않게 따로 둔다

import type { Pool, PoolClient } from 'pg';

import { 보낼줄넣기 } from './outbox.js';
import { 도는상태 } from './testFixIssue.js';

async function db(): Promise<Pool> {
  const { pool } = await import('../db/index.js');
  return pool;
}

type 질의 = Pick<PoolClient, 'query'>;

/** 같은 글이 그 이슈에 이미 들어갔으면 다시 안 넣는다 — 재기동 뒤 같은 알림이 와도 댓글이 겹치지 않게 */
export async function 댓글한번(projectId: number, issueKey: string, body: string): Promise<void> {
  const 있음 = await (await db()).query(`SELECT 1 FROM bts_outbox WHERE project_id = $1 AND kind = 'COMMENT' AND issue_key = $2 AND payload->>'body' = $3`, [projectId, issueKey, body]);
  if ((있음.rowCount ?? 0) === 0) await 보낼줄넣기({ projectId, kind: 'COMMENT', issueKey, payload: { body } });
}

/**
 * 그 케이스가 실제로 실패한 실행 — 처음 올린 실행이 실패를 담았으면 그것, 아니면 거기 붙은 한 건 실행 가운데 실패한 가장 늦은 것.
 * 한 건 실행으로 올린 이슈는 짝 줄이 부모 실행을 가리키고 부모에서는 통과했을 수 있다(failReport.ts "카드가 부모 자리에 선다")
 */
export async function 실패한실행(손: 질의, 첫실행: number, tcId: string): Promise<number | null> {
  const r = await 손.query<{ run_id: string }>(
    `SELECT r.run_id FROM test_run r
      WHERE (r.run_id = $1 OR (r.rerun_of = $1 AND r.origin = 'SINGLE'))
        AND EXISTS (SELECT 1 FROM run_item i WHERE i.run_id = r.run_id AND i.tc_id = $2 AND i.status = 'FAIL')
      ORDER BY r.run_id = $1 DESC, r.run_id DESC LIMIT 1`,
    [첫실행, tcId],
  );
  return r.rows[0] === undefined ? null : Number(r.rows[0].run_id);
}

/** 대기열 댓글 — 다음 정각은 한국 시각이다. 이슈를 옮기거나 닫은 사람이 언제 시작하는지 알게 ("테스트 수정 묶음" 1) */
export function 대기열글(지금 = new Date()): string {
  const 다음 = new Date((Math.floor(지금.getTime() / 3_600_000) + 1) * 3_600_000);
  const 시 = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Seoul', hour: '2-digit', hourCycle: 'h23' }).format(다음);
  return `대기열에 넣었어요. 다음 정각(${시}:00)에 수정을 시작해요. 앞 수정이 아직 반영 전이면 반영된 뒤 정각에 시작해요. 그 전까지 남긴 댓글을 참고해요`;
}

export const 막맡음 = '같은 테스트를 다른 알림이 막 맡았다';

export interface 짝줄 {
  tc_id: string;
  env: string;
  first_run: string | null;
}

/**
 * 짝 줄마다 QUEUED 줄을 넣는다. 같은 테스트 · 대상 서버에 실행 중인 줄이 있으면 넣지 않고, 다른 이슈의 줄이면 그 이슈 키를 돌려준다.
 * 처음 실패한 실행이 지워졌거나 실패 기록이 없으면 기록만에 까닭을 남긴다 — 묶어도 고칠 실행이 없다
 */
export async function 대기열넣기(
  손: 질의,
  projectId: number,
  issueKey: string,
  서비스: number,
  짝들: 짝줄[],
  옮긴: { id: string | null; 이름: string | null },
  기록만: string[],
): Promise<{ 넣음: number; 다른이슈: string[] }> {
  let 넣음 = 0;
  const 다른이슈: string[] = [];
  for (const x of 짝들) {
    const 도는 = (
      await 손.query<{ issue_key: string | null }>('SELECT issue_key FROM bts_test_fix WHERE service_id = $1 AND tc_id = $2 AND env = $3 AND state = ANY($4)', [서비스, x.tc_id, x.env, 도는상태])
    ).rows[0];
    if (도는 !== undefined) {
      if (도는.issue_key !== null && 도는.issue_key !== issueKey) 다른이슈.push(도는.issue_key);
      continue;
    }
    if (x.first_run === null || (await 실패한실행(손, Number(x.first_run), x.tc_id)) === null) {
      기록만.push(`${x.tc_id} — ${x.first_run === null ? '처음 실패한 실행이 없다(삭제됐거나 작성 결과로 등록해 아직 정식 실행 Fail 이 없다)' : '처음 등록한 실행에 그 케이스의 실패가 없다'}`);
      continue;
    }
    const 줄 = await 손.query(
      `INSERT INTO bts_test_fix (project_id, issue_key, service_id, tc_id, env, failed_run, moved_by, moved_by_id, state)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'QUEUED') ON CONFLICT DO NOTHING`,
      [projectId, issueKey, 서비스, x.tc_id, x.env, x.first_run, 옮긴.이름, 옮긴.id],
    );
    // 앞 SELECT 와 사이에 다른 알림이 같은 테스트를 막 맡았다 — 고유 색인이 막았다
    if (줄.rowCount === 1) 넣음++;
    else 기록만.push(`${x.tc_id} — ${막맡음}`);
  }
  return { 넣음, 다른이슈: [...new Set(다른이슈)] };
}
