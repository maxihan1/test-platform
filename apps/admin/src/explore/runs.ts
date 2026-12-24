// 탐색 한 번. 시작 · 중단 · 결과 읽기 · 실시간 화면을 열 PC · 결함 의심 하나 읽기 (도메인/탐색적테스트 §3.18 "실행: 세션과 PC" · §7)

import { readdir } from 'node:fs/promises';
import { join } from 'node:path';

import type { Pool } from 'pg';

import { artifactsDir } from '../artifactFile.js';
import { 뿌리잠그고 } from '../authoring/history.js';
import { 로그읽기, type 로그응답 } from '../authoring/log.js';
import { 멈추기, 묵음 } from '../authoring/stop.js';
import { 줄세우기 } from '../authoring/store.js';
import { 이슈주소 } from '../bts/testFixView.js';
import { 풀 } from '../perf/store.js';
import { 탐색닫힌뒤, 탐색정리 } from './close.js';
import type { 맵 } from './record.js';
import { 열린탐색, 제안중인가, 탐색잠그고 } from './store.js';

/** Device VISION 녹화 조각 하나의 길이. 조각 번호는 1부터다 (web/FunQaVideo.tsx 와 같은 값) */
const 조각초 = 180;

type 시작답 = { id: number } | { error: 'EXPLORE_RUNNING' | 'SUGGESTING' | 'NOT_FOUND' } | { error: 'GOAL_NOT_READY'; detail: number[] };

/** 받은 순서대로 실행할 목표를 옮겨 적고 대기 줄에 넣는다. 같은 잠금을 쥐어 두 사람이 같이 눌러도, 후보 제안과 겹쳐도 하나만 된다 */
export async function 탐색시작(서비스: number, 목표들: number[], who: { username: string; displayName: string }): Promise<시작답> {
  return 탐색잠그고<시작답>(서비스, async (손) => {
    if ((await 열린탐색(서비스, 손)) !== null) return { error: 'EXPLORE_RUNNING' };
    if (await 제안중인가(서비스, 손)) return { error: 'SUGGESTING' };
    const 있는 = (await 손.query<{ id: string; state: string }>('SELECT id, state FROM explore_goal WHERE service_id = $1 AND id = ANY($2::bigint[])', [서비스, 목표들])).rows;
    if (있는.length !== 목표들.length) return { error: 'NOT_FOUND' };
    const 덜된 = 있는.filter((g) => g.state !== 'READY').map((g) => Number(g.id));
    if (덜된.length > 0) return { error: 'GOAL_NOT_READY', detail: 덜된 };
    const id = await 줄세우기({ 서비스, kind: 'EXPLORE', 기획서: null, 누가: who.username, 이름: who.displayName }, 손);
    await 손.query(
      `INSERT INTO explore_run_goal (request_id, seq, goal_id, angle, map_key, title, how, watch)
       SELECT $1, t.seq, g.id, g.angle, g.map_key, g.title, g.how, g.watch
         FROM unnest($2::bigint[]) WITH ORDINALITY AS t(id, seq) JOIN explore_goal g ON g.id = t.id`,
      [id, 목표들],
    );
    return { id };
  });
}

/** 탐색인 번호인가. 다른 종류의 작성 요청 번호도 문을 지나오므로 라우트마다 본다 */
export async function 탐색인가(id: number): Promise<boolean> {
  return (await (await 풀()).query(`SELECT 1 FROM authoring_request WHERE id = $1 AND kind = 'EXPLORE'`, [id])).rows.length > 0;
}

/** 대기 중이거나 신호가 끊겼으면 바로 닫고 정리한다. 실행 중이면 요청만 적고 에이전트가 다음 신호에서 본다. 이미 종료되었으면 null */
export async function 탐색중단(id: number, 누가: string): Promise<'STOPPED' | 'RUNNING' | null> {
  const 상태 = await 뿌리잠그고(id, async (손) => {
    const 답 = await 멈추기(id, 누가, 손);
    if (답 === 'STOPPED') await 탐색정리(손, id);
    return 답;
  });
  if (상태 === 'STOPPED') 탐색닫힌뒤(id);
  return 상태;
}

