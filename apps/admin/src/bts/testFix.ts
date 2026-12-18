// BTS "테스트 수정" 바퀴의 앞 절반 — 이슈를 맡아 대기열에 넣고, 묶음 PR 이 열리면 줄을 나누고 필드 · 댓글을 보낸다 (도메인/BTS §3.12 "테스트 수정 바퀴" 1 · 2 · "테스트 수정 묶음" 1 · 6 · 7)
// 한 번만 한다 — 한 테스트 · 한 대상 서버에 도는 줄은 하나(bts_test_fix 부분 고유 색인)라 같은 알림이 다시 와도 겹치지 않는다

import type { Pool } from 'pg';
import { z } from 'zod';

import { 가린다, 긴것부터, 항목비밀 } from '../execution/trial.js';
import { BTS부르기, type BTS이슈, type BTS자리, type 부르기함수 } from './client.js';
import type { 닫기결과, 닫기연결 } from './close.js';
import { 게임PR열림 } from './gameFix.js';
import { 걸린까닭들, 게임고침인가, 기획서변경읽기, 기획서변경틀, 케이스끝읽기, 케이스끝틀, 파일끝틀, type 걸린까닭 } from './gameFixShared.js';
import { 남은Fail고침인가 } from '../authoring/heldFixShared.js';
import { BTS이은프로젝트 } from './link.js';
import { 보낼줄넣기 } from './outbox.js';
import { 먼저반영대기, 먼저반영맞나, 케이스끝들 } from './testFixDrop.js';
import { 다시받을, 도는상태, 되돌림넣기 } from './testFixIssue.js';
import { 대기열글, 대기열넣기, 댓글한번, 막맡음, type 짝줄 } from './testFixQueue.js';

async function db(): Promise<Pool> {
  const { pool } = await import('../db/index.js');
  return pool;
}

/** BTS 알림 몸의 상태 키 — issue.transitioned 만 싣는다(BTS WebhookDispatchWorker) */
export interface 알림상태 {
  from?: string;
  to?: string;
}

/**
 * 이슈를 「테스트 수정」으로 옮긴 사람 — 변경 기록(최근 것부터)에서 상태가 그 키로 바뀐 가장 늦은 줄. 알림 몸에 없다.
 * BTS 가 바쁘면 던진다(알림을 다시 받게). 권한 · 없음 같은 4xx 는 다시 받아도 같아 모르는 채로 간다 — 되돌릴 때 담당자를 못 고를 뿐이다
 */
export async function 옮긴사람(자리: BTS자리, issueKey: string, 상태키: string, 부르기: 부르기함수 = BTS부르기): Promise<{ id: string | null; 이름: string | null }> {
  const r = await 부르기(자리, 'GET', `/api/v1/issues/${encodeURIComponent(issueKey)}/changelog?page=0&size=50`);
  if (다시받을(r.status)) throw new Error(`Issue Bunker 이슈 ${issueKey} 변경 기록을 못 읽었다 (${String(r.status)})`);
  if (r.status !== 200) console.error(`[bts] ${issueKey} 변경 기록을 못 읽어 옮긴 사람 없이 맡는다 (${String(r.status)})`);
  const 줄들 = r.status === 200 ? ((r.json as { content?: unknown } | null)?.content ?? []) : [];
  type 줄 = { actorId?: unknown; actorName?: unknown; items?: { field?: unknown; toValue?: unknown }[] };
  const 찾은 = (Array.isArray(줄들) ? (줄들 as 줄[]) : []).find((g) => (g.items ?? []).some((i) => i.field === 'status' && i.toValue === 상태키));
  return { id: typeof 찾은?.actorId === 'string' ? 찾은.actorId : null, 이름: typeof 찾은?.actorName === 'string' ? 찾은.actorName : null };
}

/**
 * 「QA Hub AI」 자신의 BTS 사람 번호 — 담당자로 넣는다. 바쁘면 던지고(알림을 다시 받게), 권한 · 없음 같은 4xx 면 null — 담당자 바꾸기만 건너뛴다.
 * 수정 AI 의 내번호(bugfixOwner.ts)는 4xx 도 던진다 — 거기선 담당 신호를 놓치면 안 돼서다
 */
