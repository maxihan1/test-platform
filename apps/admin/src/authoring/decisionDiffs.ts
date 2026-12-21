// 결정 목록 "작성 결과의 기획서와 다름" — 작성이 완료 보고(result.specDiffers)에 실은 케이스를 정식 실행 전에 이슈 등록 · PRD 수정으로 가르는 항목 (도메인/작성-결정 "작성 결과의 기획서와 다름 판정")

import type { PrdItem } from '@platform/kit';
import type { Pool } from 'pg';

import { readdir } from 'node:fs/promises';
import { join } from 'node:path';

import { artifactsDir } from '../artifactFile.js';
import { 닫기안내 } from '../bts/closeGuide.js';
import { 이슈제목 } from '../bts/failBody.js';
import type { 상태짝, 해결짝 } from '../bts/link.js';
import { 보낼줄넣기 } from '../bts/outbox.js';
import { 가린다, 긴것부터 } from '../execution/trial.js';
import { 케이스지도, 테스트비밀번호들 } from '../prd/store.js';
import { 행케이스 } from './cases.js';
import { 사슬식 } from './chainSql.js';
import type { 결정항목, 고르기 } from './decisionItems.js';
import { 진행다름, 행다름 } from './specDiffers.js';
import { db } from './store.js';

type 다름항목 = Extract<결정항목, { kind: 'DIFF' }>;
type 손 = Pick<Pool, 'query'>;

/** 판정을 기다리는 기획서와 다름 한 줄. reqs 는 커버하는 요구사항 번호다(없으면 반영된 지도에서 읽는다) */
interface 다름줄 {
  tcId: string;
  name: string;
  statement: string;
  screen: string | null;
  reqs: string[] | undefined;
}

/**
 * 뿌리마다 가장 늦은 작성 실행(반영 · 실패하거나 중단한 재작성 빼고)이 완료됐고 specDiffers 를 실었으면 그 줄들, 진행 중이고 진행 신호에 실었으면 그 줄들. 폐기한 뿌리 · 케이스 고치기 뿌리는 안 본다.
 * 이어서 작성하면 앞 실행의 줄은 사라지고 새 실행의 줄만 남는다 — 뒤 실행이 같은 결과 폴더로 다시 판정했다. 실패 · 중단한 재작성은 새 결과가 없어 앞 실행 줄을 그대로 둔다.
 * 판정은 뿌리 안 어느 실행에서 했든 그 케이스에 한 번이다 — 이어서 작성은 표시 파일을 물려받아 같은 케이스를 다시 보고하고, 진행 중 카드에서 판정한 케이스는 완료 보고에 다시 실린다
 */
async function 판정없는다름들(서비스: number): Promise<{ requestId: number; rootId: number; env: string | null; prUrl: string | null; finishedAt: string | null; running: boolean; 줄들: 다름줄[]; 판정됨: Set<string> }[]> {
  const r = await (await db()).query<{ id: string; root_id: string; status: string; env: string | null; pr_url: string | null; finished_at: Date | null; result: unknown; progress: unknown; judged: string[] }>(
    `WITH RECURSIVE ${사슬식("service_id = $1 AND source_id IS NULL AND discarded_at IS NULL AND kind = 'AUTHOR'")},
     최근 AS (
       SELECT DISTINCT ON (사슬.root_id) 사슬.root_id, a.id, a.status, a.env, a.pr_url, a.finished_at, a.result, a.progress
         FROM 사슬 JOIN authoring_request a ON a.id = 사슬.id
        WHERE a.kind <> 'MERGE' AND NOT (a.kind = 'RERUN' AND a.status IN ('FAILED', 'STOPPED'))
        ORDER BY 사슬.root_id, a.id DESC
     )
     SELECT 최근.id, 최근.root_id, 최근.status, 최근.env, 최근.pr_url, 최근.finished_at, 최근.result, 최근.progress,
            COALESCE((SELECT array_agg(d.tc_id) FROM authoring_case_diff d JOIN 사슬 s ON s.id = d.request_id WHERE s.root_id = 최근.root_id), '{}') AS judged
       FROM 최근
      WHERE (최근.status = 'DONE' AND jsonb_typeof(최근.result->'specDiffers') = 'array')
         OR (최근.status = 'RUNNING' AND jsonb_typeof(최근.progress->'specDiffers') = 'array')
      ORDER BY 최근.finished_at DESC NULLS LAST, 최근.id DESC`,
    [서비스],
  );
  return r.rows.map((x) => {
    const running = x.status === 'RUNNING';
    const 케이스들 = new Map((행케이스(x.result) ?? []).map((c) => [c.tcId, c]));
    // 진행 중에는 result.cases 가 없어 에이전트가 커버하는 요구사항 번호를 같이 싣는다. 화면 글은 완료 보고에만 있다
    const 줄들: 다름줄[] = running
      ? 진행다름(x.progress).map((d) => ({ tcId: d.tcId, name: '', statement: d.statement, screen: null, reqs: d.reqs.length > 0 ? d.reqs : undefined }))
      : 행다름(x.result).map((d) => ({ tcId: d.tcId, name: 케이스들.get(d.tcId)?.name ?? '', statement: d.statement, screen: d.screen ?? null, reqs: 케이스들.get(d.tcId)?.reqs }));
    return {
      requestId: Number(x.id),
      rootId: Number(x.root_id),
      env: x.env,
      prUrl: x.pr_url,
      finishedAt: x.finished_at?.toISOString() ?? null,
      running,
      줄들,
      판정됨: new Set(x.judged),
    };
  });
}