/** 지금 실시간 화면을 열어도 되는 PC. 메모리가 아니라 DB 에서 읽어 admin 을 다시 켠 뒤에도 이어진다. 신호가 끊겼으면 다른 실행이 그 PC 를 할당했을 수 있어 null 이다 */
export async function 화면PC(id: number): Promise<string | null> {
  const r = await (await 풀()).query<{ device: string }>(
    `SELECT x.device FROM explore_run_goal x
      WHERE x.request_id = $1 AND x.device_held AND x.device IS NOT NULL
        AND EXISTS (SELECT 1 FROM authoring_request WHERE id = $1 AND kind = 'EXPLORE' AND status = 'RUNNING' AND NOT (${묵음}))
      ORDER BY x.seq DESC LIMIT 1`,
    [id],
  );
  return r.rows[0]?.device ?? null;
}

export const 그림이름 = (목표: number, 의심: number, which: 'explore' | 'repro'): string => `explore-${String(목표)}-${String(의심)}${which === 'repro' ? '-r' : ''}.png`;

interface 녹화 {
  session: string;
  at: number;
}

export interface 결함의심 {
  id: number;
  requestId: number;
  serviceId: number;
  goalSeq: number;
  goalTitle: string;
  /** 이 목표에 쓴 PC */
  device: string | null;
  buildNo: string | null;
  /** 그림이 있는 폴더. 볼륨 아래 상대 경로이고 이름은 `그림이름` 이다 */
  screenshotDir: string | null;
  seq: number;
  title: string;
  steps: string[];
  look: string;
  expected: string;
  actual: string;
  basis: 'PRD' | 'ERROR' | 'INCONSISTENT';
  basisText: string;
  tries: number;
  hits: number;
  detail: { values?: { at: string; text: string }[]; errors?: string | null; pos?: [number, number] | null; video?: 녹화 | null };
  repro: 'WAITING' | 'REPRODUCED' | 'NOT_REPRODUCED' | 'NOT_CHECKED';
  reproDetail: { seen?: { text: string; same: boolean | null }[]; why?: string | null; video?: 녹화 | null };
  verdict: 'CONFIRMED' | 'NOT_DEFECT' | 'ASK' | null;
  /** 판정한 사람의 이름. 계정이 없어졌으면 아이디 */
  judgedBy: string | null;
  judgedAt: Date | null;
  issueKey: string | null;
}

async function 의심읽기(조건: 'f.id = $1' | 'a.id = $1', 번호: number, 손?: Pick<Pool, 'query'>): Promise<결함의심[]> {
  const r = await (손 ?? (await 풀())).query<결함의심>(
    `SELECT f.id::float8 AS id, a.id::float8 AS "requestId", a.service_id::float8 AS "serviceId", x.seq AS "goalSeq", x.title AS "goalTitle", x.device, a.build_no AS "buildNo",
            a.screenshot_dir AS "screenshotDir", f.seq, f.title, f.steps, f.look, f.expected, f.actual, f.basis, f.basis_text AS "basisText", f.tries, f.hits, f.detail,
            f.repro, f.repro_detail AS "reproDetail", f.verdict, COALESCE(u.display_name, f.judged_by) AS "judgedBy", f.judged_at AS "judgedAt", f.issue_key AS "issueKey"
       FROM explore_finding f JOIN explore_run_goal x ON x.id = f.run_goal_id JOIN authoring_request a ON a.id = x.request_id
       LEFT JOIN app_user u ON u.username = f.judged_by
      WHERE ${조건} ORDER BY x.seq, f.seq`,
    [번호],
  );
  return r.rows;
}

