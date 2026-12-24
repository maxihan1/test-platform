// 탐색이 닫힐 때의 정리. 에이전트의 finish(authoring/agentRoutes.ts)와 중단 통로(runs.ts)가 같은 함수를 부른다 (도메인/탐색적테스트 §3.18 "중단과 정리")

import type { PoolClient } from 'pg';

import { 탐색끝났다고알림 } from '../authoring/notify.js';
import { PC화면을단다 } from '../execution/pcScreen.js';

/** 실시간 화면 자리의 키. 탐색 하나는 PC 를 한 번에 한 대만 할당한다 */
export const 탐색화면키 = (id: number): string => `explore:${String(id)}`;

/** 열려 있는 실시간 화면을 모두 끊는다. PC 를 반납하면 바로 다른 실행이 할당해서, 늦으면 그 실행의 화면이 이어서 보인다 */
export const 탐색화면끊기 = (id: number): void => PC화면을단다(탐색화면키(id), undefined);

/**
 * 닫은 요청의 목표 · 결함 의심 · 목표 목록을 정리한다. 요청을 닫은 UPDATE 와 같은 트랜잭션(`손`)이어야 한다.
 * 따로 하면 닫히기만 하고 정리가 빠진 탐색이 남는다. 이유는 방금 닫은 요청의 상태에서 읽는다
 */
export async function 탐색정리(손: PoolClient, id: number): Promise<void> {
  // 이유가 비어 있는 것만 채운다. 에이전트가 적은 이유(NO_PC 처럼 서버가 모르는 것)는 그대로 둔다
  await 손.query(
    `UPDATE explore_run_goal g
        SET status = CASE WHEN g.status IN ('EXPLORING', 'CHECKING') THEN 'DONE' WHEN g.status = 'WAITING' THEN 'SKIPPED' ELSE g.status END,
            finished_at = CASE WHEN g.status IN ('EXPLORING', 'CHECKING') THEN now() ELSE g.finished_at END,
            end_reason = COALESCE(g.end_reason, CASE WHEN a.status <> 'STOPPED' THEN 'ERROR' WHEN a.stop_reason = 'LIMIT' THEN 'LIMIT' ELSE 'STOPPED' END),
            device_held = false
       FROM authoring_request a WHERE a.id = $1 AND g.request_id = a.id`,
    [id],
  );
  // 이유 없이 두면 [재현 안 됨] 목록에서 왜 확인하지 못했는지 알 수 없다
  await 손.query(
    `UPDATE explore_finding f
        SET repro = 'NOT_CHECKED',
            repro_detail = f.repro_detail || jsonb_build_object('why', COALESCE(f.repro_detail->>'why', '재현 확인을 마치기 전에 탐색이 종료되었습니다'))
       FROM explore_run_goal g WHERE g.request_id = $1 AND f.run_goal_id = g.id AND f.repro = 'WAITING'`,
    [id],
  );
  // 다 해 본 목표만 목록에서 삭제한다. 도중에 끊긴 목표는 남아서 다시 선택할 수 있다
  await 손.query(
    `DELETE FROM explore_goal WHERE id IN (SELECT goal_id FROM explore_run_goal WHERE request_id = $1 AND end_reason IN ('AI', 'NO_PROGRESS', 'TIME'))`,
    [id],
  );
}

/** 탐색이 닫힌 것이 저장된 뒤에 할 일. finish 와 바로 닫은 중단이 한 번씩 부른다. Slack 은 기다리지 않는다 */
export function 탐색닫힌뒤(id: number): void {
  탐색화면끊기(id);
  탐색끝났다고알림(id);
}