export async function 봇번호(자리: BTS자리, 부르기: 부르기함수): Promise<string | null> {
  const r = await 부르기(자리, 'GET', '/api/v1/users/me/whoami');
  if (다시받을(r.status)) throw new Error(`Issue Bunker whoami 를 못 읽었다 (${String(r.status)})`);
  const 몸 = r.json as { userId?: unknown; data?: { userId?: unknown } } | null;
  const id = 몸?.userId ?? 몸?.data?.userId;
  if (r.status === 200 && typeof id === 'string') return id;
  console.error(`[bts] 「QA Hub AI」 번호를 못 읽어 담당자를 안 바꾼다 (${String(r.status)})`);
  return null;
}

const 못세움글 = '테스트를 수정하지 못했어요 — 처음 실패한 실행이 삭제됐거나 그 실행에 이 테스트의 실패 기록이 없어요';

/**
 * BTS 알림 하나를 "테스트 수정" 바퀴로 본다. 작성은 세우지 않는다 — 케이스마다 대기 줄을 두고 정각 묶기(testFixBatch.ts)가 묶는다 ("테스트 수정 묶음" 1).
 * 이슈가 "테스트 수정"을 떠났으면 그 이슈의 도는 줄(대기 줄 포함)을 놓는다(열린 PR · 작성은 그대로). 옮겨 왔고 다시 읽어도 그 상태면 맡는다 —
 * Test Commander 가 올린 이슈(짝 줄)만, 옮긴 사람은 변경 기록에서 읽고, 담당자를 "QA Hub AI"로 바꾸고, 대기열 댓글을 단다. 이슈 글은 묶을 때 읽는다.
 * 짝 줄은 닫지 않는다 — 이슈가 열려 있어 같은 테스트의 다음 실패는 댓글로 붙는다
 */
export async function 테스트수정처리(연결: 닫기연결, 이슈: BTS이슈, 알림: 알림상태, 부르기: 부르기함수 = BTS부르기): Promise<닫기결과> {
  const 결과: 닫기결과 = { 요청들: [], 기록만: [] };
  const pool = await db();
  const 짝 = (
    await pool.query<{ fix: string | null; review: string | null }>("SELECT status_map->>'TEST_FIX' AS fix, status_map->>'QA_REVIEW' AS review FROM bts_link WHERE project_id = $1", [
      연결.projectId,
    ])
  ).rows[0];
  const 수정 = 짝?.fix ?? '';
  // 짝을 비운 연결은 바퀴가 안 돈다
  if (수정 === '') return 결과;
  // 늦게 다시 온 「떠남」 알림이 그사이 다시 옮겨 와 새로 선 줄을 놓지 않게 지금 상태도 본다
  if (알림.from === 수정 && 알림.to !== 수정 && 이슈.state !== 수정) {
    await pool.query(
      `UPDATE bts_test_fix SET state = 'GAVE_UP', reason = '사람이 이슈를 옮겼어요', updated_at = now() WHERE project_id = $1 AND issue_key = $2 AND state = ANY($3)`,
      [연결.projectId, 이슈.key, 도는상태],
    );
    return 결과;
  }
  if (알림.to !== 수정 || 이슈.state !== 수정) return 결과;
  const 서비스들 = (
    await pool.query<{ service_id: string }>(
      'SELECT DISTINCT service_id FROM bts_issue_case WHERE project_id = $1 AND issue_key = $2 AND closed_at IS NULL ORDER BY service_id',
      [연결.projectId, 이슈.key],
    )
  ).rows.map((r) => Number(r.service_id));
  if (서비스들.length === 0) {
    await 댓글한번(연결.projectId, 이슈.key, 'Test Commander 가 등록한 실패 이슈만 테스트를 수정할 수 있어요');
    return 결과;
  }
  // BTS 는 잠금 밖에서 부른다 — 기다리는 동안 그 애플리케이션의 기획서 잠금을 쥐지 않게
  const 자리 = { baseUrl: 연결.baseUrl, 봇: 연결.봇 };
  const 옮긴 = await 옮긴사람(자리, 이슈.key, 수정, 부르기);
  const 다른이슈 = new Set<string>();
  let 넣음 = 0;
  for (const 서비스 of 서비스들) {
    const 짝들 = (
      await pool.query<짝줄>(
        'SELECT tc_id, env, first_run FROM bts_issue_case WHERE project_id = $1 AND issue_key = $2 AND service_id = $3 AND closed_at IS NULL ORDER BY tc_id',
        [연결.projectId, 이슈.key, 서비스],
      )
    ).rows;
    const 넣기 = await 대기열넣기(pool, 연결.projectId, 이슈.key, 서비스, 짝들, 옮긴, 결과.기록만);
    넣음 += 넣기.넣음;
    for (const k of 넣기.다른이슈) 다른이슈.add(k);
  }
  for (const k of 다른이슈) await 댓글한번(연결.projectId, 이슈.key, `이 테스트는 ${k} 에서 이미 수정 중이에요`);
  // 담당자는 이 이슈에 도는 줄이 있으면 늘 넣는다 — 줄을 세운 뒤 깨져 다시 온 알림도 담당자를 바꾼다. 이미 그 사람이면 보낼 줄이 건너뛴다(outbox.ts)
  const 도나 = await pool.query('SELECT 1 FROM bts_test_fix WHERE project_id = $1 AND issue_key = $2 AND state = ANY($3) LIMIT 1', [연결.projectId, 이슈.key, 도는상태]);
  const 나 = (도나.rowCount ?? 0) > 0 ? await 봇번호(자리, 부르기) : null;
  if (나 !== null) await 보낼줄넣기({ projectId: 연결.projectId, kind: 'ASSIGN', issueKey: 이슈.key, payload: { assigneeId: 나 } });
  if (넣음 > 0) await 댓글한번(연결.projectId, 이슈.key, 대기열글());
  // 맡았는데 하나도 못 세웠으면(첫 실행이 지워짐 등) 「테스트 수정」에 그대로 두지 않고 되돌린다 — 아무도 안 고치는 이슈가 남지 않게 (「테스트 수정 바퀴」 5)
  // 막 맡은 다른 알림이 있으면 그쪽이 돈다. 같은 알림이 다시 와 아직 안 보낸 되돌리기가 있으면 또 넣지 않는다.
  // 다른 이슈가 고치는 테스트와 섞였어도 되돌린다 — 이 이슈에서 도는 고침이 없다
  if ((도나.rowCount ?? 0) === 0 && 결과.기록만.some((g) => !g.endsWith(막맡음)) && !결과.기록만.some((g) => g.endsWith(막맡음))) {
    const 기다림 = await pool.query(`SELECT 1 FROM bts_outbox WHERE project_id = $1 AND issue_key = $2 AND kind = 'COMMENT' AND state = 'PENDING' AND payload->>'body' = $3`, [
      연결.projectId,
      이슈.key,
      못세움글,
    ]);
    if ((기다림.rowCount ?? 0) === 0) await 되돌림넣기(pool, 연결.projectId, 이슈.key, 짝?.review ?? '', 옮긴.id, 못세움글);
  }
  return 결과;
}

