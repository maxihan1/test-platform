// BTS 「테스트 수정」 고침 PR 의 병합 — 세 조건이 맞으면 Commander 가 반영을 세우고, 아니면 이슈에 「사람 확인이 필요해요」 (도메인/BTS §3.12 「테스트 수정 바퀴」 3 · 결정 24)
// 반영은 사람 통로와 같은 머지세우기를 요청한 사람 `bts` 로 부른다 — 보류 · 겹침 · 최신 실행 판정을 따로 두지 않는다

import type { Pool, PoolClient } from 'pg';

import { 머지세우기 } from '../authoring/merge.js';
import { 뿌리잠그고 } from '../authoring/history.js';
import { 한건 } from '../authoring/store.js';
import { BTS부르기, type 부르기함수 } from './client.js';
import { BTS요청자 } from './close.js';
import { 게임수정요청자, 기획서변경읽기, 까닭글 } from './gameFixShared.js';
import { 걸린까닭읽기 } from './testFix.js';
import { 그만두기, 이슈확인, 종류칸, type 이슈자리 } from './testFixIssue.js';
import { 댓글한번 } from './testFixQueue.js';
import { 사람확인글 } from './testFixView.js';

// 기획서를 변경한 PR 은 사람이 반영한다 — 이슈에 댓글을 달 수 있는 사람이면 누구나 기대 결과 변경을 요구할 수 있다 ("테스트 수정 묶음" 6)
const 기획서변경글 = '기획서가 변경돼 사람이 반영해야 해요';

// 머지세우기가 막은 까닭 — 사람이 테스트 작성 화면에서 풀 일이다
const 막힘글: Record<string, string> = {
  HELD_OPEN: '입력이 필요한 케이스가 남았어요',
  HELD_UNKNOWN: '입력이 필요한 케이스가 몇 건인지 모르는 작성이에요',
  CONFLICT_OPEN: '중복 케이스를 아직 선택하지 않았어요',
  BAD_ENV: '반영할 대상 서버를 선택하지 못했어요',
};

async function db(): Promise<Pool> {
  const { pool } = await import('../db/index.js');
  return pool;
}

// 이슈들이 비고 게임이 참이면 게임 줄이다 — 이슈가 없어 댓글 대신 줄에 까닭을 적는다. 묶음은 이슈가 여럿이다
type 판정끝 = { 끝: 'AUTO' | null } | { 끝: 'PERSON'; projectId: number; 이슈들: string[]; 게임: boolean; 까닭: string[] };

/**
 * 고침 작성(요청번호 — 끝난 그 실행)이 PR 을 연 뒤 한 번. 그 PR 의 병합 기다림 줄이 없으면(바퀴 전 요청 · 사람이 이슈를 옮김 · 이미 반영함) 아무것도 안 한다.
 * 걸린 까닭을 줄에 적고, 비었으면 반영을 세워 merge AUTO. 걸렸거나 반영을 못 세우면 「사람 확인이 필요해요 — <까닭>」 댓글(같은 글은 한 번) — 사람이 지금처럼 반영한다.
 * 도는 실행이 있거나 뒤에 실행이 더 있으면 그 PR 은 옛것이라 넘긴다 — 뒤 실행이 끝날 때 다시 판정한다.
 * 줄 적기와 반영 세우기는 뿌리 잠금 안에서 — 사이에 사람 반영이 끼어 같은 PR 에 반영이 둘 서지 않게
 */
