// 묶음 작성의 케이스마다 끝 — 결과의 파일 · 케이스 끝으로 PR 에 넣을 줄과 끝낼 줄을 가르고, 끝낸 줄의 이슈는 반영(또는 작성 종료) 뒤에 복원한다 (도메인/BTS §3.12 "테스트 수정 묶음" 6 · 7)
// PR 열림(testFix.ts) · 60초 점검(testFixSweep.ts) · 반영 뒤 다시 실행(testFixRerun.ts)이 부른다

import type { Pool } from 'pg';

import { 가린다, 긴것부터, 항목비밀 } from '../execution/trial.js';
import { BTS부르기, type 부르기함수 } from './client.js';
import { 까닭글, 케이스끝읽기, 파일끝틀 } from './gameFixShared.js';
import { 닫힌복원글, 닫힌줄인가, 도는상태, 되돌림넣기, 이슈잠그고, 이슈확인, 종류칸, 줄넣기, type 이슈자리 } from './testFixIssue.js';
import { 사람확인글 } from './testFixView.js';

async function db(): Promise<Pool> {
  const { pool } = await import('../db/index.js');
  return pool;
}

/**
 * 고친 곳 · 해 본 것 글을 그 요청 줄들의 실패 실행 비밀값으로 가린다. 밖으로 나가는 댓글은 증적 가림을 거친다(도메인/BTS "테스트 수정 바퀴" 8).
 * 비밀값은 그 요청 번호가 적힌 줄로 모으니 요청 번호를 떼기 전에 부른다
 */
