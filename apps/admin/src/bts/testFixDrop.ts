// 묶음 작성의 케이스마다 끝 — 결과의 파일 · 케이스 끝으로 PR 에 넣을 줄과 끝낼 줄을 가르고, 끝낸 줄의 이슈는 반영(또는 작성 종료) 뒤에 복원한다 (도메인/BTS §3.12 "테스트 수정 묶음" 6 · 7)
// PR 열림(testFix.ts) · 60초 점검(testFixSweep.ts) · 반영 뒤 다시 실행(testFixRerun.ts)이 부른다

import type { Pool } from 'pg';

import { BTS부르기, type 부르기함수 } from './client.js';
import { 까닭글, 케이스끝읽기, 파일끝틀 } from './gameFixShared.js';
import { 닫힌복원글, 닫힌줄인가, 도는상태, 되돌림넣기, 이슈잠그고, 이슈확인, 종류칸, 줄넣기, type 이슈자리 } from './testFixIssue.js';
import { 사람확인글 } from './testFixView.js';

async function db(): Promise<Pool> {
  const { pool } = await import('../db/index.js');
  return pool;
}

export const 고칠곳없음 = '수정할 곳을 찾지 못했어요';
export const 흔들림글 = '수정 전 실행에서 통과해 수정하지 않았어요. 흔들리는 테스트로 보여요';

export type 케이스끝 = { 끝: 'IN_PR' } | { 끝: 'FLAKY' } | { 끝: 'FAILED'; 까닭: string };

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
  const 해본 = new Map((케이스 ?? []).map((c) => [c.tcId, c.note]));
  for (const f of 파일.success ? 파일.data : []) {
    if (f.outcome === 'DROPPED' && f.why !== undefined) for (const t of f.tcIds) if (끝.get(t)?.끝 !== 'FLAKY') 끝.set(t, { 끝: 'FAILED', 까닭: 제외까닭(까닭글[f.why], 해본.get(t)) });
  }
  return 끝;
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