const 요약상한 = 500;

// 작성 에이전트 끝내기 result.testFix — 고친 곳 한 줄 · 마지막 전체 돌려 보기에서 실제로 돈 횟수 · 자동 병합 판정 (도메인/BTS §7).
// autoMerge · held 는 둘이 같이 오고 autoMerge 는 held 가 비고 기획서 변경이 없을 때만 true — 판정 칸 없이 온 이전 버전 에이전트는 "재지 못함"으로 친다(걸린까닭읽기).
// 묶음 작성은 파일마다 판정(files) · 기획서 변경(prdChanged) · 케이스마다 끝(cases)을 더 싣는다 — 없으면 PR 하나를 통째로 본다 ("테스트 수정 묶음" 6)
const 결과틀 = z
  .object({
    summary: z.string().max(요약상한),
    reruns: z.number().int().min(0),
    autoMerge: z.boolean().optional(),
    held: z.array(z.enum(걸린까닭들)).max(걸린까닭들.length).optional(),
    files: 파일끝틀.optional(),
    prdChanged: 기획서변경틀.optional(),
    cases: 케이스끝틀.optional(),
  })
  .refine((v) => (v.held === undefined ? v.autoMerge === undefined : v.autoMerge === (v.held.length === 0 && (v.prdChanged ?? []).length === 0)))
  // 파일마다 판정이 오면 held 는 PR 에 든 파일의 까닭 모음이고, 자동 반영은 PR 에 든 파일이 있을 때만이다 — 어긋나면 기대 결과가 변경된 파일이 자동 반영된다 ("테스트 수정 묶음" 6)
  .refine((v) => {
    if (v.files === undefined || v.held === undefined) return true;
    const 든 = v.files.filter((f) => f.outcome === 'IN_PR');
    const 까닭 = new Set(든.flatMap((f) => (f.why === undefined ? [] : [f.why])));
    return 까닭.size === new Set(v.held).size && [...까닭].every((k) => (v.held as string[]).includes(k)) && (v.autoMerge !== true || 든.length > 0);
  });

