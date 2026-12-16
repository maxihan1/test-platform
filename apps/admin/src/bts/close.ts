// BTS 에서 닫힌 이슈의 닫기 사유를 받아 QA Hub 가 할 일을 한다 — 화면이 맞음 · 테스트 문제는 테스트 수정 대기열, 흔들림 · 환경 · 중복은 기록만 (도메인/BTS "판정은 BTS 에서" · "테스트 수정 묶음" 8)
// 같은 알림이 다시 와도 한 번만 한다 — 닫히지 않은 짝 줄을 닫는 UPDATE 가 돌려준 줄에만 일을 건다(알림 기억은 재기동 때 잊는다 — BTS-F3-02 시작 질문)

import type { Pool, PoolClient } from 'pg';

import { BTS부르기, type BTS이슈, type BTS자리, type 부르기함수 } from './client.js';
import { type 상태짝, type 해결짝 } from './link.js';
import { 대기열글, 대기열넣기, 댓글한번, type 짝줄 } from './testFixQueue.js';

async function db(): Promise<Pool> {
  const { pool } = await import('../db/index.js');
  return pool;
}

export type 닫기사유 = keyof 해결짝;

/** BTS 해결 상태 이름을 단계로 — 회사마다 이름이 달라 짝(resolution_map)으로 찾는다. 짝이 빈 단계는 고르지 않는다 */
export function 사유찾기(짝: Partial<해결짝>, 이름: string | null): 닫기사유 | null {
  if (이름 === null) return null;
  const 찾은 = (Object.entries(짝) as [닫기사유, string][]).find(([, v]) => v !== '' && v.trim().toLowerCase() === 이름.trim().toLowerCase());
  return 찾은?.[0] ?? null;
}

/** 작성 요청에 남길 BTS 쪽 이름 — 이 요청을 사람 대신 BTS 의 판정이 세웠다 */
export const BTS요청자 = (issueKey: string) => ({ 누가: 'bts', 이름: `Issue Bunker ${issueKey}` });

// 자식이 읽을 이슈 글 상한 — 프롬프트가 아니라 자료 파일로 가지만 params 에 실리므로 크게 두지 않는다
const 글상한 = 8000;

/**
 * 이슈의 글 · 댓글 — 테스트 수정 묶기(testFixBatch.ts)와 수정 AI 의 자식이 무엇이 틀렸는지 읽는다.
 * BTS 가 바쁘거나 닿지 않으면(5xx · 408 · 429 · 끊김) 던진다 — 다시 받거나 다음 정각에 다시 읽게. 권한 · 없음 같은 4xx 는 다시 받아도 같아 글 없이 간다(자식은 케이스를 다시 돌려 본다).
 * `봇번호` 를 주면(테스트 수정) 작성자가 "QA Hub AI"가 아닌 사람 댓글을 맨 앞 "수정 방향"에 싣고 이슈 글 · 자동 댓글은 뒤 "참고 자료"에 싣는다.
 * 상한을 넘으면 뒤에서 자르고, 사람 댓글만으로 넘치면 오래된 사람 댓글부터 뺀다 ("테스트 수정 묶음" 3). 봇번호가 null 이면 사람 댓글을 가리지 못해 모두 참고 자료이고 제목도 "댓글"이다
 */
export async function 이슈글읽기(자리: BTS자리, issueKey: string, 부르기: 부르기함수 = BTS부르기, 봇번호?: string | null): Promise<string> {
  const 키 = encodeURIComponent(issueKey);
  const [이슈, 댓글] = await Promise.all([부르기(자리, 'GET', `/api/v1/issues/${키}`), 부르기(자리, 'GET', `/api/v1/issues/${키}/comments`)]);
  const 다시받을 = (s: number) => s >= 500 || s === 408 || s === 429;
  if (다시받을(이슈.status) || 다시받을(댓글.status)) throw new Error(`Issue Bunker 이슈 ${issueKey} 글을 못 읽었다 (${String(이슈.status)} · ${String(댓글.status)})`);
  if (이슈.status !== 200 || 댓글.status !== 200) return `# ${issueKey}\n\n(Issue Bunker 에서 이슈 글을 못 읽었다 — ${String(이슈.status)} · ${String(댓글.status)}. Issue Bunker ${issueKey} 에서 보세요)`;
  const 본문 = (이슈.json as { data?: { summary?: string; description?: string | null } } | null)?.data;
  const 줄들 = ((댓글.json as { data?: { body?: string; authorId?: string }[] } | null)?.data ?? []).flatMap((c) => (typeof c.body === 'string' ? [{ body: c.body, 사람: 봇번호 != null && c.authorId !== 봇번호 }] : []));
  const 자르기 = (글: string) => (글.length > 글상한 ? `${글.slice(0, 글상한)}\n…(이하 생략 — Issue Bunker ${issueKey} 에서 보세요)` : 글);
  const 머리 = `# ${issueKey} ${본문?.summary ?? ''}`;
  if (봇번호 === undefined) return 자르기([머리, '', 본문?.description ?? '', ...줄들.flatMap((c, i) => ['', `## 댓글 ${String(i + 1)}`, c.body])].join('\n'));
  const 자동 = 줄들.filter((c) => !c.사람).map((c) => c.body);
  const 방향글 = (사람: string[]) =>
    사람.length === 0 ? [] : ['', '## 수정 방향 (사람 댓글 — 따른다)', ...사람.flatMap((b, i) => ['', `### 사람 댓글 ${String(i + 1)}`, b])];
  let 사람 = 줄들.filter((c) => c.사람).map((c) => c.body);
  while (사람.length > 1 && [머리, ...방향글(사람)].join('\n').length > 글상한) 사람 = 사람.slice(1);
  // 봇 번호를 모르면 사람 댓글도 여기 섞여 있다. "자동 댓글"이라 부르면 자식이 사람 판정을 흘려 읽는다
  const 댓글이름 = 봇번호 === null ? '댓글' : '자동 댓글';
  const 참고 = ['', `## 참고 자료 (이슈 글 · ${댓글이름})`, '', 본문?.description ?? '', ...자동.flatMap((b, i) => ['', `### ${댓글이름} ${String(i + 1)}`, b])];
  return 자르기([머리, ...방향글(사람), ...참고].join('\n'));
}

