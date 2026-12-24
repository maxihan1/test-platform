// 재현된 결함 의심의 판정과 Issue Bunker 등록. 등록은 보내기 줄(종류 EXPLORE_CREATE)에 넣기만 하고 60초 점검이 보낸다 (도메인/탐색적테스트 §3.18 "판정과 이슈 등록")

import type { PoolClient } from 'pg';

import { 뿌리잠그고 } from '../authoring/history.js';
import { 보낼줄넣기 } from '../bts/outbox.js';
import { 가린다, 긴것부터 } from '../execution/trial.js';
import { jsonb에맞춘다 } from '../jsonbText.js';
import { 테스트비밀번호들 } from '../prd/store.js';
import { 탐색이슈본문, 탐색이슈제목 } from './issueBody.js';
import { 그림이름, 결함의심하나, 등록상태, type 결함의심, type 이슈 } from './runs.js';

export type 판정 = NonNullable<결함의심['verdict']>;
type 판정거절 = 'NOT_FOUND' | 'NOT_REPRODUCED' | 'ALREADY_REGISTERED';
type 등록거절 = 'NOT_FOUND' | 'NOT_CONFIRMED' | 'ALREADY_REGISTERED' | 'BTS_NOT_LINKED';

/**
 * 그 탐색의 잠금 안에서 결함 의심을 다시 읽고 `일` 을 한다. 에이전트의 기록 PUT(record.ts)과 같은 잠금이라 읽은 글이 도중에 변경되지 않는다.
 * 비밀번호는 잠그기 전에 읽는다. 잠근 채 다른 연결을 기다리면 연결이 모자랄 때 막힌다
 */
async function 의심잠그고<T>(id: number, 일: (손: PoolClient, f: 결함의심, 비밀: string[]) => Promise<T>): Promise<T | 'NOT_FOUND'> {
  const 있나 = await 결함의심하나(id);
  if (있나 === null) return 'NOT_FOUND';
  const 비밀 = 긴것부터(await 테스트비밀번호들(있나.serviceId));
  return 뿌리잠그고(있나.requestId, async (손) => {
    const f = await 결함의심하나(id, 손);
    return f === null ? 'NOT_FOUND' : 일(손, f, 비밀);
  });
}

/** 이슈가 등록되었거나 등록하는 중인가. 보내기가 줄과 이슈 번호를 한 번에 적으므로 둘을 한 문장으로 봐야 그 사이를 놓치지 않는다 */
async function 등록됐나(손: PoolClient, id: number): Promise<boolean> {
  const r = await 손.query<{ b: boolean }>(
    `SELECT f.issue_key IS NOT NULL OR EXISTS (
              SELECT 1 FROM bts_outbox o WHERE o.kind = 'EXPLORE_CREATE' AND o.state = 'PENDING' AND o.payload->>'exploreFindingId' = f.id::text) AS b
       FROM explore_finding f WHERE f.id = $1`,
    [id],
  );
  return r.rows[0]?.b === true;
}

/** 등록 줄을 넣는다. 프로젝트가 Issue Bunker 를 연결하지 않았으면 넣지 않고 false */
async function 등록줄넣기(손: PoolClient, 원래: 결함의심, 비밀: string[]): Promise<boolean> {
  const 연결 = (
    await 손.query<{ project_id: string; bts_project: string; name: string; prefix: string }>(
      'SELECT s.project_id, l.bts_project, s.name, s.prefix FROM service s JOIN bts_link l ON l.project_id = s.project_id WHERE s.id = $1',
      [원래.serviceId],
    )
  ).rows[0];
  if (연결 === undefined) return false;
  // 에이전트가 적은 글만 가린다. 본문을 만든 뒤에 통째로 가리면 짧은 비밀번호가 결과 화면 링크까지 별표로 만든다
  const 글 = 가린다({ title: 원래.title, steps: 원래.steps, expected: 원래.expected, actual: 원래.actual, basisText: 원래.basisText, errors: 원래.detail.errors ?? null }, 비밀) as Pick<
    결함의심,
    'title' | 'steps' | 'expected' | 'actual' | 'basisText'
  > & { errors: string | null };
  const 공개주소 = (process.env.PLATFORM_PUBLIC_URL ?? '').replace(/\/+$/, '');
  const link = 공개주소 === '' ? null : `${공개주소}/#/explore/runs/${String(원래.requestId)}?service=${encodeURIComponent(연결.prefix)}&finding=${String(원래.id)}`;
  await 보낼줄넣기(
    {
      projectId: Number(연결.project_id),
      kind: 'EXPLORE_CREATE',
      serviceId: 원래.serviceId,
      // 긴 제목을 자른 자리에 반쪽 글자가 남으면 jsonb 가 거절한다
      payload: jsonb에맞춘다({
        projectKey: 연결.bts_project,
        summary: 탐색이슈제목(연결.name, 글.title),
        description: 탐색이슈본문({ ...원래, ...글, seen: 원래.reproDetail.seen ?? [], link }),
        labels: ['QA Hub', '탐색적 테스트'],
        // 그림이 없으면 보낼 때 그 장만 건너뛴다. 판정한 뒤에 업로드된 그림도 실린다
        attachments: 원래.screenshotDir === null ? [] : (['explore', 'repro'] as const).map((which) => `${원래.screenshotDir!}/${그림이름(원래.goalSeq, 원래.seq, which)}`),
        exploreFindingId: 원래.id,
      }),
    },
    손,
  );
  return true;
}

/** 판정을 적고, [결함 확정]이면 같은 트랜잭션에서 등록 줄을 넣는다. null 은 판정 지우기다. 연결하지 않은 프로젝트는 판정만 남는다 */
export async function 판정하기(id: number, verdict: 판정 | null, 누가: string): Promise<{ issue: 이슈 } | 판정거절> {
  return 의심잠그고<{ issue: 이슈 } | 판정거절>(id, async (손, f, 비밀) => {
    if (f.repro !== 'REPRODUCED') return 'NOT_REPRODUCED';
    if (await 등록됐나(손, id)) return 'ALREADY_REGISTERED';
    await 손.query(
      `UPDATE explore_finding SET verdict = $2, judged_by = CASE WHEN $2::text IS NULL THEN NULL ELSE $3 END, judged_at = CASE WHEN $2::text IS NULL THEN NULL ELSE now() END WHERE id = $1`,
      [id, verdict, 누가],
    );
    if (verdict === 'CONFIRMED') await 등록줄넣기(손, f, 비밀);
    return { issue: (await 등록상태([id], 손)).get(id) ?? null };
  });
}

/** 확정했는데 이슈가 없는 것을 등록한다. 등록을 포기한 것과 Issue Bunker 를 연결하기 전에 확정한 것이다 */
export async function 이슈등록(id: number): Promise<'PENDING' | 등록거절> {
  return 의심잠그고<'PENDING' | 등록거절>(id, async (손, f, 비밀) => {
    if (f.verdict !== 'CONFIRMED') return 'NOT_CONFIRMED';
    if (await 등록됐나(손, id)) return 'ALREADY_REGISTERED';
    return (await 등록줄넣기(손, f, 비밀)) ? 'PENDING' : 'BTS_NOT_LINKED';
  });
}