/** 자동 병합에 걸린 까닭 — 빈 배열이면 자동 병합한다. 판정 칸이 없거나 꼴이 틀리면 「재지 못함」 (도메인/BTS §3.12 「테스트 수정 바퀴」 3) */
export function 걸린까닭읽기(결과: unknown): 걸린까닭[] {
  const r = 결과틀.safeParse((결과 as { testFix?: unknown } | null)?.testFix);
  return r.success && r.data.held !== undefined ? [...new Set(r.data.held)] : ['NOT_MEASURED'];
}

/**
 * 「테스트 수정」 고침 줄(params.testFix — 재실행 · 이어서 작성은 원본 것을 물려받는다)이고 꼴이 맞을 때만.
 * 게임 실패 자동 수정 줄은 cases 칸이 없으면 받고(이전 버전 에이전트), 있으면 케이스 끝 꼴일 때만 받는다 — 틀린 줄을 받으면 읽는 쪽이 칸 전체를 못 읽어 모든 줄이 고쳐진 것으로 나뉜다(gameFixShared.ts)
 */
export function 테스트수정결과맞나(params: unknown, 값: unknown): boolean {
  if (!먼저반영맞나(params, 값)) return false;
  if (게임고침인가(params)) {
    const 칸 = 값 as { cases?: unknown; files?: unknown; prdChanged?: unknown } | null;
    return (
      (칸?.cases === undefined || 케이스끝틀.safeParse(칸.cases).success) &&
      (칸?.files === undefined || 파일끝틀.safeParse(칸.files).success) &&
      (칸?.prdChanged === undefined || 기획서변경틀.safeParse(칸.prdChanged).success)
    );
  }
  // 남은 Fail 수정은 Issue Bunker 묶음과 같은 결과를 싣는다 — 파일마다 판정 · 자동 반영 판정 (작성-케이스 "남은 Fail 수정")
  return (이슈묶음인가(params) || 남은Fail고침인가(params)) && 결과틀.safeParse(값).success;
}

/** Issue Bunker 고침 요청인가 — 묶음(issues)이거나 이전 버전(issueKey 하나). 재실행 · 이어서 작성은 원본 params 를 물려받는다 */
function 이슈묶음인가(params: unknown): boolean {
  const 고침 = (params as { testFix?: { issueKey?: unknown; issues?: unknown } } | null)?.testFix;
  return typeof 고침?.issueKey === 'string' || (Array.isArray(고침?.issues) && 고침.issues.length > 0);
}

/** 끝내기 result.testFix.summary — 에이전트가 자식 요약의 「고친 곳」을 싣는다 */
function 요약읽기(결과: unknown): string {
  const s = (결과 as { testFix?: { summary?: unknown } } | null)?.testFix?.summary;
  return typeof s === 'string' ? s.trim().slice(0, 요약상한) : '';
}

/** 고친 곳 한 줄을 그 실패 실행의 비밀값으로 가린다 — 밖으로 나가는 댓글은 증적 가림을 거친다(도메인/BTS 「테스트 수정 바퀴」 8) */
async function 요약가리기(뿌리번호: number, 요약: string): Promise<string> {
  if (요약 === '') return 요약;
  const 원본들 = (
    await (await db()).query<{ params: unknown; expected: unknown; param_schema: unknown; expected_schema: unknown }>(
      `SELECT i.params, i.expected, i.param_schema, i.expected_schema
         FROM bts_test_fix f JOIN run_item i ON i.run_id = f.failed_run AND i.tc_id = f.tc_id
        WHERE f.request_id = $1`,
      [뿌리번호],
    )
  ).rows;
  return 가린다(요약, 긴것부터(원본들.flatMap((r) => 항목비밀(r)))) as string;
}

