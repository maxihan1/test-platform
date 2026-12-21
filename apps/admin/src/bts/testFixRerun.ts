// BTS 「테스트 수정」 바퀴의 뒤 절반 — 반영이 끝나면 다시 실행을 걸고, 끝나면 이슈를 닫거나 「QA 검토」로 되돌린다 (도메인/BTS §3.12 「테스트 수정 바퀴」 4 · 5 · 6)
// 반영 끝(agentRoutes) · 실행 끝(dispatcher)이 부르고, 놓쳤거나 Issue Bunker 에 못 닿은 단계는 60초 점검(testFixSweep.ts)이 다시 부른다

import type { Platform } from '@platform/kit';
import type { Pool, PoolClient } from 'pg';

import { 팜을본다 } from '../execution/location.js';
import { BTS부르기, type 부르기함수 } from './client.js';
import { BTS요청자 } from './close.js';
import { 게임다시걸기, 게임끝보기, 게임줄끝내기 } from './gameFixRerun.js';
import { 제외복원 } from './testFixDrop.js';
import { 그만두기, 다시받을, 닫힌복원글, 닫힌줄인가, 도는상태, 되돌림넣기, 이슈잠그고, 이슈확인, 종류칸, 줄넣기, type 이슈자리 } from './testFixIssue.js';
import { 실패한실행 } from './testFixQueue.js';
import { 디바이스이름, 막힌대상, 반영끝났나, 실행표시, 통과못한다른케이스 } from './testFixShared.js';

async function db(): Promise<Pool> {
  const { pool } = await import('../db/index.js');
  return pool;
}

export interface 줄 extends 이슈자리 {
  id: string;
  project_id: string;
  tc_id: string;
  env: string;
  failed_run: string | null;
  moved_by_id: string | null;
  request_id: string | null;
  pr_url: string | null;
  merge: string | null;
  held: string[];
  person_why: string[];
  rerun_id: string | null;
  state: string;
  /** 실행 번호를 못 적고 10분 넘게 서 있다 — 게임 줄의 다시 실행이 막 걸리는 중인지 가른다 */
  stale: boolean;
  resolution_map: Record<string, string> | null;
}

export async function 줄읽기(id: number | string): Promise<줄 | undefined> {
  return (
    await (await db()).query<줄>(
      `SELECT f.id, f.project_id, f.issue_key, f.tc_id, f.env, f.failed_run, f.moved_by_id, f.request_id, f.pr_url, f.merge, f.held, f.person_why, f.rerun_id, f.state, f.updated_at < now() - interval '10 minutes' AS stale,
              l.base_url, l.bot_username, l.status_map, l.resolution_map, ${종류칸}
         FROM bts_test_fix f LEFT JOIN bts_link l ON l.project_id = f.project_id WHERE f.id = $1`,
      [id],
    )
  ).rows[0];
}

/** 끝을 적고 「QA 검토」로 되돌린다. 같은 이슈의 다른 도는 줄도 놓는다 — 되돌린 이슈를 그 줄이 뒤늦게 닫지 않게 */
export async function 되돌리기(줄: 줄, 까닭: string): Promise<void> {
  // 게임 줄은 되돌릴 이슈가 없다 — 줄에 끝과 이유만 적는다
  const 이슈 = 줄.issue_key;
  if (이슈 === null) return 게임줄끝내기([줄.id], 'FAILED', 까닭);
  // 닫기 사유 줄은 이슈가 이미 닫혀 상태를 변경하지 않고 댓글만 단다 — 다음 실패가 신규 이슈로 등록된다 ("테스트 수정 묶음" 8)
  if (닫힌줄인가(줄.from)) {
    return 이슈잠그고(줄.project_id, 이슈, async (손) => {
      const 끝 = await 손.query(`UPDATE bts_test_fix SET state = 'FAILED', reason = $2, updated_at = now() WHERE id = $1 AND state = ANY($3)`, [줄.id, 까닭, 도는상태]);
      if (끝.rowCount === 1) await 줄넣기(손, 줄.project_id, 'COMMENT', 이슈, { body: 닫힌복원글(까닭) });
    });
  }
  await 이슈잠그고(줄.project_id, 이슈, async (손) => {
    const 끝 = await 손.query(`UPDATE bts_test_fix SET state = 'FAILED', reason = $2, updated_at = now() WHERE id = $1 AND state = ANY($3)`, [줄.id, 까닭, 도는상태]);
    if (끝.rowCount !== 1) return;
    await 손.query(
      `UPDATE bts_test_fix SET state = 'GAVE_UP', reason = '같은 이슈의 다른 테스트를 되돌렸어요', updated_at = now() WHERE project_id = $1 AND issue_key = $2 AND state = ANY($3)`,
      [줄.project_id, 이슈, 도는상태],
    );
    await 되돌림넣기(손, 줄.project_id, 이슈, 줄.status_map?.QA_REVIEW ?? '', 줄.moved_by_id, 까닭);
  });
}

