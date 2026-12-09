// 배포 신호가 거는 실행과 결함 재검증. 맡는 결함 이슈의 딸린 케이스만(프로시저 안 케이스는 그 프로시저째), 결함 이슈가 없으면 스모크만 (도메인/BTS §3.12 "새 기능 바퀴" 3 · 5)
// 배포마다 애플리케이션 전체(스모크 → 회귀)를 걸어 딸린 케이스 결과가 1시간 넘게 밀렸다(2026-12-09 MDQ-33 · 실행 #21275~#21279 약 2,800건)

import type { Pool, PoolClient } from 'pg';

import { 사용자와해시 } from '../auth/store.js';
import { 오래된빌드치우기, 최신빌드 } from '../execution/buildFile.js';
import { 분배를맡긴다, 빌드실행을건다, 콘솔 } from '../execution/buildRun.js';
import { 정기실행을만든다 } from '../execution/scheduled.js';

import type { 배포사람, 배포할앱 } from './deployFlow.js';

async function db(): Promise<Pool> {
  const { pool } = await import('../db/index.js');
  return pool;
}

const 글 = (err: unknown): string => (err instanceof Error ? err.message : String(err));

/** 웹 · API 는 배포 빌드 번호로 빌드 줄을 세운다(CI 토큰이 같은 번호를 먼저 올렸으면 그 줄 · §7 배포 신호 200). 앱 · 게임은 고른 최신 빌드다 */
export async function 빌드줄(앱: 배포할앱, 사람: 배포사람): Promise<number> {
  if (앱.buildId !== null) return 앱.buildId;
  const r = await (await db()).query<{ id: string }>(
    `INSERT INTO app_build (service_id, env, build_no, uploaded_by) VALUES ($1, $2, $3, $4)
     ON CONFLICT (service_id, env, platform, build_no) DO UPDATE SET build_no = EXCLUDED.build_no RETURNING id`,
    [앱.serviceId, 앱.env, 앱.buildNo, 사람.username],
  );
  return Number(r.rows[0]!.id);
}

/** 결함 이슈가 없는 배포는 애플리케이션마다 스모크만 건다. 스모크 케이스가 없으면 아무것도 안 건다 */
export async function 스모크걸기(앱: 배포할앱, 사람: 배포사람): Promise<number[]> {
  const buildId = await 빌드줄(앱, 사람);
  if (앱.buildId === null) {
    // CI 가 그 빌드로 이미 실행을 걸었으면 그 첫 실행(스모크, 없으면 회귀)을 이 배포의 실행으로 센다. 같은 빌드를 두 번 돌리지 않게
    const 걸린 = await (await db()).query<{ run_id: string }>(
      `SELECT run_id FROM test_run WHERE build_id = $1 AND origin = 'BUILD'
          AND build_stage = (SELECT CASE WHEN bool_or(build_stage = 'SMOKE') THEN 'SMOKE' ELSE 'FULL' END FROM test_run WHERE build_id = $1 AND origin = 'BUILD')`,
      [buildId],
    );
    if (걸린.rows.length > 0) return 걸린.rows.map((x) => Number(x.run_id));
  }
  const runIds = await 빌드실행을건다({ id: buildId, serviceId: 앱.serviceId, prefix: 앱.prefix, env: 앱.env, buildNo: 앱.buildNo, ...사람 }, 콘솔, true);
  await 오래된빌드치우기(앱.serviceId, 앱.env).catch((err: unknown) => console.error(`[bts] ${앱.prefix} ${앱.env} 의 오래된 빌드를 못 치웠다: ${글(err)}`));
  return runIds;
}

/**
 * 결함 이슈 키들의 열린 짝 가운데 이 배포 대상(애플리케이션 · 대상 서버)에 든 케이스. 애플리케이션 번호마다 모은다.
 * 다른 대상 서버에서 깨진 케이스는 뺀다. 그 서버에서 통과해야 고친 것이다(버그재검증과 같다)
 */
export async function 딸린케이스(projectId: number, keys: string[], 앱들: 배포할앱[]): Promise<Map<number, string[]>> {
  const r = await (await db()).query<{ service_id: string; env: string; tc_ids: string[] }>(
    `SELECT service_id, env, array_agg(DISTINCT tc_id ORDER BY tc_id) AS tc_ids FROM bts_issue_case
      WHERE project_id = $1 AND issue_key = ANY($2) AND closed_at IS NULL GROUP BY service_id, env`,
    [projectId, keys],
  );
  const 케이스 = new Map<number, string[]>();
  for (const 줄 of r.rows) {
    const 앱 = 앱들.find((a) => a.serviceId === Number(줄.service_id) && a.env === 줄.env);
    if (앱 !== undefined) 케이스.set(앱.serviceId, 줄.tc_ids);
  }
  return 케이스;
}