export async function 테스트수정병합판정(
  요청번호: number,
  서비스: number,
  뿌리번호: number,
  prUrl: string,
  결과: unknown,
  부르기: 부르기함수 = BTS부르기,
): Promise<'AUTO' | 'PERSON' | null> {
  const 걸림 = 걸린까닭읽기(결과);
  const 기획서 = 기획서변경읽기(결과).length > 0;
  // 반영을 세우기 전에 이슈를 다시 읽는다 — 사람이 옮겼으면 그만, Issue Bunker 에 못 닿으면 60초 점검이 다시 판정한다(testFixRerun.ts) ("테스트 수정 바퀴" 6)
  if (걸림.length === 0 && !기획서) {
    const 줄들 = (
      await (await db()).query<이슈자리 & { id: string }>(
        `SELECT f.id, f.issue_key, l.base_url, l.bot_username, l.status_map, l.resolution_map, ${종류칸}
           FROM bts_test_fix f LEFT JOIN bts_link l ON l.project_id = f.project_id
          WHERE f.request_id = $1 AND f.pr_url = $2 AND f.state = 'WAIT_MERGE' AND f.merge IS NULL ORDER BY f.id`,
        [뿌리번호, prUrl],
      )
    ).rows;
    if (줄들[0] === undefined) return null;
    // 묶음은 이슈가 여럿이다 — 이슈마다 읽어 사람이 옮긴 이슈의 줄만 놓는다. 하나라도 못 닿으면 다음 점검에서 다시 본다
    const 이슈별 = new Map<string | null, (이슈자리 & { id: string })[]>();
    for (const 줄 of 줄들) 이슈별.set(줄.issue_key, [...(이슈별.get(줄.issue_key) ?? []), 줄]);
    const 놓을: { id: string; 까닭: string }[] = [];
    for (const 묶음 of 이슈별.values()) {
      const 확인 = await 이슈확인(묶음[0]!, 부르기);
      if (확인 === '다시') return null;
      if (확인 !== '이어감') for (const 줄 of 묶음) 놓을.push({ id: 줄.id, 까닭: 확인.그만 });
    }
    for (const x of 놓을) await 그만두기(x.id, x.까닭);
    if (놓을.length === 줄들.length) return null;
  }
  const 판정 = await 뿌리잠그고(뿌리번호, async (손): Promise<판정끝> => {
    const 적은 = (
      await 손.query<{ project_id: string; issue_key: string | null }>(
        `UPDATE bts_test_fix SET held = $3, updated_at = now() WHERE request_id = $1 AND pr_url = $2 AND state = 'WAIT_MERGE' AND merge IS NULL RETURNING project_id, issue_key`,
        [뿌리번호, prUrl, 걸림],
      )
    ).rows;
    const 줄 = 적은[0];
    if (줄 === undefined) return { 끝: null };
    const 이슈들 = [...new Set(적은.flatMap((x) => (x.issue_key === null ? [] : [x.issue_key])))].sort();
    const 사람에게 = (까닭: string[]): 판정끝 => ({ 끝: 'PERSON', projectId: Number(줄.project_id), 이슈들, 게임: 적은.some((x) => x.issue_key === null), 까닭 });
    if (걸림.length > 0 || 기획서) return 사람에게([...걸림.map((k) => 까닭글[k]), ...(기획서 ? [기획서변경글] : [])]);
    const 행 = await 한건(요청번호, 손);
    if (행 === null) return { 끝: null };
    const { 누가, 이름 } = 줄.issue_key === null ? { 누가: 게임수정요청자.누가, 이름: 게임수정요청자.이름 } : BTS요청자(줄.issue_key);
    // 결정 진행(decisionRun.ts)과 같다 — 대상 서버를 묻는 반영이면 그 작성의 대상 서버로 한 번 더
    let 세움 = await 머지세우기(손, 행, 서비스, undefined, { username: 누가, displayName: 이름 });
    if ('error' in 세움 && 세움.error === 'BAD_ENV' && !행.compare && 행.env !== null) 세움 = await 머지세우기(손, 행, 서비스, 행.env, { username: 누가, displayName: 이름 });
    if (!('error' in 세움)) {
      await 손.query(`UPDATE bts_test_fix SET merge = 'AUTO', updated_at = now() WHERE request_id = $1 AND pr_url = $2 AND state = 'WAIT_MERGE'`, [뿌리번호, prUrl]);
      return { 끝: 'AUTO' };
    }
    if (세움.error === 'RUN_ACTIVE' || 세움.error === 'NOT_LATEST') return { 끝: null };
    return 사람에게([막힘글[세움.error] ?? '자동 반영을 세우지 못했어요']);
  });
  if (판정.끝 === 'PERSON') {
    if (판정.게임) await 까닭적기(뿌리번호, 판정.까닭);
    for (const 키 of 판정.이슈들) await 댓글한번(판정.projectId, 키, `${사람확인글} — ${판정.까닭.join(' · ')}\n${prUrl}`);
  }
  return 판정.끝;
}

/** 게임 줄은 이슈 댓글이 없다 — 사람 확인이 필요한 까닭을 그 요청의 병합 기다림 줄에 적는다(같은 글은 한 번) */
export async function 까닭적기(뿌리번호: number, 까닭들: string[]): Promise<void> {
  for (const 글 of 까닭들) {
    await (await db()).query(
      `UPDATE bts_test_fix SET person_why = array_append(person_why, $2::text), updated_at = now()
        WHERE request_id = $1 AND issue_key IS NULL AND state = 'WAIT_MERGE' AND NOT ($2::text = ANY(person_why))`,
      [뿌리번호, 글],
    );
  }
}

/**
 * 반영이 끝나면 누가 병합했는지 적는다 — 그 반영을 세운 사람이 `bts` 면 AUTO, 아니면 PERSON. 반영과 같은 트랜잭션.
 * 세울 때 적은 AUTO 도 덮는다 — 자동 반영이 실패해 사람이 다시 반영했으면 사람이 한 것이다
 */
export async function 반영한사람적기(손: PoolClient, 뿌리번호: number, 반영요청자: string): Promise<void> {
  await 손.query(`UPDATE bts_test_fix SET merge = $2, updated_at = now() WHERE request_id = $1 AND state = 'WAIT_MERGE'`, [
    뿌리번호,
    반영요청자 === BTS요청자('').누가 || 반영요청자 === 게임수정요청자.누가 ? 'AUTO' : 'PERSON',
  ]);
}

/**
 * Commander 가 세운 반영이 실패 · 멈춤으로 끝나면 「사람 확인이 필요해요 — 자동 반영이 실패했어요」(같은 글은 한 번).
 * 줄은 병합 기다림 그대로라 사람이 테스트 작성 화면에서 반영하면 다시 실행으로 이어진다 — 되돌리면 PR 을 고쳐 반영해도 이슈가 안 닫힌다
 */
export async function 자동반영실패(뿌리번호: number): Promise<void> {
  const 줄들 = await (await db()).query<{ project_id: string; issue_key: string | null; pr_url: string }>(
    `SELECT project_id, issue_key, pr_url FROM bts_test_fix WHERE request_id = $1 AND state = 'WAIT_MERGE' AND merge = 'AUTO' AND pr_url IS NOT NULL`,
    [뿌리번호],
  );
  for (const 줄 of 줄들.rows) {
    if (줄.issue_key === null) await 까닭적기(뿌리번호, ['자동 반영이 실패했어요']);
    else await 댓글한번(Number(줄.project_id), 줄.issue_key, `${사람확인글} — 자동 반영이 실패했어요\n${줄.pr_url}`);
  }
}