/**
 * 테스트 고침 작성이 PR 을 열면 — 줄마다 결과의 케이스 끝대로 나눈다. PR 에 든 줄은 "병합 기다림", 뺀 줄 · 수정 전 통과 줄은 바로 FAILED · FLAKY 로 끝내고
 * 이슈 복원은 반영 뒤로 미룬다. 기대 결과 변경 때문에 뗀 줄(PRD_WAIT)은 대기열에 다시 넣는다(testFixDrop.ts · "테스트 수정 묶음" 6 · 7). PR 에 든 줄이 있는 이슈마다 "테스트 수정 PR 을 열었어요 — <고친 곳>" + PR 주소 댓글과 필드 "테스트 수정 PR".
 * 재실행 · 이어서 작성이 같은 PR 로 또 끝나도 한 번이다. 테스트 고침 요청이 아니거나 그사이 연결을 끊었으면 아무것도 안 한다.
 * 바퀴 전에 세운 요청("테스트 문제"로 닫아 세운 것)은 줄이 없어 그 이슈에 댓글만 간다
 */
export async function 테스트수정PR열림(요청: { serviceId: number; params: unknown }, 뿌리번호: number, prUrl: string, 결과: unknown): Promise<boolean> {
  const 고침 = (요청.params as { testFix?: { issueKey?: unknown } } | null)?.testFix;
  // 게임 실패 자동 수정은 이슈가 없어 BTS 로 보낼 것이 없다 — 줄만 나눈다
  if (게임고침인가(요청.params)) return 게임PR열림(뿌리번호, prUrl, await 요약가리기(뿌리번호, 요약읽기(결과)), 결과);
  if (!이슈묶음인가(요청.params)) return false;
  const 프로젝트 = await BTS이은프로젝트(요청.serviceId);
  if (프로젝트 === null) return false;
  const pool = await db();
  // 단계마다 따로 한 번만 한다 — 중간에 깨진 뒤 같은 PR 로 또 끝나면 남은 단계만 이어 간다
  const 요약 = await 요약가리기(뿌리번호, 요약읽기(결과));
  const 끝들 = 케이스끝들(결과);
  // 케이스마다 고친 곳 — 이슈 댓글 · 줄에 그 케이스 것만 싣는다. 하나도 없으면 이전 버전 에이전트라 전체 요약을 쓴다 ("테스트 수정 묶음" 7)
  const 고친것들 = (케이스끝읽기(결과) ?? []).filter((c) => c.fix !== undefined && c.fix.trim() !== '');
  const 고친곳 = 고친것들.length === 0 ? null : new Map(await Promise.all(고친것들.map(async (c) => [c.tcId, await 요약가리기(뿌리번호, c.fix!.trim())] as const)));
  // 병합 전 재실행 · 이어서 작성이 다른 PR 로 끝났으면 그 PR 로 바꾼다 — 안 바꾸면 자동 병합 판정(testFixMerge.ts)이 새 PR 의 줄을 못 찾는다
  const 줄들 = (
    await pool.query<{ id: string; project_id: string; tc_id: string; issue_key: string }>(
      `SELECT id, project_id, tc_id, issue_key FROM bts_test_fix WHERE request_id = $1 AND issue_key IS NOT NULL AND (state = 'FIXING' OR (state = 'WAIT_MERGE' AND merge IS NULL)) ORDER BY id`,
      [뿌리번호],
    )
  ).rows;
  // 자식이 어느 케이스 줄을 빠뜨렸을 때 — 이슈가 하나뿐이면 전체 요약이 그 이슈 것이라 그것을 쓰고, 여럿이면 다른 이슈 내용이 섞이지 않게 비워 둔다
  const 한이슈 = new Set(줄들.map((r) => r.issue_key)).size <= 1;
  const 빈자리 = (글: string) => (글 === '' && 한이슈 ? 요약 : 글);
  const 다시넣을: { 줄: (typeof 줄들)[number]; 수정: string }[] = [];
  for (const 줄 of 줄들) {
    const 끝 = 끝들?.get(줄.tc_id) ?? { 끝: 'IN_PR' as const };
    if (끝.끝 === 'IN_PR') {
      const 줄요약 = 고친곳 === null ? 요약 : 빈자리(고친곳.get(줄.tc_id) ?? '');
      await pool.query(`UPDATE bts_test_fix SET pr_url = $2, summary = $3, state = 'WAIT_MERGE', updated_at = now() WHERE id = $1`, [줄.id, prUrl, 줄요약 === '' ? null : 줄요약]);
    } else if (끝.끝 === 'QUEUED') {
      다시넣을.push({ 줄, 수정: 끝.수정 });
    } else {
      // PR 주소를 비워 둔다 — 반영 뒤 복원(제외복원)이 이 줄을 PR 에 들지 않은 줄로 찾는다
      await pool.query(`UPDATE bts_test_fix SET pr_url = NULL, state = $2, reason = $3, updated_at = now() WHERE id = $1`, [줄.id, 끝.끝, 끝.끝 === 'FAILED' ? 끝.까닭 : null]);
    }
  }
  const 든줄 = (
    await pool.query<{ issue_key: string; tc_id: string }>(
      `SELECT issue_key, tc_id FROM bts_test_fix WHERE request_id = $1 AND pr_url = $2 AND issue_key IS NOT NULL ORDER BY issue_key, id`,
      [뿌리번호, prUrl],
    )
  ).rows;
  const 든이슈 = [...new Set(든줄.map((r) => r.issue_key))];
  // 바퀴 전 요청(줄 없음)은 이슈 하나라 전체 요약이 그 이슈 것이다
  const 이슈요약 = (issueKey: string) =>
    고친곳 === null || !든이슈.includes(issueKey)
      ? 요약
      : 빈자리([...new Set(든줄.filter((r) => r.issue_key === issueKey).flatMap((r) => 고친곳.get(r.tc_id) ?? []))].join(' · ').slice(0, 요약상한));
  const 키들 = 든이슈.length > 0 || 줄들.length > 0 ? 든이슈 : typeof 고침?.issueKey === 'string' ? [고침.issueKey] : [];
  const 기획서 = 기획서변경읽기(결과);
  const 필드 = (await pool.query<{ test_fix_field: string | null }>('SELECT test_fix_field FROM bts_link WHERE project_id = $1', [프로젝트])).rows[0]?.test_fix_field ?? null;
  let 넣음 = false;
  for (const issueKey of 키들) {
    // 주소 뒤가 줄 끝이거나 글 끝일 때만 같은 PR 이다 — …/pull/1 이 …/pull/12 댓글에 걸리지 않게
    const 보냈나 = async (kind: 'COMMENT' | 'FIELD') =>
      ((
        await pool.query(
          `SELECT 1 FROM bts_outbox WHERE project_id = $1 AND kind = $4 AND issue_key = $2
              AND (strpos(payload::text, '"' || $3 || '"') > 0 OR strpos(payload->>'body', $3 || E'\n') > 0 OR right(payload->>'body', length($3)) = $3)`,
          [프로젝트, issueKey, prUrl, kind],
        )
      ).rowCount ?? 0) > 0;
    if (!(await 보냈나('COMMENT'))) {
      // 번호는 아래 줄 주소에 보인다 — 머리에 "#729 을"처럼 넣으면 조사가 숫자 읽기와 어긋난다(BTS-F10-09 시험)
      const 머리 = '테스트 수정 PR 을 열었어요';
      const 기획서줄 = 기획서.length === 0 ? '' : `\n기획서 변경 ${String(기획서.length)}건(${기획서.join(' · ')})`;
      const 글 = 이슈요약(issueKey);
      await 보낼줄넣기({ projectId: 프로젝트, kind: 'COMMENT', issueKey, payload: { body: `${글 === '' ? 머리 : `${머리} — ${글}`}${기획서줄}\n${prUrl}` } });
      넣음 = true;
    }
    // 필드는 바퀴의 줄이 있을 때만 — 자동 설정이 필드를 못 만든 연결은 건너뛴다. 댓글 뒤에 넣는다: 쓰기 문이 막아(403) 그만둬도 댓글은 이미 갔다
    if (든이슈.includes(issueKey) && 필드 !== null && 필드 !== '' && !(await 보냈나('FIELD'))) {
      await 보낼줄넣기({ projectId: 프로젝트, kind: 'FIELD', issueKey, payload: { customFields: { [필드]: prUrl } } });
      넣음 = true;
    }
  }
  // 대기열에 다시 넣는 줄은 PR 댓글 뒤에 둔다 — 이슈에서 "PR 을 열었어요" 다음에 안내가 보이게. 수정 내용은 요청 번호를 떼기 전에 다 가린다(가림이 그 요청의 줄로 비밀값을 모은다)
  const 가린 = await Promise.all(다시넣을.map(async (x) => ({ ...x, 수정: await 요약가리기(뿌리번호, x.수정) })));
  for (const x of 가린) await 먼저반영대기(x.줄, x.수정, 뿌리번호);
  return 넣음;
}