/** 다음 단계 전 다시 읽기 — 이어 갈 때만 true. 사람이 옮겼으면 줄을 놓는다 */
export async function 이어가나(줄: 줄, 부르기: 부르기함수): Promise<boolean> {
  const 확인 = await 이슈확인(줄, 부르기);
  if (확인 === '이어감') return true;
  if (확인 !== '다시') await 그만두기(줄.id, 확인.그만);
  return false;
}

interface 실행재료 {
  items: { tcId: string; platforms: Platform[]; params: Record<string, never>; expected: Record<string, never> }[];
  mobileOn: 'server' | 'vision';
  rerunOf?: number;
}

/**
 * 처음 실패한 디바이스와 그 실행에서 통과한 디바이스 — 실패한 쪽만 고치다 통과하던 쪽을 깨뜨리지 않았는지 같이 본다. 처음 실패가 실제 폰이면 실제 폰으로.
 * 입력값은 비워 케이스 저장값으로 채운다(실행 창의 한 건 실행과 같다)
 */
// ponytail: 실패가 한 건 실행에 있으면 rerunOf 를 못 싣는다(한 건에는 못 붙는다 — execution/runOrigin.ts) — 그때는 붙을 곳을 실행 쪽이 고른다(execution/single.ts)
async function 실행재료(줄: 줄): Promise<실행재료 | null> {
  if (줄.failed_run === null) return null;
  const pool = await db();
  const 실패 = await 실패한실행(pool, Number(줄.failed_run), 줄.tc_id);
  if (실패 === null) return null;
  const 항목 = (
    await pool.query<{ platform: Platform; status: string; real: boolean }>(
      `SELECT platform, status, device IS NOT NULL AS real FROM run_item WHERE run_id = $1 AND tc_id = $2 AND status IN ('PASS', 'FAIL') ORDER BY platform`,
      [실패, 줄.tc_id],
    )
  ).rows;
  const 실제폰 = 항목.some((i) => i.platform === 'mobile' && i.status === 'FAIL' && i.real);
  const 한건 = (await pool.query<{ origin: string }>('SELECT origin FROM test_run WHERE run_id = $1', [실패])).rows[0]?.origin === 'SINGLE';
  return {
    items: [{ tcId: 줄.tc_id, platforms: [...new Set(항목.map((i) => i.platform))], params: {}, expected: {} }],
    mobileOn: 실제폰 ? 'vision' : 'server',
    ...(!한건 && { rerunOf: 실패 }),
  };
}

/** 반영이 끝난 줄에 한 건 실행을 건다 — 실행자는 Issue Bunker 이름. 반영 끝 알림과 60초 점검이 같이 와도 줄을 먼저 차지한 쪽만 건다 */
export async function 다시실행걸기(id: number | string, 부르기: 부르기함수 = BTS부르기): Promise<void> {
  const 줄 = await 줄읽기(id);
  if (줄 !== undefined) await 걸기(줄, 부르기);
}

