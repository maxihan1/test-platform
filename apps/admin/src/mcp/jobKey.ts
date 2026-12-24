// 자동 AI 의 MCP 열쇠 mcj_ — 작성 요청을 집을 때 내고, 그 줄이 RUNNING 인 동안만 그 프로젝트 조회를 연다 (도메인/BTS §3.12 「열쇠 표」 · 결정 20 · BTS-F4-02)

import { randomBytes } from 'node:crypto';

import { 작성계정이름, 작성계정인가, 토큰해시 } from '../auth/agentToken.js';
import { 사용자와해시, type 사용자 } from '../auth/store.js';
import { 일제한분 } from '../perf/ai.js';

async function db() {
  const { pool } = await import('../db/index.js');
  return pool;
}

/**
 * 받는 줄이면 새 열쇠를 내고 해시를 그 줄에 둔다. 받는 줄이 아니면 null.
 * 받는 줄은 AUTHOR · EXPLORE(BTS 연결과 상관없이 — 2026-11-02 사용자: PRD · 지도 · 실행 조회는 연결 없이도 돈다)와 BTS 를 이은 프로젝트의 NOTE · PRD_DRAFT · BUGFIX, 원본이 그 넷인 RERUN 이다.
 * 연결 없는 프로젝트의 열쇠로 부른 BTS 찾기 · 노트 읽기는 도구가 NOT_LINKED 로 막는다
 * 프로젝트는 애플리케이션 줄이면 그 애플리케이션의 것, 노트 고치기 줄(서비스 칸이 빔)이면 그 줄의 project_id 다.
 * 앞 집기의 해시는 집기(agentStore.ts)가 지운다 — 여기서 null 을 내도 옛 열쇠가 살아 있지 않다
 */
export async function 일열쇠내기(요청: { id: number; kind: string; sourceId: number | null }): Promise<string | null> {
  // 머지 · 고치기 집기마다 DB 를 한 번 더 부르지 않는다. 원본 종류와 BTS 연결은 아래 SQL 이 본다
  if (!['AUTHOR', 'NOTE', 'PRD_DRAFT', 'BUGFIX', 'EXPLORE'].includes(요청.kind) && !(요청.kind === 'RERUN' && 요청.sourceId !== null)) return null;
  const 열쇠 = `mcj_${randomBytes(32).toString('base64url')}`;
  const pool = await db();
  // 집기가 방금 RUNNING 으로 바꾼 줄이다
  const 넣음 = await pool.query(
    `UPDATE authoring_request 줄 SET mcp_key_hash = $2
       FROM (SELECT r.id,
                    CASE WHEN r.kind = 'RERUN' THEN (SELECT 원본.kind FROM authoring_request 원본 WHERE 원본.id = r.source_id) ELSE r.kind END AS 종류,
                    COALESCE(r.project_id, (SELECT s.project_id FROM service s WHERE s.id = r.service_id)) AS 프로젝트
               FROM authoring_request r WHERE r.id = $1) 본
      WHERE 줄.id = 본.id AND 줄.status = 'RUNNING'
        AND 본.종류 IN ('AUTHOR', 'NOTE', 'PRD_DRAFT', 'BUGFIX', 'EXPLORE')
        AND (본.종류 IN ('AUTHOR', 'EXPLORE') OR EXISTS (SELECT 1 FROM bts_link l WHERE l.project_id = 본.프로젝트))`,
    [요청.id, 토큰해시(열쇠)],
  );
  return 넣음.rowCount === 1 ? 열쇠 : null;
}

/**
 * QA 리포트 남은 리스크 일(perf_ai_job REPORT_RISK)을 가져갈 때 열쇠를 낸다 — 성능 AI 일 가운데 이 일만 MCP 를 연다 (도메인/리포팅 §3.17 「남은 리스크 — AI」).
 * 방금 집혀 RUNNING 인 그 종류 줄이 아니면 null
 */
export async function 리스크열쇠내기(jobId: number): Promise<string | null> {
  const 열쇠 = `mcj_${randomBytes(32).toString('base64url')}`;
  const 넣음 = await (await db()).query(
    `UPDATE perf_ai_job SET mcp_key_hash = $2 WHERE id = $1 AND kind = 'REPORT_RISK' AND status = 'RUNNING' AND claimed_at IS NOT NULL`,
    [jobId, 토큰해시(열쇠)],
  );
  return 넣음.rowCount === 1 ? 열쇠 : null;
}

/**
 * 그 열쇠로 들어온 요청의 사람 — 집은 작성 계정의 권한을 쓰되 배정을 그 줄의 프로젝트로 좁힌다.
 * 줄이 RUNNING 이 아니거나 집은 계정이 지금의 작성 계정이 아니거나 꺼졌으면 null.
 * 작성 요청 줄에 없으면 남은 리스크 일 줄을 본다 — 성능 AI 일은 집은 계정 칸이 없고 집기를 작성 계정만 하니 지금의 작성 계정이다
 */
export async function 일열쇠사람(열쇠: string): Promise<사용자 | null> {
  const pool = await db();
  // 노트 고치기 줄은 서비스 칸이 비고 프로젝트 칸이 찬다
  const r = await pool.query<{ claimed_by: string | null; project_id: string | null }>(
    `SELECT 줄.claimed_by, COALESCE(줄.project_id, s.project_id) AS project_id FROM authoring_request 줄 LEFT JOIN service s ON s.id = 줄.service_id
      WHERE 줄.mcp_key_hash = $1 AND 줄.status = 'RUNNING'
     UNION ALL
     SELECT $2::text, s.project_id FROM perf_ai_job j JOIN service s ON s.id = j.service_id
      WHERE j.mcp_key_hash = $1 AND j.kind = 'REPORT_RISK' AND j.status = 'RUNNING' AND j.claimed_at > now() - make_interval(mins => $3)`,
    // 집은 계정 칸이 없어 지금의 작성 계정으로 본다 — 계정을 바꾸면 도는 일의 열쇠가 새 계정으로 넘어가니 집은 뒤 일 제한 시간까지만 산다
    [토큰해시(열쇠), 작성계정이름(), 일제한분],
  );
  const 행 = r.rows[0];
  if (행 === undefined || 행.claimed_by === null || 행.project_id === null || !작성계정인가(행.claimed_by)) return null;
  const 찾은것 = await 사용자와해시(행.claimed_by);
  if (찾은것 === null) return null;
  const projectId = Number(행.project_id);
  return { ...찾은것.user, mustChangePassword: false, services: 찾은것.user.services.filter((s) => s.projectId === projectId) };
}
