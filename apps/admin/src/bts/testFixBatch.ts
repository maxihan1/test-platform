// 테스트 수정 정각 묶기 — 60초 점검이 애플리케이션마다 대기 줄을 보고, 정각이 지났고 열린 작성이 없으면 대기 줄 전부를 작성 하나로 묶는다 (도메인/BTS §3.12 "테스트 수정 묶음" 2 · 3)
// 묶을 때 이슈마다 다시 읽어 줄의 종류(테스트 수정 · 화면이 맞음 · 테스트 문제)와 수정 자료(사람 댓글이 맨 앞)를 정한다

import type { Pool, PoolClient } from 'pg';

import { 사슬식 } from '../authoring/chainSql.js';
import { 열린작성 } from '../authoring/openRoots.js';
import { 줄세우기 } from '../authoring/store.js';
import { 잠그고, 지금판 } from '../prd/store.js';
import { BTS부르기, type 부르기함수 } from './client.js';
import { 이슈글읽기 } from './close.js';
import { 게임수정요청자, type 조작실패 } from './gameFixShared.js';
import { 봇번호 } from './testFix.js';
import { 다시받을, 이슈종류, type 줄종류 } from './testFixIssue.js';
import { 실패한실행 } from './testFixQueue.js';

async function db(): Promise<Pool> {
  const { pool } = await import('../db/index.js');
  return pool;
}

const 한시간 = 3_600_000;

// 애플리케이션마다 Issue Bunker 에 못 닿은 마지막 정각 — 다음 정각까지 다시 안 읽는다. 재기동하면 잊어 같은 정각에 한 번 더 읽을 뿐이라 표에 두지 않는다
const 시도한정각 = new Map<number, number>();

/** 테스트 — 메모리를 비운다 */
export function 시도기억비우기(): void {
  시도한정각.clear();
}

interface 대기줄 {
  id: string;
  project_id: string;
  issue_key: string | null;
  tc_id: string;
  env: string;
  failed_run: string | null;
  failure: 조작실패 | null;
  held: string[];
  reason: string | null;
  base_url: string | null;
  bot_username: string | null;
  status_map: Record<string, string> | null;
  resolution_map: Record<string, string> | null;
}

/** 그 애플리케이션의 앞 테스트 수정 작성이 종료된 시각 — 반영 끝 · 삭제 가운데 늦은 것. 앞 작성이 없으면 null */
async function 앞끝(서비스: number): Promise<Date | null> {
  const pool = await db();
  const 뿌리 = (await pool.query<{ id: string | null }>('SELECT max(request_id) AS id FROM bts_test_fix WHERE service_id = $1', [서비스])).rows[0]?.id ?? null;
  if (뿌리 === null) return null;
  const r = await pool.query<{ end: Date | null }>(
    `WITH RECURSIVE ${사슬식('id = $1')}
     SELECT GREATEST((SELECT discarded_at FROM authoring_request WHERE id = $1), max(a.finished_at)) AS end FROM 사슬 s JOIN authoring_request a ON a.id = s.id`,
    [뿌리],
  );
  return r.rows[0]?.end ?? null;
}

/** 그 케이스가 커버하는 현재 버전 요구사항 번호 — 화면이 맞음 · 댓글로 기획서를 수정할 때 쓴다(prd/screenRight.ts 화면이맞음채우기와 같은 계산) */
async function 덮는요구들(서비스: number, tcIds: string[]): Promise<Map<string, string[]>> {
  const [판, 지도] = await Promise.all([지금판(서비스), (await db()).query<{ tc_id: string; req_id: string }>('SELECT DISTINCT tc_id, req_id FROM req_case WHERE service_id = $1 AND tc_id = ANY($2)', [서비스, tcIds])]);
  const 번호들 = (판?.items ?? []).map((x) => x.reqId);
  return new Map(tcIds.map((t) => [t, 번호들.filter((n) => 지도.rows.some((x) => x.tc_id === t && x.req_id === n))]));
}