/** 반영 뒤 케이스 목록을 갱신하는 중인 수 — 0 이 아니면 60초 점검도 다시 실행을 시작하지 않는다 */
// ponytail: 애플리케이션을 가리지 않는다. 다른 애플리케이션의 갱신도 기다리지만 다음 점검(60초)이 이어 간다
let 목록갱신중 = 0;

export async function 걸기(줄: 줄, 부르기: 부르기함수): Promise<void> {
  if (목록갱신중 > 0) return;
  if (줄.state !== 'WAIT_MERGE' || 줄.request_id === null || !(await 반영끝났나(줄.request_id)) || 목록갱신중 > 0) return;
  const 이슈 = 줄.issue_key;
  // 게임 줄은 그 요청의 병합 기다림 줄 전부를 실행 하나로 건다
  if (이슈 === null) return 게임다시걸기(줄.request_id);
  // PR 에서 뺀 줄의 이슈를 먼저 복원한다 — 같은 이슈의 이 줄은 그만둬져 다시 실행하지 않는다 ("테스트 수정 묶음" 7)
  await 제외복원(줄.request_id, 부르기);
  if ((await 줄읽기(줄.id))?.state !== 'WAIT_MERGE') return;
  if (!(await 이어가나(줄, 부르기))) return;
  // 위에서 기다리는 사이 반영이 끝나 갱신이 시작됐을 수 있다 — 차지하기 직전에 다시 본다
  if (목록갱신중 > 0) return;
  const pool = await db();
  // 같은 작성 · 처음 실패한 실행 · 대상 서버에서 같은 프로시저 케이스의 병합 기다림 줄을 함께 차지해 실행 하나로 건다. 함께 차지한 줄의 이슈는 끝 판정 전에 읽는다 (도메인/BTS "테스트 수정 바퀴" 4 · 결정 31)
  // id 순서로 잠가서 반영 끝과 60초 점검이 같은 무리를 동시에 차지하려 해도 서로 기다리다 막히지 않는다. 이 줄을 차지하지 못하면 아무것도 차지하지 않는다
  const 차지 = await pool.query<{ id: string }>(
    `WITH 무리 AS (
       SELECT f.id FROM bts_test_fix f
        WHERE f.state = 'WAIT_MERGE' AND (f.id = $1 OR (f.issue_key IS NOT NULL AND f.request_id = $2 AND f.env = $3 AND f.failed_run = $4 AND f.tc_id IN (
          SELECT c.tc_id FROM test_case c WHERE c.is_active AND c.proc_id = (SELECT p.proc_id FROM test_case p WHERE p.tc_id = $5 AND p.is_active))))
        ORDER BY f.id FOR UPDATE OF f)
     UPDATE bts_test_fix u SET state = 'RERUNNING', updated_at = now() FROM 무리 WHERE u.id = 무리.id AND EXISTS (SELECT 1 FROM 무리 WHERE 무리.id = $1) RETURNING u.id`,
    [줄.id, 줄.request_id, 줄.env, 줄.failed_run, 줄.tc_id],
  );
  const 줄들 = (await Promise.all(차지.rows.map((x) => (x.id === 줄.id ? 줄 : 줄읽기(x.id))))).filter((x): x is 줄 => x !== undefined).sort((a, b) => Number(a.id) - Number(b.id));
  const 재료들 = await Promise.all(줄들.map(실행재료));
  for (const x of 줄들.filter((_, i) => 재료들[i] === null)) await 되돌리기(x, '처음 실패한 실행이 삭제돼 다시 실행하지 못했어요');
  // 되돌리기는 같은 이슈의 진행 중인 줄을 그만두게 한다. 함께 차지한 줄도 그만둬졌을 수 있어 다시 읽고 아직 RERUNNING 인 줄만 건다
  const 남은 = new Set((await Promise.all(줄들.map((x) => 줄읽기(x.id)))).flatMap((x) => (x?.state === 'RERUNNING' ? [x.id] : [])));
  const 걸줄 = 줄들.filter((x, i) => 재료들[i] !== null && 남은.has(x.id));
  const 있는 = 재료들.filter((r, i): r is 실행재료 => r !== null && 남은.has(줄들[i]!.id));
  if (있는.length === 0) return;
  const 재료: 실행재료 = {
    items: 있는.flatMap((r) => r.items),
    mobileOn: 있는.some((r) => r.mobileOn === 'vision') ? 'vision' : 'server',
    ...(있는.every((r) => r.rerunOf !== undefined && r.rerunOf === 있는[0]!.rerunOf) && { rerunOf: 있는[0]!.rerunOf }),
  };
  // 폰이 다른 실행에 쓰이는 중이면 보통 실행처럼 차례를 기다린다 — 팜이 아예 없을 때만 되돌린다
  if (팜을본다(재료.items, process.env, 재료.mobileOn) !== null) {
    for (const x of 걸줄) await 되돌리기(x, '실제 디바이스를 할당하지 못해 확인하지 못했어요');
    return;
  }
  const 키들 = [...new Set(걸줄.map((x) => x.issue_key ?? 이슈))];
  try {
    // 실행 쪽이 bts 를 가져오므로(실행 끝 실패 등록) 부를 때 가져온다
    const { createRun } = await import('../execution/store.js');
    const { dispatch } = await import('../execution/dispatcher.js');
    const { 누가, 이름 } = BTS요청자(키들.length > 1 ? `${키들[0]!} 외 ${String(키들.length - 1)}건` : (키들[0] ?? 이슈));
    const 실행 = await createRun({ origin: 'MANUAL', env: 줄.env, triggeredBy: 누가, triggeredByName: 이름, ...재료 });
    // 분배 전에 적는다 — 실행 끝 실패 등록이 이 실행을 건너뛰고(failReport.ts) 끝 판정이 이 줄을 찾게
    await pool.query('UPDATE bts_test_fix SET rerun_id = $2, updated_at = now() WHERE id = ANY($1::bigint[])', [걸줄.map((x) => x.id), 실행.runId]);
    void dispatch(실행.runId, 실행.items).catch((err: unknown) => console.error(`[bts] ${이슈} 다시 실행 ${String(실행.runId)} 분배가 깨졌다: ${String(err)}`));
  } catch (err) {
    console.error(`[bts] ${이슈} 다시 실행을 걸지 못했다: ${err instanceof Error ? err.message : String(err)}`);
    for (const x of 걸줄) await 되돌리기(x, '다시 실행을 걸지 못했어요');
  }
}