/**
 * 사진 diff-<tcId>.png 가 있는 가장 늦은 요청 번호를 찾는 함수. 그 작성부터 같은 애플리케이션 앞 요청을 거꾸로 본다 — 이어서 작성은 다시 실행하지 않은 케이스의 사진을 앞 요청 폴더에 둔다 (작성-결정 "기획서와 다름 이어받기").
 * 폴더는 한 번씩만 읽는다. 보관 기간이 지나 삭제한 폴더는 빈 폴더로 보고, 읽지 못하는 폴더도 알린 뒤 빈 폴더로 본다
 */
async function 사진찾개(서비스: number): Promise<(requestId: number, tcId: string) => Promise<number | null>> {
  const 요청들 = (
    await (await db()).query<{ id: string; screenshot_dir: string }>(
      'SELECT id, screenshot_dir FROM authoring_request WHERE service_id = $1 AND screenshot_dir IS NOT NULL ORDER BY id DESC',
      [서비스],
    )
  ).rows.map((x) => ({ id: Number(x.id), 자리: x.screenshot_dir }));
  const 읽은폴더 = new Map<string, Promise<Set<string>>>();
  const 파일들 = (자리: string): Promise<Set<string>> => {
    let 읽음 = 읽은폴더.get(자리);
    if (읽음 === undefined) {
      읽음 = readdir(join(artifactsDir(), 자리)).then(
        (xs) => new Set(xs),
        (err: NodeJS.ErrnoException) => {
          // 사진은 판정을 돕는 자료다. 폴더 하나를 못 읽었다고 결정 목록 · [적용]을 다 막지 않고 그 폴더의 사진만 숨긴다
          if (err.code !== 'ENOENT') console.error(`[결정 목록] 작성 사진 폴더를 읽지 못해 그 폴더의 사진을 숨긴다 (${자리}): ${err.message}`);
          return new Set<string>();
        },
      );
      읽은폴더.set(자리, 읽음);
    }
    return 읽음;
  };
  return async (requestId, tcId) => {
    for (const x of 요청들) if (x.id <= requestId && (await 파일들(x.자리)).has(`diff-${tcId}.png`)) return x.id;
    return null;
  };
}

/**
 * ② "작성 결과의 기획서와 다름" — 현재 버전에 있는 요구사항을 커버하는 케이스만(고칠 기획서 문장이 없으면 PRD 수정을 못 한다 — 설명 안 되는 줄과 같다).
 * 커버하는 요구사항은 같은 실행의 result.cases(진행 중이면 진행 신호)에서, 없으면(앞 실행이 만든 케이스) 반영된 지도에서 읽는다.
 * 실패 문장 · 화면 글은 테스트 계정 비밀번호를 가린다 — 결정 목록과 Issue Bunker 로 나가는 글이다. Issue Bunker 를 이은 프로젝트도 싣는다(작성에서 나온 Fail 은 Issue Bunker 를 거치지 않는다 · E3).
 * TEST(테스트 수정)는 판정 기록만 남겨 작성 쓰기 권한이면 된다. BUG 는 이슈를 만들어 실행 쓰기 권한도 본다(실패 판정과 같다)
 */
export async function 다름묶음(서비스: number, 판: PrdItem[], 누구: { 작성쓰기: boolean; 실행쓰기: boolean }): Promise<결정항목[]> {
  const 실행들 = await 판정없는다름들(서비스);
  if (실행들.length === 0) return [];
  const [지도, 비밀, 사진] = await Promise.all([케이스지도(서비스), 테스트비밀번호들(서비스).then(긴것부터), 사진찾개(서비스)]);
  const 고를것 = 누구.작성쓰기
    ? { picks: (누구.실행쓰기 ? ['BUG', 'EDIT', 'TEST'] : ['EDIT', 'TEST']) as 고르기[], blockedBy: 누구.실행쓰기 ? null : ('NO_RUN_WRITE' as const) }
    : { picks: [] as 고르기[], blockedBy: 'NO_WRITE' as const };
  const 항목들: 결정항목[] = [];
  for (const f of 실행들) {
    for (const d of f.줄들) {
      if (f.판정됨.has(d.tcId)) continue;
      const 커버 = new Set(d.reqs ?? Object.entries(지도).flatMap(([reqId, cs]) => (cs.some((c) => c.tcId === d.tcId) ? [reqId] : [])));
      const reqs = 판.filter((x) => 커버.has(x.reqId)).map((x) => ({ reqId: x.reqId, text: x.text, feature: x.feature }));
      if (reqs.length === 0) continue;
      항목들.push({
        key: `diff:${String(f.requestId)}:${d.tcId}`, group: 2, kind: 'DIFF', ...고를것,
        requestId: f.requestId, rootId: f.rootId, tcId: d.tcId, name: d.name, reqs,
        statement: 가린다(d.statement, 비밀) as string, screen: d.screen === null ? null : (가린다(d.screen, 비밀) as string),
        shot: await 사진(f.requestId, d.tcId), running: f.running, env: f.env, prUrl: f.prUrl, finishedAt: f.finishedAt,
      });
    }
  }
  return 항목들;
}