/** 결함 의심 하나. 그림 · 영상 통로와 판정 · 이슈 등록(verdict.ts)이 같이 쓴다. 녹화 번호가 들어 있어 그대로 화면에 내보내지 않는다 */
export async function 결함의심하나(id: number, 손?: Pick<Pool, 'query'>): Promise<결함의심 | null> {
  return (await 의심읽기('f.id = $1', id, 손))[0] ?? null;
}

type 영상자리 = { part: number; at: number } | null;
const 영상자리 = (v: 녹화 | null | undefined): 영상자리 => (v == null ? null : { part: Math.floor(v.at / 조각초) + 1, at: v.at % 조각초 });

export type 이슈 = { state: 'PENDING' } | { state: 'GAVE_UP'; reason: string | null } | { key: string; url: string | null } | null;

/** GET /api/explore/runs/:id 의 응답 (도메인/탐색적테스트 §7) */
export interface 탐색상세 {
  id: number;
  status: 'PENDING' | 'RUNNING' | 'DONE' | 'STOPPED' | 'FAILED';
  stopReason: string | null;
  error: string | null;
  createdAt: string;
  startedAt: string | null;
  finishedAt: string | null;
  buildNo: string | null;
  by: string;
  tokens: number | null;
  btsLinked: boolean;
  stalled: boolean;
  screen: boolean;
  log: 로그응답[];
  goals: {
    seq: number; angle: string; title: string; how: string; watch: string; status: string; endReason: string | null; device: string | null;
    startedAt: string | null; finishedAt: string | null;
    tried: { text: string; count: number }[]; notTried: { text: string; why: string }[]; questions: string[]; map: 맵 | null;
  }[];
  findings: {
    id: number; goalSeq: number; title: string; steps: string[]; look: string; expected: string; actual: string; basis: 결함의심['basis']; basisText: string;
    tries: number; hits: number; values: { at: string; text: string }[]; errors: string | null; pos: [number, number] | null; image: boolean; video: 영상자리;
    repro: { state: 결함의심['repro']; seen: { text: string; same: boolean | null }[]; why: string | null; image: boolean; video: 영상자리 };
    verdict: 결함의심['verdict']; judgedBy: string | null; judgedAt: string | null; issue: 이슈;
  }[];
}

async function 그림들(dir: string | null): Promise<Set<string>> {
  if (dir === null) return new Set();
  try {
    return new Set(await readdir(join(artifactsDir(), dir)));
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return new Set();
    throw new Error(`탐색 그림 폴더를 읽지 못했다 (${dir}): ${err instanceof Error ? err.message : String(err)}`);
  }
}

/** 등록 줄의 지금 상태. 번호를 받은 것은 explore_finding.issue_key 에 있다. 의심마다 마지막 등록만 보고, 포기한 뒤 판정을 변경한 것은 등록할 이슈가 아니라 싣지 않는다 */
export async function 등록상태(의심들: number[], 손?: Pick<Pool, 'query'>): Promise<Map<number, 이슈>> {
  const r = await (손 ?? (await 풀())).query<{ id: string; state: string; last_error: string | null }>(
    `SELECT DISTINCT ON (o.payload->>'exploreFindingId') o.payload->>'exploreFindingId' AS id, o.state, o.last_error
       FROM bts_outbox o JOIN explore_finding f ON f.id::text = o.payload->>'exploreFindingId' AND f.verdict = 'CONFIRMED'
      WHERE o.kind = 'EXPLORE_CREATE' AND f.id = ANY($1::bigint[])
      ORDER BY o.payload->>'exploreFindingId', o.id DESC`,
    [의심들],
  );
  return new Map(r.rows.map((x) => [Number(x.id), x.state === 'PENDING' ? { state: 'PENDING' } : x.state === 'GAVE_UP' ? { state: 'GAVE_UP', reason: x.last_error } : null]));
}