/** 「테스트 문제」 해결 상태의 Issue Bunker 번호 — 연결은 이름을 적어 둔다. 못 닿으면 '다시', 못 찾으면 null(해결 상태 없이 옮긴다) */
async function 해결번호(줄: 줄, 부르기: 부르기함수): Promise<string | null | '다시'> {
  const 이름 = (줄.resolution_map?.TEST_PROBLEM ?? '').trim().toLowerCase();
  if (이름 === '' || 줄.base_url === null) return null;
  try {
    const r = await 부르기({ baseUrl: 줄.base_url, 봇: 줄.bot_username ?? '' }, 'GET', '/api/v1/resolutions');
    if (다시받을(r.status)) return '다시';
    const 찾은 = ((r.json as { data?: { id?: unknown; name?: unknown }[] } | null)?.data ?? []).find((d) => typeof d.name === 'string' && d.name.trim().toLowerCase() === 이름);
    if (typeof 찾은?.id !== 'string') console.error(`[bts] ${줄.issue_key} — 해결 상태 「${이름}」 번호를 못 찾아 해결 상태 없이 닫는다 (${String(r.status)})`);
    return typeof 찾은?.id === 'string' ? 찾은.id : null;
  } catch {
    return '다시';
  }
}

/**
 * 다시 실행이 끝난 줄 — 대상 케이스 항목이 모두 통과면 「닫힘 · 테스트 문제」로 닫고 짝 줄을 TEST_PROBLEM 으로, 하나라도 실패 · 미실행이면 되돌린다.
 * 같이 돈 같은 프로시저의 다른 케이스가 실패해도 닫는다 — 그 실패는 이 이슈가 고치려던 것이 아니고 실패 등록이 따로 올린다
 * 같은 이슈의 다른 테스트가 아직 돌면 이 줄만 통과로 두고 닫기는 마지막 줄이 한다
 */
