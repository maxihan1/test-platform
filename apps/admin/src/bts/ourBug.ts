// QA Hub 가 결함으로 올린 이슈인지 가린다. 배포 맡기(deployFlow.ts)와 노트 사건(inbound.ts)이 같이 쓴다 (도메인/BTS §3.12 "버그인지 가르기")

import type { Pool, PoolClient } from 'pg';

/**
 * 이 키들 가운데 QA Hub 가 결함으로 올린 이슈. 등록할 때 유형을 싣지 않아 Issue Bunker 의 유형으로는 알 수 없다.
 * 값은 딸린 케이스가 있나다. 실패로 올린 이슈(bts_issue_case, 닫힌 짝도 센다)는 참, 탐색에서 [결함 확정]한 이슈는 케이스가 없어 거짓이다.
 * ponytail: 탐색 이슈의 프로젝트는 애플리케이션의 지금 프로젝트로 본다. 등록한 뒤 애플리케이션을 다른 프로젝트로 이동하면 이전 프로젝트에서는 결함으로 보지 않는다. 잦으면 등록 줄(bts_outbox.project_id)로 본다
 */
export async function 올린결함(손: Pool | PoolClient, projectId: number, keys: string[]): Promise<Map<string, boolean>> {
  const r = await 손.query<{ issue_key: string; 딸린: boolean }>(
    `SELECT issue_key, bool_or(딸린) AS "딸린"
       FROM (SELECT issue_key, true AS 딸린 FROM bts_issue_case WHERE project_id = $1 AND issue_key = ANY($2)
             UNION ALL
             SELECT f.issue_key, false
               FROM explore_finding f
               JOIN explore_run_goal g ON g.id = f.run_goal_id
               JOIN authoring_request r ON r.id = g.request_id
               JOIN service s ON s.id = r.service_id
              WHERE s.project_id = $1 AND f.issue_key = ANY($2)) 올린것
      GROUP BY issue_key`,
    [projectId, keys],
  );
  return new Map(r.rows.map((x) => [x.issue_key, x.딸린]));
}