/**
 * 딸린 케이스가 있는 애플리케이션에만 실행을 건다. 재검증 단계(RECHECK)로 적어 스모크 판정 · 이전 실행 고르기에 안 섞이고, 제목은 "빌드 N · <케이스>"다.
 * 못 만든 종류는 정기실행을만든다 가 로그에 남기고 나머지는 돈다(정기 실행 · 회귀와 같다)
 */
export async function 딸린실행걸기(앱들: 배포할앱[], 케이스: Map<number, string[]>, 사람: 배포사람): Promise<number[]> {
  const runIds: number[] = [];
  for (const 앱 of 앱들) {
    const tcIds = 케이스.get(앱.serviceId);
    if (tcIds === undefined) continue;
    const id = await 빌드줄(앱, 사람);
    const 만든 = 분배를맡긴다(await 정기실행을만든다(앱.prefix, 앱.env, 콘솔, { id, buildNo: 앱.buildNo, stage: 'RECHECK', tcIds, ...사람 }), 앱.buildNo, 콘솔);
    runIds.push(...만든.runIds);
    await 오래된빌드치우기(앱.serviceId, 앱.env).catch((err: unknown) => console.error(`[bts] ${앱.prefix} ${앱.env} 의 오래된 빌드를 못 치웠다: ${글(err)}`));
  }
  return runIds;
}

/**
 * 배포 신호 때 고른 대상을 다시 짓는다. 스모크 뒤 · 늦게 맡은 결함 이슈의 딸린 케이스를 걸 때 쓴다.
 * 대상 서버는 이 배포가 그 애플리케이션에 건 실행의 서버, 없으면 실서비스 아닌 줄 하나다(PRD 초안과 같다 · draft.ts 초안세우기)
 */
async function 배포대상(deployId: number): Promise<{ 앱들: 배포할앱[]; 사람: 배포사람 }> {
  const pool = await db();
  const 줄 = (await pool.query<{ service_id: string; prefix: string; kind: string; build_no: string; updated_by: string; env: string | null }>(
    `SELECT s.id AS service_id, s.prefix, s.kind, d.build_no, l.updated_by,
            COALESCE((SELECT t.env FROM test_run t WHERE t.run_id = ANY(d.run_ids) AND t.service_id = s.id ORDER BY t.run_id LIMIT 1),
                     (SELECT min(e.env) FROM service_env e WHERE e.service_id = s.id AND NOT e.is_prod HAVING count(*) = 1)) AS env
       FROM bts_deploy d JOIN bts_link l ON l.project_id = d.project_id JOIN service s ON s.id = ANY(d.service_ids)
      WHERE d.id = $1 ORDER BY s.id`,
    [deployId],
  )).rows;
  const 앱들: 배포할앱[] = [];
  for (const 앱 of 줄) {
    // ponytail: env 를 이름으로 받았고 실서비스 아닌 줄이 여럿인데 이 배포가 그 애플리케이션에 건 실행이 없으면 대상 서버를 모른다. 서버 기록만 남긴다. 잦으면 bts_deploy 에 env 를 적는다
    if (앱.env === null) {
      console.error(`[bts] 배포 ${String(deployId)} 의 ${앱.prefix} 대상 서버를 몰라 딸린 케이스를 걸지 않는다`);
      continue;
    }
    const 기본 = { serviceId: Number(앱.service_id), prefix: 앱.prefix, env: 앱.env };
    if (앱.kind === 'APP' || 앱.kind === 'GAME') {
      const 빌드 = await 최신빌드(pool, 기본.serviceId, 앱.env);
      if (빌드 !== null) 앱들.push({ ...기본, buildId: 빌드.id, buildNo: 빌드.buildNo });
    } else {
      앱들.push({ ...기본, buildId: null, buildNo: 앱.build_no });
    }
  }
  const username = 줄[0]?.updated_by ?? '';
  const 주인 = username === '' ? null : await 사용자와해시(username);
  return { 앱들, 사람: { username, displayName: `Issue Bunker · ${주인?.user.displayName ?? username}` } };
}

/** 맡기가 새로 맡은 결함 이슈의 딸린 케이스를 건다. 만든 실행은 배포의 run_ids 에 더한다. QA 리포트가 실행으로 배포를 찾는다(리포팅 "제품") */
export async function 맡은결함실행(deployId: number, projectId: number, keys: string[]): Promise<void> {
  if (keys.length === 0) return;
  const { 앱들, 사람 } = await 배포대상(deployId);
  const runIds = await 딸린실행걸기(앱들, await 딸린케이스(projectId, keys, 앱들), 사람);
  if (runIds.length > 0) await (await db()).query('UPDATE bts_deploy SET run_ids = run_ids || $2::bigint[] WHERE id = $1', [deployId, runIds]);
}