export async function 요약가리기(뿌리번호: number, 요약: string): Promise<string> {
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

export const 고칠곳없음 = '수정할 곳을 찾지 못했어요';
export const 흔들림글 = '수정 전 실행에서 통과해 수정하지 않았어요. 흔들리는 테스트로 보여요';

export const 먼저반영글 = '기대 결과를 변경하는 수정은 다음 정각에 기획서 변경과 함께 따로 PR 을 열어요. 그 PR 은 사람이 반영해요';

/** QUEUED 는 기대 결과가 그대로인 파일을 먼저 반영하려고 PR 에서 뗀 케이스다(PRD_WAIT). 수정은 그 케이스의 수정 내용이다 */
export type 케이스끝 = { 끝: 'IN_PR' } | { 끝: 'FLAKY' } | { 끝: 'FAILED'; 까닭: string } | { 끝: 'QUEUED'; 수정: string };

/** 뺀 파일 케이스의 까닭 — 자식이 남긴 해 본 것을 뒤에 붙인다. 다음 묶음이 prior 로 이어받는다. 이전 에이전트는 note 에 까닭 글을 그대로 실어 그때는 까닭 글만이다 (도메인/BTS §3.12 "테스트 수정 묶음" 4) */
const 제외까닭 = (글: string, 해본: string | undefined): string => (해본 === undefined || 해본 === '' || 해본 === 글 ? 글 : `${글} — ${해본}`.slice(0, 300));

/**
 * result.testFix 의 files · cases 에서 케이스마다 끝 — 뺀 파일의 케이스는 그 까닭으로 FAILED, 수정 전 통과는 FLAKY, 수정할 곳 없음은 FAILED.
 * 둘 다 없으면 null — 이전 버전 에이전트라 PR 하나를 통째로 본다(지금 규칙). 표에 없는 케이스는 PR 에 든 것으로 본다
 */
export function 케이스끝들(결과: unknown): Map<string, 케이스끝> | null {
  const 칸 = (결과 as { testFix?: { files?: unknown } } | null)?.testFix;
  const 파일 = 파일끝틀.safeParse(칸?.files);
  const 케이스 = 케이스끝읽기(결과);
  if (!파일.success && 케이스 === null) return null;
  const 끝 = new Map<string, 케이스끝>();
  for (const c of 케이스 ?? []) {
    if (c.outcome === 'FLAKY') 끝.set(c.tcId, { 끝: 'FLAKY' });
    else if (c.outcome === 'NOT_FOUND') 끝.set(c.tcId, { 끝: 'FAILED', 까닭: c.note === undefined || c.note === '' ? 고칠곳없음 : `${고칠곳없음} — ${c.note}` });
  }
  // 파일 판정이 이긴다 — 뺀 파일의 케이스는 에이전트가 NOT_FOUND 로도 싣지만 까닭은 파일 쪽이 정확하다
  const 해본 = new Map((케이스 ?? []).map((c) => [c.tcId, c]));
  for (const f of 파일.success ? 파일.data : []) {
    if (f.outcome !== 'DROPPED' || f.why === undefined) continue;
    for (const t of f.tcIds) {
      const c = 해본.get(t);
      if (끝.get(t)?.끝 !== 'FLAKY') 끝.set(t, f.why === 'PRD_WAIT' ? { 끝: 'QUEUED', 수정: (c?.fix ?? c?.note ?? '').trim() } : { 끝: 'FAILED', 까닭: 제외까닭(까닭글[f.why], c?.note) });
    }
  }
  return 끝;
}

/**
 * PRD_WAIT 를 실은 결과가 나눌 수 있는 묶음의 것인가 — Issue Bunker 묶음이고 personMerge 가 아닐 때만 쓴다. 게임 · 남은 Fail · personMerge 묶음이 실으면 틀린 결과다 (도메인/BTS §7 "테스트 수정 묶음")
 */
export function 먼저반영맞나(params: unknown, 값: unknown): boolean {
  const files = (값 as { files?: unknown } | null)?.files;
  if (!Array.isArray(files) || !files.some((f) => (f as { why?: unknown } | null)?.why === 'PRD_WAIT')) return true;
  const 고침 = (params as { testFix?: { issues?: unknown; personMerge?: unknown } } | null)?.testFix;
  return Array.isArray(고침?.issues) && 고침.issues.length > 0 && 고침.personMerge !== true;
}

/**
 * PR 에서 뗀 케이스의 줄을 대기열에 다시 넣는다 — held 의 EXPECTED_CHANGED 가 다시 넣은 줄 표시이고 reason 이 앞 수정 내용이다. 요청 번호를 떼어 이번 묶음의 정리에 들지 않는다.
 * 다음 정각 묶기가 그 줄만 묶고 personMerge 를 싣는다(testFixBatch.ts). 이슈에는 안내 댓글을 이번 줄이 생긴 뒤 한 번만 단다 (도메인/BTS §3.12 "테스트 수정 묶음" 6 "먼저 반영").
 * 같은 이슈에 이번 묶음에서 PR 없이 끝난 줄(FAILED · FLAKY)이 있으면 반영 뒤 복원이 이슈를 사람에게 돌려주며 도는 줄을 그만둔다(아래 제외복원). 그때는 다시 넣지 않고 FAILED 로 끝내 그 복원 댓글에 같이 싣는다. 닫기 사유 이슈는 상태를 안 바꿔 그대로 다시 넣는다
 */
export async function 먼저반영대기(줄: { id: string; project_id: string; issue_key: string }, 수정: string, 뿌리번호: number): Promise<void> {
  await 이슈잠그고(줄.project_id, 줄.issue_key, async (손) => {
    const 끝난 = await 손.query<{ from: string | null }>(
      `SELECT ${종류칸} FROM bts_test_fix f WHERE f.request_id = $1 AND f.project_id = $2 AND f.issue_key = $3 AND f.pr_url IS NULL AND f.state IN ('FAILED', 'FLAKY') LIMIT 1`,
      [뿌리번호, 줄.project_id, 줄.issue_key],
    );
    if (끝난.rows.some((x) => !닫힌줄인가(x.from))) {
      await 손.query(`UPDATE bts_test_fix SET state = 'FAILED', pr_url = NULL, reason = $2, updated_at = now() WHERE id = $1 AND state IN ('FIXING', 'WAIT_MERGE')`, [
        줄.id,
        제외까닭(까닭글.EXPECTED_CHANGED, 수정),
      ]);
      return;
    }
    const r = await 손.query<{ created_at: Date }>(
      `UPDATE bts_test_fix SET state = 'QUEUED', pr_url = NULL, request_id = NULL, held = '{EXPECTED_CHANGED}', reason = $2, updated_at = now()
        WHERE id = $1 AND state IN ('FIXING', 'WAIT_MERGE') RETURNING created_at`,
      [줄.id, 수정 === '' ? null : 수정.slice(0, 300)],
    );
    const 생김 = r.rows[0]?.created_at;
    if (생김 === undefined) return;
    const 보냄 = await 손.query(
      `SELECT 1 FROM bts_outbox WHERE project_id = $1 AND issue_key = $2 AND kind = 'COMMENT' AND payload->>'body' = $3 AND created_at >= $4`,
      [줄.project_id, 줄.issue_key, 먼저반영글, 생김],
    );
    if ((보냄.rowCount ?? 0) === 0) await 줄넣기(손, 줄.project_id, 'COMMENT', 줄.issue_key, { body: 먼저반영글 });
  });
}

/** 끝낸 줄의 복원 댓글 — [테스트 수정] 줄은 사람 확인 글, 닫기 사유 줄은 상태를 안 바꾸는 알림 글이다 */
function 복원글(종류: string | null | undefined, state: string, 까닭: string | null): string {
  if (state === 'FLAKY') return 흔들림글;
  return 닫힌줄인가(종류) ? 닫힌복원글(까닭 ?? 고칠곳없음) : `${사람확인글} — ${까닭 ?? 고칠곳없음}`;
}

interface 끝낸줄 extends 이슈자리 {
  id: string;
  project_id: string;
  issue_key: string;
  state: string;
  reason: string | null;
  moved_by_id: string | null;
  created_at: Date;
}

/**
 * 그 요청에서 PR 에 들지 않고 끝난 Issue Bunker 줄(FAILED · FLAKY · PR 주소 없음)의 이슈를 복원한다 — 반영이 끝났거나 작성이 PR 없이 끝난 뒤에 부른다.
 * [테스트 수정] 이슈는 [QA 검토]로 옮기고 담당자를 되돌린 뒤 줄마다 까닭 댓글, 같은 이슈의 다른 도는 줄은 그만둔다. 닫기 사유 이슈는 댓글만이다.
 * 같은 글을 이미 넣었으면 건너뛰어 여러 번 불러도 한 번이다. 사람이 이슈를 옮겼으면 아무것도 안 보낸다
 */
// ponytail: Issue Bunker 에 못 닿은 이슈는 그 요청의 반영 기다림 줄이 남아 있는 동안만 60초 점검이 다시 부른다. 줄이 다 끝난 뒤 못 닿으면 댓글이 빠진다
export async function 제외복원(뿌리번호: number | string, 부르기: 부르기함수 = BTS부르기): Promise<void> {
  const pool = await db();
  const 줄들 = (
    await pool.query<끝낸줄>(
      `SELECT f.id, f.project_id, f.issue_key, f.state, f.reason, f.moved_by_id, f.created_at, l.base_url, l.bot_username, l.status_map, l.resolution_map, ${종류칸}
         FROM bts_test_fix f LEFT JOIN bts_link l ON l.project_id = f.project_id
        WHERE f.request_id = $1 AND f.issue_key IS NOT NULL AND f.pr_url IS NULL AND f.state IN ('FAILED', 'FLAKY')
        ORDER BY f.id`,
      [뿌리번호],
    )
  ).rows;
  const 이슈들 = new Map<string, 끝낸줄[]>();
  for (const x of 줄들) 이슈들.set(x.issue_key, [...(이슈들.get(x.issue_key) ?? []), x]);
  for (const [키, 묶음] of 이슈들) {
    const 첫 = 묶음[0]!;
    // 이번 회차 줄이 생긴 뒤 보낸 댓글만 본다. 사람이 다시 옮긴 이슈가 앞 회차와 같은 이유로 또 끝나면 같은 글이 이미 있어 복원을 통째로 건너뛰었다(운영 MDQ 8건, 2026-12-11)
    const 보냄 = new Set(
      (
        await pool.query<{ body: string }>(
          `SELECT payload->>'body' AS body FROM bts_outbox WHERE project_id = $1 AND issue_key = $2 AND kind = 'COMMENT' AND created_at >= $3`,
          [첫.project_id, 키, 첫.created_at],
        )
      ).rows.map((r) => r.body),
    );
    // 되돌리기(testFixRerun.ts)로 끝난 줄은 까닭 그대로 댓글이 이미 갔다 — 다시 복원하지 않는다
    const 글들 = [...new Set(묶음.filter((x) => x.reason === null || !보냄.has(x.reason)).map((x) => 복원글(x.from, x.state, x.reason)))].filter((g) => !보냄.has(g));
    if (글들.length === 0) continue;
    // 되돌리기 전에도 다시 읽는다 — 사람이 옮긴 이슈를 [QA 검토]로 끌어오지 않게 ("테스트 수정 바퀴" 6)
    if ((await 이슈확인(첫, 부르기)) !== '이어감') continue;
    await 이슈잠그고(첫.project_id, 키, async (손) => {
      if (닫힌줄인가(첫.from)) {
        for (const g of 글들) await 줄넣기(손, 첫.project_id, 'COMMENT', 키, { body: g });
        return;
      }
      await 손.query(
        `UPDATE bts_test_fix SET state = 'GAVE_UP', reason = '같은 이슈의 다른 테스트를 되돌렸어요', updated_at = now() WHERE project_id = $1 AND issue_key = $2 AND state = ANY($3)`,
        [첫.project_id, 키, 도는상태],
      );
      await 되돌림넣기(손, 첫.project_id, 키, 첫.status_map?.QA_REVIEW ?? '', 첫.moved_by_id, 글들[0]!);
      for (const g of 글들.slice(1)) await 줄넣기(손, 첫.project_id, 'COMMENT', 키, { body: g });
    });
  }
}