/** 탐색이 아닌 번호면 null */
export async function 탐색읽기(id: number): Promise<탐색상세 | null> {
  const pool = await 풀();
  const r = await pool.query<{
    status: 탐색상세['status']; stop_reason: string | null; error: string | null; created_at: Date; started_at: Date | null; finished_at: Date | null;
    build_no: string | null; requested_by_name: string; tokens: string | null; screenshot_dir: string | null; stalled: boolean; linked: boolean; base_url: string | null;
  }>(
    `SELECT status, stop_reason, error, created_at, started_at, finished_at, build_no, requested_by_name, screenshot_dir,
            tokens_input + COALESCE(tokens_output, 0) + COALESCE(tokens_cache_read, 0) + COALESCE(tokens_cache_write, 0) AS tokens,
            status = 'RUNNING' AND ${묵음} AS stalled, l.project_id IS NOT NULL AS linked, l.base_url
       FROM authoring_request
       LEFT JOIN LATERAL (SELECT b.project_id, b.base_url FROM bts_link b JOIN service s ON s.project_id = b.project_id WHERE s.id = authoring_request.service_id) l ON true
      WHERE authoring_request.id = $1 AND kind = 'EXPLORE'`,
    [id],
  );
  const a = r.rows[0];
  if (a === undefined) return null;
  const 열림 = a.status === 'PENDING' || a.status === 'RUNNING';
  const [목표, 의심, PC, log, 있는그림] = await Promise.all([
    pool.query<Omit<탐색상세['goals'][number], 'startedAt' | 'finishedAt'> & { startedAt: Date | null; finishedAt: Date | null }>(
      `SELECT seq, angle, title, how, watch, status, end_reason AS "endReason", device, started_at AS "startedAt", finished_at AS "finishedAt",
              tried, not_tried AS "notTried", questions, map
         FROM explore_run_goal WHERE request_id = $1 ORDER BY seq`,
      [id],
    ),
    의심읽기('a.id = $1', id),
    화면PC(id),
    열림 ? 로그읽기(id) : [],
    그림들(a.screenshot_dir),
  ]);
  const 등록 = await 등록상태(의심.map((f) => f.id));
  return {
    id,
    status: a.status,
    stopReason: a.stop_reason,
    error: a.error,
    createdAt: a.created_at.toISOString(),
    startedAt: a.started_at?.toISOString() ?? null,
    finishedAt: a.finished_at?.toISOString() ?? null,
    buildNo: a.build_no,
    by: a.requested_by_name,
    tokens: a.tokens === null ? null : Number(a.tokens),
    btsLinked: a.linked,
    stalled: a.stalled,
    screen: PC !== null,
    log,
    goals: 목표.rows.map((g) => ({ ...g, startedAt: g.startedAt?.toISOString() ?? null, finishedAt: g.finishedAt?.toISOString() ?? null })),
    findings: 의심.map((f) => ({
      id: f.id,
      goalSeq: f.goalSeq,
      title: f.title,
      steps: f.steps,
      look: f.look,
      expected: f.expected,
      actual: f.actual,
      basis: f.basis,
      basisText: f.basisText,
      tries: f.tries,
      hits: f.hits,
      values: f.detail.values ?? [],
      errors: f.detail.errors ?? null,
      pos: f.detail.pos ?? null,
      image: 있는그림.has(그림이름(f.goalSeq, f.seq, 'explore')),
      video: 영상자리(f.detail.video),
      repro: {
        state: f.repro,
        seen: f.reproDetail.seen ?? [],
        why: f.reproDetail.why ?? null,
        image: 있는그림.has(그림이름(f.goalSeq, f.seq, 'repro')),
        video: 영상자리(f.reproDetail.video),
      },
      verdict: f.verdict,
      judgedBy: f.judgedBy,
      judgedAt: f.judgedAt?.toISOString() ?? null,
      issue: f.issueKey !== null ? { key: f.issueKey, url: 이슈주소(a.base_url, f.issueKey) } : (등록.get(f.id) ?? null),
    })),
  };
}