/** 판정 한 줄 — 이미 누가 판정했으면 false(그 사이 다른 사람이 골랐다). TEST 는 [남은 Fail 수정]이 읽는다(heldFix.ts) */
export async function 다름판정남기기(손: { query: (sql: string, values: unknown[]) => Promise<{ rowCount: number | null }> }, requestId: number, tcId: string, verdict: 'BUG' | 'RULE' | 'TEST', 누가: { username: string; displayName: string }): Promise<boolean> {
  const r = await 손.query(
    `INSERT INTO authoring_case_diff (request_id, tc_id, verdict, marked_by, marked_by_name) VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (request_id, tc_id) DO NOTHING`,
    [requestId, tcId, verdict, 누가.username, 누가.displayName],
  );
  return r.rowCount === 1;
}

/** Issue Bunker 이슈 본문 — 실행 번호 · 화면 캡처 없이 작성이 남긴 것만 적는다 */
export function 다름이슈본문(x: Pick<다름항목, 'requestId' | 'tcId' | 'name' | 'reqs' | 'statement' | 'env' | 'prUrl'>, 판정한사람: string): string {
  return [
    `**기획서와 다름** — 테스트 작성 #${String(x.requestId)} 에서 이 테스트가 기획서와 다른 값으로 Fail 했고, ${판정한사람} 님이 기획서가 맞다고 판정했습니다.`,
    '',
    `**테스트** — ${x.tcId}${x.name === '' ? '' : ` ${x.name}`}`,
    '**기획서**',
    ...x.reqs.map((r) => `- ${r.reqId} ${r.text}`),
    `**실패한 확인** — ${x.statement}`,
    ...(x.env === null ? [] : [`**대상 서버** — ${x.env}`]),
    ...(x.prUrl === null ? [] : [`**테스트 작성 PR** — ${x.prUrl}`]),
  ].join('\n');
}

/**
 * 이슈 등록 — 그 애플리케이션의 프로젝트가 Issue Bunker 를 이었고 대상 서버가 있으면 보낼 줄에 넣는다. 같은 케이스 · 대상 서버에 열린 이슈가 있으면 새로 만들지 않고 댓글을 단다.
 * 잇지 않았으면 판정 기록만 남는다(실패 판정의 이슈 등록과 같다). 보내기는 60초 점검(outbox.ts)이 한다
 */
export async function 다름이슈넣기(손: 손, 서비스: number, x: 다름항목, 판정한사람: string): Promise<void> {
  if (x.env === null) return;
  const 연결 = (
    await 손.query<{ project_id: string; bts_project: string; name: string; resolution_map: Partial<해결짝>; status_map: Partial<상태짝> }>(
      'SELECT s.project_id, l.bts_project, s.name, l.resolution_map, l.status_map FROM service s JOIN bts_link l ON l.project_id = s.project_id WHERE s.id = $1',
      [서비스],
    )
  ).rows[0];
  if (연결 === undefined) return;
  const 비밀 = 긴것부터(await 테스트비밀번호들(서비스));
  const 본문 = 가린다(다름이슈본문(x, 판정한사람), 비밀) as string;
  const 공통 = { projectId: Number(연결.project_id), serviceId: 서비스, tcId: x.tcId, env: x.env };
  const 짝 = (await 손.query<{ issue_key: string }>('SELECT issue_key FROM bts_issue_case WHERE service_id = $1 AND tc_id = $2 AND env = $3 AND closed_at IS NULL', [서비스, x.tcId, x.env])).rows[0];
  if (짝 !== undefined) {
    await 보낼줄넣기({ ...공통, kind: 'COMMENT', issueKey: 짝.issue_key, payload: { body: 본문 } }, 손);
    return;
  }
  await 보낼줄넣기(
    {
      ...공통,
      kind: 'CREATE',
      payload: {
        projectKey: 연결.bts_project,
        summary: 이슈제목({ 애플리케이션: 연결.name, tcName: x.name === '' ? x.tcId : x.name }),
        // 실패 등록 이슈와 같은 닫기 안내를 싣는다. 열린 이슈에 다는 댓글에는 싣지 않는다(도메인/BTS "본문 끝의 닫기 안내")
        description: [본문, ...닫기안내(연결.resolution_map, 연결.status_map)].join('\n'),
        labels: ['QA Hub', '결함 가능성 높음'],
        attachments: [],
      },
    },
    손,
  );
}
