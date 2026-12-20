// 열린 Issue Bunker 이슈의 케이스가 실행에서 모두 Pass 하면 그 이슈에 댓글로 한 번 알린다. 닫을지는 사람이 정한다 (도메인/BTS "Pass 알림" · 결정 35)

import type { Pool } from 'pg';

import { 지금항목 } from '../execution/single.js';
import { 실행SQL, type 실행행 } from './failReport.js';
import { 보낼줄넣기 } from './outbox.js';
import { 도는상태 } from './testFixIssue.js';
import { 자동수정실행빼기 } from './testFixView.js';

async function db(): Promise<Pool> {
  const { pool } = await import('../db/index.js');
  return pool;
}

// $1 카드가 서는 실행 · $2 이번 실행 · $3 애플리케이션 · $4 대상 서버 · $5 테스트 수정이 실행 중인 상태들.
// 후보는 이번 실행에 든 케이스의 열린 이슈다. 그 이슈의 열린 짝 케이스가 모두 카드의 지금 결과에서 항목마다 Pass 해야 한다.
// 카드처럼 자동 수정으로 Pass 한 한 건 실행은 제외한다. 카드는 그 케이스를 수정 전 Fail 과 "수정 후 Pass"로 보인다
// ponytail: 마지막 줄을 읽고 넣는 사이에 같은 이슈의 다른 실행이 끝나면 알림이 둘 들어간다. 잦으면 이슈마다 잠근다
const 알릴이슈SQL = `
  WITH 지금 AS (SELECT i.tc_id, bool_and(i.status = 'PASS') AS pass FROM ${지금항목('o.run_id = $1', 자동수정실행빼기)} i GROUP BY i.tc_id),
       후보 AS (SELECT DISTINCT c.project_id, c.issue_key FROM bts_issue_case c
                 WHERE c.service_id = $3 AND c.env = $4 AND c.closed_at IS NULL
                   AND c.tc_id IN (SELECT tc_id FROM run_item WHERE run_id = $2))
  SELECT c.project_id, c.issue_key, array_agg(c.tc_id ORDER BY c.tc_id) AS tc_ids
    FROM bts_issue_case c
    JOIN 후보 USING (project_id, issue_key)
    LEFT JOIN 지금 g ON g.tc_id = c.tc_id
   WHERE c.closed_at IS NULL
   GROUP BY c.project_id, c.issue_key
  HAVING bool_and(c.service_id = $3 AND c.env = $4 AND COALESCE(g.pass, false))
     -- 수정 AI 가 맡은 이슈는 배포 뒤 다시 확인이 닫고, 테스트 수정 중인 이슈는 그 바퀴가 댓글을 단다
     AND NOT EXISTS (SELECT 1 FROM bts_claim m WHERE m.project_id = c.project_id AND m.issue_key = c.issue_key AND m.released_at IS NULL)
     AND NOT EXISTS (SELECT 1 FROM bts_test_fix f WHERE f.project_id = c.project_id AND f.issue_key = c.issue_key AND f.state = ANY($5))
     -- 이슈마다 한 번이다. 등록 · 또 Fail 댓글 · Pass 알림 가운데 마지막 줄이 Pass 알림이면 다시 알리지 않는다. 보내지 못하고 그만둔 줄은 없던 것으로 본다
     AND NOT COALESCE((SELECT o.payload ? 'passRun' FROM bts_outbox o
                        WHERE o.project_id = c.project_id AND o.issue_key = c.issue_key AND o.state <> 'GAVE_UP'
                          AND (o.kind = 'CREATE' OR (o.kind = 'COMMENT' AND (o.run_id IS NOT NULL OR o.payload ? 'passRun')))
                        ORDER BY o.id DESC LIMIT 1), false)`;

/** 넣은 알림 수. Issue Bunker 를 안 이은 프로젝트 · 시나리오 · 테스트 수정 바퀴의 다시 실행이면 0 */
export async function Pass알림넣기(runId: number): Promise<number> {
  const pool = await db();
  const 실행 = (await pool.query<실행행>(실행SQL, [runId])).rows[0];
  if (실행 === undefined) return 0;
  // 테스트 수정 바퀴의 다시 실행은 그 바퀴가 판정해 댓글을 단다(도메인/BTS "테스트 수정 바퀴" 5)
  if ((await pool.query('SELECT 1 FROM bts_test_fix WHERE rerun_id = $1 LIMIT 1', [runId])).rows.length > 0) return 0;
  // 한 건 실행은 붙는 실행(부모) 카드의 지금 결과로 본다. 화면도 그 실행 페이지에 결과를 보인다
  const 카드실행 = 실행.origin === 'SINGLE' && 실행.rerun_of !== null ? Number(실행.rerun_of) : runId;
  const 이슈들 = (
    await pool.query<{ project_id: string; issue_key: string; tc_ids: string[] }>(알릴이슈SQL, [카드실행, runId, 실행.service_id, 실행.env, 도는상태])
  ).rows;
  const 공개주소 = (process.env.PLATFORM_PUBLIC_URL ?? '').replace(/\/+$/, '');
  for (const 이슈 of 이슈들) {
    const body = [
      `Test Commander 실행 #${String(runId)} 에서 이 이슈의 케이스가 Pass 했습니다`,
      `대상 서버 ${실행.env}${실행.build_no === null ? '' : ` · 빌드 ${실행.build_no}`} · 케이스 ${이슈.tc_ids.join(' · ')}`,
      ...(공개주소 === '' ? [] : [`${공개주소}/#/runs/${String(카드실행)}`]),
      '더 확인할 것이 없으면 이 이슈를 닫아도 됩니다',
    ].join('\n');
    // run_id 를 채우면 첫 실행(first_run) · 지난 판정 · 실패 카드가 이 Pass 실행을 Fail 실행으로 읽는다. 실행 번호는 passRun 에 두고 보낼 때 제외한다
    await 보낼줄넣기({
      projectId: Number(이슈.project_id),
      kind: 'COMMENT',
      issueKey: 이슈.issue_key,
      serviceId: Number(실행.service_id),
      env: 실행.env,
      payload: { body, passRun: runId },
    });
  }
  return 이슈들.length;
}