export async function 다시실행끝(id: number | string, 부르기: 부르기함수 = BTS부르기): Promise<void> {
  const 줄 = await 줄읽기(id);
  if (줄 !== undefined) await 끝보기(줄, 부르기);
}

export async function 끝보기(줄: 줄, 부르기: 부르기함수): Promise<void> {
  if (줄.state !== 'RERUNNING') return;
  const 이슈 = 줄.issue_key;
  if (이슈 === null) return 게임끝보기(줄);
  const pool = await db();
  const 실행 =
    줄.rerun_id === null ? undefined : (await pool.query<{ run_id: string; status: string; origin: string; rerun_of: string | null; prep_note: string | null }>('SELECT run_id, status, origin, rerun_of, prep_note FROM test_run WHERE run_id = $1', [줄.rerun_id]))
          .rows[0];
  if (실행?.status === 'RUNNING') return;
  // 프로시저 안 케이스면 프로시저가 통째로 돌아 다른 케이스 줄도 있다 — 닫을지는 대상 케이스 줄만 본다 (도메인/BTS 「테스트 수정 바퀴」 5)
  const 전부 =
    실행 === undefined
      ? []
      : (
          await pool.query<{ tc_id: string; platform: string; status: string; real: boolean; message: string | null; blocked_by: string | null }>(
            `SELECT tc_id, platform, status, device IS NOT NULL AS real, error->>'message' AS message, blocked_by FROM run_item WHERE run_id = $1 ORDER BY platform DESC`,
            [줄.rerun_id],
          )
        ).rows;
  const 항목 = 전부.filter((i) => i.tc_id === 줄.tc_id);
  const 통과 = 항목.length > 0 && 항목.every((i) => i.status === 'PASS');
  const 다른줄도나 = async (손: Pick<PoolClient, 'query'>) =>
    ((await 손.query('SELECT 1 FROM bts_test_fix WHERE project_id = $1 AND issue_key = $2 AND id <> $3 AND state = ANY($4)', [줄.project_id, 이슈, 줄.id, 도는상태])).rowCount ?? 0) > 0;
  const 통과만적기 = (손: Pick<PoolClient, 'query'>) => 손.query(`UPDATE bts_test_fix SET state = 'PASSED', updated_at = now() WHERE id = $1 AND state = 'RERUNNING'`, [줄.id]);
  const 기다림 = async (손: PoolClient): Promise<boolean> => {
    if (!(await 다른줄도나(손))) return false;
    await 통과만적기(손);
    return true;
  };
  const 닫힌 = 닫힌줄인가(줄.from);
  // 닫기 사유 줄은 이슈를 닫지 않아 다른 줄을 기다리지 않는다 — 줄마다 통과 댓글만
  if (통과 && !닫힌 && (await 이슈잠그고(줄.project_id, 이슈, 기다림))) return;
  if (!(await 이어가나(줄, 부르기))) return;
  // 고친 테스트가 틀린 것이 아니라 데이터 준비가 안 됐다 — 스스로 다시 걸지 않는다. 준비 주소가 꺼져 있으면 60초마다 실행이 쌓인다 (도메인/BTS 「테스트 수정 바퀴」 5)
  if (실행?.status === 'PREP_FAILED') {
    const 까닭 = '테스트 데이터 준비에 실패해 확인하지 못했어요. 수정한 테스트는 반영됐어요 — 준비가 되면 그 테스트를 다시 실행해 주세요';
    return 되돌리기(줄, 실행.prep_note === null ? 까닭 : `${까닭}\n${실행.prep_note}`);
  }
  const 디바이스 = [...new Set(항목.filter((i) => 통과 || i.status !== 'PASS').map((i) => 디바이스이름(i.platform, i.real)))].join(' · ');
  // 고친 테스트가 틀린 것이 아닐 수 있다 — 준비 실패처럼 이유를 갈라 되돌리고 스스로 다시 걸지 않는다
  const 막음 = 실행 === undefined ? null : 막힌대상(항목);
  if (!통과 && 막음 !== null && 실행 !== undefined) {
    return 되돌리기(줄, `선행 케이스 ${막음} 가 통과하지 못해 확인하지 못했어요. 수정한 테스트는 반영됐어요 — 선행 케이스가 통과하면 다시 실행해 주세요 · ${실행표시(실행)}`);
  }
  if (!통과) {
    return 되돌리기(줄, 실행 === undefined || 항목.length === 0 ? '다시 실행 기록이 없어 확인하지 못했어요' : `${디바이스} 에서 통과하지 못했어요 · ${실행표시(실행)}`);
  }
  if (닫힌) {
    return 이슈잠그고(줄.project_id, 이슈, async (손) => {
      if ((await 통과만적기(손)).rowCount !== 1) return;
      await 줄넣기(손, 줄.project_id, 'COMMENT', 이슈, {
        body: `수정한 테스트가 ${디바이스} 에서 통과했어요 · ${실행 === undefined ? '' : 실행표시(실행)}${통과못한다른케이스(전부, 줄.tc_id)}`,
      });
    });
  }
  const 해결 = await 해결번호(줄, 부르기);
  if (해결 === '다시') return;
  await 이슈잠그고(줄.project_id, 이슈, async (손) => {
    if ((await 기다림(손)) || (await 통과만적기(손)).rowCount !== 1) return;
    await 손.query(`UPDATE bts_issue_case SET closed_at = now(), resolution = 'TEST_PROBLEM' WHERE project_id = $1 AND issue_key = $2 AND closed_at IS NULL`, [
      줄.project_id,
      이슈,
    ]);
    await 줄넣기(손, 줄.project_id, 'TRANSITION', 이슈, {
      toStatusKey: 줄.status_map?.CLOSED ?? '',
      ...(해결 !== null && { resolutionId: 해결 }),
      comment: `${디바이스} 에서 통과했어요 · ${실행 === undefined ? '' : 실행표시(실행)}${통과못한다른케이스(전부, 줄.tc_id)}`,
    });
  });
}