/**
 * 줄마다 앞 묶음이 남긴 글(prior) — 다시 넣은 줄(held 에 EXPECTED_CHANGED)은 그 줄의 수정 내용(없으면 싣지 않는다), 새 줄은 같은 케이스 · 대상 서버에서 가장 최근에 FAILED 로 종료된 줄의 까닭이다.
 * 다시 넣은 줄에 앞 Fail 이유를 대신 실으면 자식이 그 글을 앞 수정 내용으로 읽고 같은 방향으로 다시 수정한다
 * 자식이 같은 시도를 되풀이하지 않게 넘긴다 (도메인/BTS §3.12 "테스트 수정 묶음" 2)
 */
async function 앞묶음글들(손: PoolClient, 서비스: number, 줄들: readonly 대기줄[]): Promise<Map<string, string>> {
  const 끝난 = (
    await 손.query<{ tc_id: string; env: string; reason: string | null }>(
      `SELECT DISTINCT ON (tc_id, env) tc_id, env, reason FROM bts_test_fix
        WHERE service_id = $1 AND state = 'FAILED' AND tc_id = ANY($2) ORDER BY tc_id, env, updated_at DESC, id DESC`,
      [서비스, 줄들.map((x) => x.tc_id)],
    )
  ).rows;
  const 글 = (x: 대기줄): string => (x.held.includes('EXPECTED_CHANGED') ? (x.reason ?? '') : (끝난.find((r) => r.tc_id === x.tc_id && r.env === x.env)?.reason ?? ''));
  return new Map(줄들.flatMap((x) => (글(x) === '' ? [] : [[x.id, 글(x).slice(0, 300)] as const])));
}

type 이슈읽음 = { 키: string; from: 줄종류; note: string } | { 키: string; 그만: string };

/** 이슈마다 다시 읽는다 — Issue Bunker 가 바쁘면 던진다(이번 정각은 묶지 않는다). 권한 · 없음은 그 이슈만 그만둔다 */
async function 이슈들읽기(첫: 대기줄, 키들: string[], 부르기: 부르기함수): Promise<이슈읽음[]> {
  // 연결을 끊었으면 다시 읽을 곳이 없다 — 대기 줄이 영영 남지 않게 그만둔다
  if (첫.base_url === null) return 키들.map((키) => ({ 키, 그만: 'Issue Bunker 연결을 읽지 못했어요' }));
  const 자리 = { baseUrl: 첫.base_url, 봇: 첫.bot_username ?? '' };
  const 나 = await 봇번호(자리, 부르기);
  const 읽음: 이슈읽음[] = [];
  for (const 키 of 키들) {
    const r = await 부르기(자리, 'GET', `/api/v1/issues/${encodeURIComponent(키)}`);
    if (다시받을(r.status)) throw new Error(`Issue Bunker 이슈 ${키} 를 못 읽었다 (${String(r.status)})`);
    if (r.status !== 200) {
      읽음.push({ 키, 그만: `Issue Bunker 이슈를 읽지 못했어요 (${String(r.status)})` });
      continue;
    }
    const d = (r.json as { data?: { currentStateKey?: unknown; resolution?: { name?: unknown } | null } } | null)?.data;
    const from = 이슈종류(첫, d?.currentStateKey, d?.resolution?.name);
    읽음.push(from === null ? { 키, 그만: '사람이 이슈를 옮겼어요' } : { 키, from, note: await 이슈글읽기(자리, 키, 부르기, 나) });
  }
  return 읽음;
}

/**
 * 그 애플리케이션의 대기 줄을 작성 하나로 묶는다 — 세운 요청 번호, 아니면 null.
 * 열린 작성이 없고, 지금 정각이 가장 이른 대기 줄과 앞 테스트 수정 작성의 종료보다 늦을 때만. 대상 서버가 여럿이면 가장 이른 줄의 대상 서버만 묶는다.
 * 대기열에 다시 넣은 줄(held 에 EXPECTED_CHANGED)이 있으면 그 줄만 묶는다
 */