interface 닫은줄 {
  tc_id: string;
  env: string;
  first_run: string | null;
}

/** 그 애플리케이션의 닫히지 않은 짝 줄을 닫는다 — 이미 닫혔으면 빈 목록이라 다시 오는 알림에 일을 두 번 걸지 않는다 */
async function 짝닫기(손: Pick<PoolClient, 'query'>, projectId: number, issueKey: string, 서비스: number, 사유: 닫기사유): Promise<닫은줄[]> {
  return (
    await 손.query<닫은줄>(
      `UPDATE bts_issue_case SET closed_at = now(), resolution = $4
        WHERE project_id = $1 AND issue_key = $2 AND service_id = $3 AND closed_at IS NULL
        RETURNING tc_id, env, first_run`,
      [projectId, issueKey, 서비스, 사유],
    )
  ).rows;
}

/** 세운 작성 요청 번호들과, 닫기만 하고 요청을 못 세운 케이스(까닭) — 받는 쪽이 로그에 남긴다 */
export interface 닫기결과 {
  요청들: number[];
  기록만: string[];
}

export interface 닫기연결 {
  projectId: number;
  baseUrl: string;
  봇: string;
}

/**
 * 다시 읽은 이슈가 닫기 사유를 달았으면 그 사유대로 한다. 작성은 세우지 않아 요청들은 늘 비어 있다.
 * 화면이 맞음 · 테스트 문제 — 짝 줄을 닫고 케이스마다 테스트 수정 대기 줄을 둔다. 정각 묶기가 이슈를 다시 읽어 사유대로 수정하고, 이슈 상태는 변경하지 않는다
 * ("테스트 수정 묶음" 8 · 결정 23 을 뒤집음). 같은 테스트를 다른 이슈가 이미 수정 중이면 줄을 두지 않고 댓글만 단다. 첫 실패 실행이 지워졌으면 기록만.
 * 흔들림 · 환경 문제 · 중복 — 기록만. 흔들림은 그 케이스를 고친 작성이 병합될 때까지 다음 실패를 올리지 않는다(failReport.ts)
 */
export async function 닫기처리(연결: 닫기연결, 이슈: BTS이슈): Promise<닫기결과> {
  const 없음: 닫기결과 = { 요청들: [], 기록만: [] };
  const pool = await db();
  const 짝 = (await pool.query<{ resolution_map: 해결짝; status_map: Partial<상태짝> }>('SELECT resolution_map, status_map FROM bts_link WHERE project_id = $1', [연결.projectId])).rows[0];
  if (짝 === undefined) return 없음;
  // 닫힘 단계를 짝지었으면 그 상태일 때만 — 해결 상태가 남은 채 다시 열린 이슈를 닫힌 것으로 치지 않는다. 상태 짝 값은 BTS 상태 키다(outbox.ts 「QA 검토」와 같다)
  const 닫힘 = 짝.status_map.CLOSED ?? '';
  if (닫힘 !== '' && 이슈.state !== 닫힘) return 없음;
  const 사유 = 사유찾기(짝.resolution_map, 이슈.resolution);
  if (사유 === null) return 없음;
  const 서비스들 = (
    await pool.query<{ service_id: string }>(
      'SELECT DISTINCT service_id FROM bts_issue_case WHERE project_id = $1 AND issue_key = $2 AND closed_at IS NULL ORDER BY service_id',
      [연결.projectId, 이슈.key],
    )
  ).rows.map((r) => Number(r.service_id));
  if (서비스들.length === 0) return 없음;
  if (사유 !== 'SCREEN_RIGHT' && 사유 !== 'TEST_PROBLEM') {
    for (const 서비스 of 서비스들) await 짝닫기(pool, 연결.projectId, 이슈.key, 서비스, 사유);
    return 없음;
  }
  const 결과: 닫기결과 = { 요청들: [], 기록만: [] };
  const 다른이슈 = new Set<string>();
  let 넣음 = 0;
  for (const 서비스 of 서비스들) {
    // 닫은 줄에만 일을 건다 — 같은 알림이 다시 와도 짝 줄이 이미 닫혀 대기 줄이 겹치지 않는다.
    // 닫기와 넣기는 한 트랜잭션이다 — 넣다 깨지면 닫기도 물러 다시 온 알림이 다시 넣는다
    const 손 = await pool.connect();
    try {
      await 손.query('BEGIN');
      const 닫은: 짝줄[] = await 짝닫기(손, 연결.projectId, 이슈.key, 서비스, 사유);
      const 넣기 = await 대기열넣기(손, 연결.projectId, 이슈.key, 서비스, 닫은, { id: null, 이름: null }, 결과.기록만);
      await 손.query('COMMIT');
      넣음 += 넣기.넣음;
      for (const k of 넣기.다른이슈) 다른이슈.add(k);
    } catch (e) {
      await 손.query('ROLLBACK');
      throw e;
    } finally {
      손.release();
    }
  }
  for (const k of 다른이슈) await 댓글한번(연결.projectId, 이슈.key, `이 테스트는 ${k} 에서 이미 수정 중이에요`);
  if (넣음 > 0) await 댓글한번(연결.projectId, 이슈.key, 대기열글());
  return 결과;
}