/**
 * 맡은 버그의 딸린 케이스가 이번 실행에서 다 통과했으면 「재검증 통과」 댓글과 함께 닫는다(새 기능 바퀴 5).
 * 딸린 케이스 실행은 배포가 건다(deployRecheck.ts). 그 밖에 맡은 배포 뒤의 어느 실행이든 센다.
 * 맡은 배포 뒤에 선 실행 · 깨진 대상 서버와 같은 서버만 센다 — qa 에서 깨진 것은 qa 에서 다시 통과해야 고친 것이다.
 * 딸린 케이스가 여러 애플리케이션에 걸치면 케이스마다 그 마지막 실행을 본다 — 실행 하나는 애플리케이션 하나라 이번 실행만 보면 영영 못 닫는다
 */
export async function 버그재검증(runId: number): Promise<string[]> {
  const pool = await db();
  const 통과 = await pool.query<{ claim_id: string; project_id: string; issue_key: string; build_no: string; closed: string | null }>(
    `SELECT c.id AS claim_id, c.project_id, c.issue_key, d.build_no, l.status_map->>'CLOSED' AS closed
       FROM test_run t
       JOIN service s ON s.id = t.service_id
       JOIN bts_link l ON l.project_id = s.project_id
       JOIN bts_claim c ON c.project_id = s.project_id AND c.released_at IS NULL AND c.issue_type = 'BUG'
       JOIN bts_deploy d ON d.id = c.deploy_id AND t.started_at >= d.created_at
      WHERE t.run_id = $1 AND t.status = 'FINISHED'
        -- 이번 실행이 그 버그의 딸린 케이스를 하나라도 돌렸다
        AND EXISTS (
          SELECT 1 FROM bts_issue_case k
           WHERE k.project_id = c.project_id AND k.issue_key = c.issue_key AND k.closed_at IS NULL AND k.service_id = t.service_id AND k.env = t.env
             AND EXISTS (SELECT 1 FROM run_item i WHERE i.run_id = t.run_id AND i.tc_id = k.tc_id))
        -- 딸린 케이스마다(다른 애플리케이션 · 대상 서버 것도) 맡은 배포 뒤 그 케이스를 돌린 마지막 실행에서 다 통과했다
        AND NOT EXISTS (
          SELECT 1 FROM bts_issue_case k
           WHERE k.project_id = c.project_id AND k.issue_key = c.issue_key AND k.closed_at IS NULL
             AND NOT EXISTS (
               SELECT 1 FROM (
                 SELECT r.run_id FROM test_run r
                  WHERE r.service_id = k.service_id AND r.env = k.env AND r.status = 'FINISHED' AND r.started_at >= d.created_at
                    AND EXISTS (SELECT 1 FROM run_item i WHERE i.run_id = r.run_id AND i.tc_id = k.tc_id)
                  ORDER BY r.finished_at DESC NULLS LAST, r.run_id DESC LIMIT 1
               ) 마지막
                WHERE NOT EXISTS (SELECT 1 FROM run_item i WHERE i.run_id = 마지막.run_id AND i.tc_id = k.tc_id AND i.status <> 'PASS')))`,
    [runId],
  );
  const 닫음: string[] = [];
  for (const 줄 of 통과.rows) {
    if (줄.closed === null || 줄.closed === '') continue;
    const 손 = await pool.connect();
    try {
      await 손.query('BEGIN');
      if (await 닫기적기(손, 줄, runId)) 닫음.push(줄.issue_key);
      await 손.query('COMMIT');
    } catch (err) {
      await 손.query('ROLLBACK');
      throw new Error(`${줄.issue_key} 재검증 통과를 적지 못했다: ${글(err)}`);
    } finally {
      손.release();
    }
  }
  return 닫음;
}

/** 맡음을 놓은 쪽만 닫는다 — 실행 둘이 같이 끝나 댓글이 두 번 가지 않게. 닫힘은 BTS 해결 상태 짝이 없는 FIXED 다 */
async function 닫기적기(손: PoolClient, 줄: { claim_id: string; project_id: string; issue_key: string; build_no: string; closed: string | null }, runId: number): Promise<boolean> {
  const 놓음 = await 손.query('UPDATE bts_claim SET released_at = now() WHERE id = $1 AND released_at IS NULL', [줄.claim_id]);
  if (놓음.rowCount !== 1) return false;
  await 손.query("UPDATE bts_issue_case SET closed_at = now(), resolution = 'FIXED' WHERE project_id = $1 AND issue_key = $2 AND closed_at IS NULL", [
    줄.project_id,
    줄.issue_key,
  ]);
  await 손.query(
    `INSERT INTO bts_outbox (project_id, kind, issue_key, run_id, payload) VALUES ($1, 'TRANSITION', $2, $3, $4)`,
    [줄.project_id, 줄.issue_key, runId, JSON.stringify({ toStatusKey: 줄.closed, comment: `재검증 통과 — 빌드 ${줄.build_no}\nTest Commander 실행 ${String(runId)} 에서 딸린 테스트가 모두 통과했습니다` })],
  );
  return true;
}