async function 묶기(서비스: number, 정각: Date, 부르기: 부르기함수): Promise<number | null> {
  if (시도한정각.get(서비스) === 정각.getTime()) return null;
  if ((await 열린작성(서비스)).length > 0) return null;
  const 끝 = await 앞끝(서비스);
  if (끝 !== null && 끝 >= 정각) return null;
  const pool = await db();
  const 모두 = (
    await pool.query<대기줄>(
      `SELECT f.id, f.project_id, f.issue_key, f.tc_id, f.env, f.failed_run, f.failure, f.held, f.reason, l.base_url, l.bot_username, l.status_map, l.resolution_map
         FROM bts_test_fix f LEFT JOIN bts_link l ON l.project_id = f.project_id
        WHERE f.service_id = $1 AND f.state = 'QUEUED' ORDER BY f.created_at, f.id`,
      [서비스],
    )
  ).rows;
  // 앞 묶음이 기대 결과 변경 때문에 대기열에 다시 넣은 줄이 있으면 그 줄만 묶는다. 사람이 반영할 PR 이라 personMerge 를 실어 다시 나누지 않게 한다 ("테스트 수정 묶음" 2 · 6)
  const 다시넣은 = 모두.filter((x) => x.held.includes('EXPECTED_CHANGED'));
  const 고를 = 다시넣은.length > 0 ? 다시넣은 : 모두;
  const 첫 = 고를[0];
  if (첫 === undefined) return null;
  const 줄들 = 고를.filter((x) => x.env === 첫.env);
  // 한 애플리케이션의 대기 줄은 한 종류다 — 게임 자동 수정은 Issue Bunker 를 잇지 않은 프로젝트에만 선다
  const 게임 = 첫.issue_key === null;
  const 키들 = [...new Set(줄들.flatMap((x) => (x.issue_key === null ? [] : [x.issue_key])))];
  let 읽음: 이슈읽음[] = [];
  try {
    if (!게임) 읽음 = await 이슈들읽기(첫, 키들, 부르기);
  } catch (err) {
    // 못 닿았을 때만 기억한다 — 읽은 뒤 열린 작성에 막힌 것은 다음 60초 점검에서 다시 본다
    시도한정각.set(서비스, 정각.getTime());
    throw err;
  }
  const 요구 = 게임 ? new Map<string, string[]>() : await 덮는요구들(서비스, [...new Set(줄들.map((x) => x.tc_id))]);
  return 잠그고(서비스, async (손) => {
    if ((await 열린작성(서비스, 손)).length > 0) return null;
    // 읽는 사이에 떠남 알림이 그만둔 줄은 뺀다
    const 아직 = new Set(
      (await 손.query<{ id: string }>(`SELECT id FROM bts_test_fix WHERE id = ANY($1::bigint[]) AND state = 'QUEUED' FOR UPDATE`, [줄들.map((x) => x.id)])).rows.map((r) => r.id),
    );
    const 끝내기 = (id: string, 까닭: string) =>
      손.query(`UPDATE bts_test_fix SET state = 'GAVE_UP', reason = $2, updated_at = now() WHERE id = $1 AND state = 'QUEUED'`, [id, 까닭]);
    const 묶을: { 줄: 대기줄; runId: number }[] = [];
    for (const x of 줄들.filter((y) => 아직.has(y.id))) {
      const 이슈 = 읽음.find((i) => i.키 === x.issue_key);
      if (이슈 !== undefined && '그만' in 이슈) {
        await 끝내기(x.id, 이슈.그만);
        continue;
      }
      // 게임 줄의 처음 실행은 조작 실패를 가른 실행 그대로다. Issue Bunker 줄은 한 건 실행으로 올린 이슈면 붙은 한 건에서 찾는다
      const runId = x.failed_run === null ? null : 게임 ? Number(x.failed_run) : await 실패한실행(손, Number(x.failed_run), x.tc_id);
      if (runId === null) await 끝내기(x.id, '처음 실패한 실행이 삭제돼 수정하지 못했어요');
      else 묶을.push({ 줄: x, runId });
    }
    if (묶을.length === 0) return null;
    const 이슈칸 = 읽음.flatMap((i) => ('그만' in i || !묶을.some((m) => m.줄.issue_key === i.키) ? [] : [{ issueKey: i.키, from: i.from, note: i.note }]));
    const 앞글 = 게임 ? new Map<string, string>() : await 앞묶음글들(손, 서비스, 묶을.map((m) => m.줄));
    const 값 = 게임
      ? { testFix: { auto: true, cases: 묶을.map((m) => ({ runId: m.runId, tcId: m.줄.tc_id, env: m.줄.env, failure: m.줄.failure })), note: '' } }
      : {
          testFix: {
            issues: 이슈칸,
            ...(다시넣은.length > 0 && { personMerge: true }),
            cases: 묶을.map((m) => {
              const prior = 앞글.get(m.줄.id);
              return { issueKey: m.줄.issue_key, runId: m.runId, tcId: m.줄.tc_id, env: m.줄.env, reqIds: 요구.get(m.줄.tc_id) ?? [], ...(prior === undefined ? {} : { prior }) };
            }),
          },
        };
    const 이슈수 = 이슈칸.length;
    const 첫키 = 묶을[0]!.줄.issue_key;
    const 요청자 = 게임 ? 게임수정요청자 : { 누가: 'bts', 이름: `Issue Bunker ${첫키 ?? ''}${이슈수 > 1 ? ` 외 ${String(이슈수 - 1)}건` : ''}` };
    // 열린 작성이 없을 때만 서므로 기다릴 앞 작성이 없다
    const 번호 = await 줄세우기(
      { 서비스, kind: 'AUTHOR', 기획서: null, 값: { prdApply: true, ...값, decision: { after: [], count: 묶을.length } }, 누가: 요청자.누가, 이름: 요청자.이름 },
      손,
    );
    // 다시 넣은 줄 표시(held)와 앞 수정 내용(reason)은 위에서 prior 로 옮겼다. 남겨 두면 반영 판정을 미룬 줄을 60초 점검이 판정이 완료된 줄로 보고 다시 판정하지 않는다(testFixSweep 판정다시)
    await 손.query(`UPDATE bts_test_fix SET state = 'FIXING', request_id = $2, held = '{}', reason = NULL, updated_at = now() WHERE id = ANY($1::bigint[])`, [
      묶을.map((m) => m.줄.id),
      번호,
    ]);
    return 번호;
  });
}

/** 60초 점검이 부른다 — 대기 줄이 정각 전에 들어온 애플리케이션마다 묶어 본다. 세운 요청 번호들. 한 애플리케이션이 깨져도 다음은 본다 */
export async function 정각묶기(부르기: 부르기함수 = BTS부르기, 지금 = new Date()): Promise<number[]> {
  const 정각 = new Date(Math.floor(지금.getTime() / 한시간) * 한시간);
  const 서비스들 = (
    await (await db()).query<{ service_id: string }>(`SELECT service_id FROM bts_test_fix WHERE state = 'QUEUED' GROUP BY service_id HAVING min(created_at) < $1 ORDER BY service_id`, [정각])
  ).rows.map((r) => Number(r.service_id));
  const 세운: number[] = [];
  for (const 서비스 of 서비스들) {
    try {
      const 번호 = await 묶기(서비스, 정각, 부르기);
      if (번호 !== null) 세운.push(번호);
    } catch (err) {
      console.error(`[bts] 애플리케이션 ${String(서비스)} 테스트 수정 묶기가 깨졌다 — 다음 정각에 다시 본다: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
  return 세운;
}