/**
 * 반영이 끝나면(작성 에이전트 끝내기 · MERGE DONE) 그 작성의 병합 기다림 줄마다 다시 실행한다. 같은 프로시저의 줄은 실행 하나로 같이 걸고, 게임 줄은 요청 하나가 실행 하나다.
 * 케이스 목록 갱신(`갱신`)을 기다린 뒤 건다. 실행은 목록의 입력 칸으로 계정을 채워서, 옛 목록으로 걸면 수정이 더한 계정 칸이 빈 채 실행된다(2026-12-11 MDW 6건)
 */
export async function 테스트수정반영뒤(뿌리번호: number, 부르기: 부르기함수 = BTS부르기, 갱신: Promise<unknown> = Promise.resolve()): Promise<void> {
  목록갱신중 += 1;
  try {
    await 갱신;
  } finally {
    목록갱신중 -= 1;
  }
  const 줄들 = await (await db()).query<{ id: string; issue_key: string | null }>(`SELECT id, issue_key FROM bts_test_fix WHERE request_id = $1 AND state = 'WAIT_MERGE' ORDER BY id`, [뿌리번호]);
  for (const { id, issue_key } of 줄들.rows) if (issue_key !== null) await 다시실행걸기(id, 부르기);
  if (줄들.rows.some((r) => r.issue_key === null)) await 게임다시걸기(뿌리번호);
}

/** 실행이 끝날 때마다 부른다(dispatcher) — 바퀴의 다시 실행이면 끝 판정 */
export async function 테스트수정실행뒤(runId: number, 부르기: 부르기함수 = BTS부르기): Promise<void> {
  const 줄들 = await (await db()).query<{ id: string }>(`SELECT id FROM bts_test_fix WHERE rerun_id = $1 AND state = 'RERUNNING'`, [runId]);
  for (const { id } of 줄들.rows) await 다시실행끝(id, 부르기);
}
