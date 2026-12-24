// 에이전트가 보내는 목표 하나의 기록. 모양 검사 · 저장과, 탐색을 시작할 때 주는 목표 · 이전 탐색 읽기 (도메인/탐색적테스트 §7 "작성 에이전트")

import { z } from 'zod';

import { 뿌리잠그고 } from '../authoring/history.js';
import { jsonb에맞춘다 } from '../jsonbText.js';
import { 풀 } from '../perf/store.js';
import { 탐색화면끊기 } from './close.js';

/** 서버 기본값은 1MiB 다. 아래 상한을 한글로 꽉 채우면 1.5MiB 쯤이다 */
export const 기록본문상한 = 2 * 1024 * 1024;
const 칸상한 = 90_000;
const 이전의심수 = 100;
const 이전못해본수 = 50;

// 글자 단위로 센다. 기록 명령이 어느 단위로 자르든 자른 글이 걸리지 않는다
const 글 = (상한: number) => z.string().transform((s) => jsonb에맞춘다(s)).refine((s) => [...s].length <= 상한, `${String(상한)}자를 넘었습니다`);
const 있는글 = (상한: number) => 글(상한).refine((s) => s.trim() !== '', '빈 글입니다');
const 짧은글 = 있는글(500);
const 횟수 = z.number().int().min(0).max(100_000);
const 좌표 = z.tuple([z.number(), z.number()]);
// 녹화 번호의 형태는 fun QA 실제 플레이와 같다 (작성-통로-에이전트 `actual.video`)
const 영상 = z.strictObject({ session: z.string().regex(/^[A-Za-z0-9-]{1,80}$/), at: z.number().min(0).max(1_000_000) }).nullable().default(null);

export const 맵모양 = z
  .strictObject({
    origin: 좌표,
    size: z.tuple([z.number().int().min(1).max(칸상한), z.number().int().min(1).max(칸상한)]),
    cell: z.literal(1),
    cells: z.string().max(칸상한).regex(/^[0-4]*$/),
  })
  .refine((m) => m.cells.length === m.size[0] * m.size[1], '칸 수가 가로 × 세로와 다릅니다');
export type 맵 = z.infer<typeof 맵모양>;

const 의심모양 = z
  .strictObject({
    seq: z.number().int().min(1).max(10),
    title: 있는글(120),
    steps: z.array(짧은글).min(1).max(30),
    look: 글(500),
    expected: 짧은글,
    actual: 짧은글,
    basis: z.enum(['PRD', 'ERROR', 'INCONSISTENT']),
    basisText: 짧은글,
    tries: 횟수,
    hits: 횟수,
    values: z.array(z.strictObject({ at: 글(500), text: 글(500) })).max(20).default([]),
    errors: 글(4000).nullable().default(null),
    pos: 좌표.nullable().default(null),
    video: 영상,
    repro: z.strictObject({
      state: z.enum(['WAITING', 'REPRODUCED', 'NOT_REPRODUCED', 'NOT_CHECKED']),
      seen: z.array(z.strictObject({ text: 글(500), same: z.boolean().nullable() })).max(2).default([]),
      why: 글(500).nullable().default(null),
      video: 영상,
    }),
  })
  .refine((f) => f.hits <= f.tries, '나온 횟수가 해 본 횟수보다 많습니다');

export const 기록모양 = z
  .strictObject({
    status: z.enum(['EXPLORING', 'CHECKING', 'DONE', 'SKIPPED']),
    endReason: z.enum(['AI', 'NO_PROGRESS', 'TIME', 'STOPPED', 'LIMIT', 'NO_PC', 'ERROR']).nullish(),
    // Device VISION 주소에 들어가는 이름이라 형태를 좁힌다
    device: z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._:-]{0,79}$/).nullish(),
    held: z.boolean(),
    tried: z.array(z.strictObject({ text: 글(500), count: 횟수 })).max(200),
    notTried: z.array(z.strictObject({ text: 글(500), why: 글(500) })).max(30),
    questions: z.array(글(500)).max(20),
    map: 맵모양.nullish(),
    findings: z.array(의심모양).max(10).refine((l) => new Set(l.map((f) => f.seq)).size === l.length, '같은 번호의 결함 의심이 둘입니다'),
  })
  .refine((g) => g.endReason != null || (g.status !== 'DONE' && g.status !== 'SKIPPED'), '종료한 목표에는 이유(endReason)를 적습니다');
export type 기록 = z.infer<typeof 기록모양>;

/**
 * 목표 하나의 기록을 저장한다. 요청 잠금 안에서 실행 중인지 다시 본다. 중단이나 finish 가 먼저 닫았으면 아무것도 변경하지 않는다.
 * PC 이름과 맵은 이번에 오지 않아도 이전 값을 지키고, 나머지는 받은 값으로 교체한다. 보내지 않은 번호의 결함 의심은 그대로 둔다
 */
export async function 기록저장(id: number, seq: number, g: 기록): Promise<'OK' | 'NOT_RUNNING' | 'NOT_FOUND' | 'NOT_MAP'> {
  const 답 = await 뿌리잠그고(id, async (손) => {
    const 줄 = (await 손.query<{ status: string; goal: string | null; map_key: string | null }>(
      `SELECT a.status, x.id AS goal, x.map_key FROM authoring_request a LEFT JOIN explore_run_goal x ON x.request_id = a.id AND x.seq = $2 WHERE a.id = $1`,
      [id, seq],
    )).rows[0];
    if (줄?.status !== 'RUNNING') return 'NOT_RUNNING';
    if (줄.goal === null) return 'NOT_FOUND';
    if (g.map != null && 줄.map_key === null) return 'NOT_MAP';
    await 손.query(
      `UPDATE explore_run_goal
          SET status = $2, end_reason = $3, device = COALESCE($4, device), device_held = $5, tried = $6, not_tried = $7, questions = $8, map = COALESCE($9::jsonb, map),
              started_at = CASE WHEN $2 = 'SKIPPED' THEN started_at ELSE COALESCE(started_at, now()) END,
              finished_at = CASE WHEN $2 = 'DONE' THEN COALESCE(finished_at, now()) END
        WHERE id = $1`,
      [줄.goal, g.status, g.endReason ?? null, g.device ?? null, g.held, JSON.stringify(g.tried), JSON.stringify(g.notTried), JSON.stringify(g.questions), g.map == null ? null : JSON.stringify(g.map)],
    );
    // PC 는 한 번에 한 대다. 앞 목표의 거짓이 오지 않았어도 이미 반납한 PC 의 화면이 열리지 않게 한다
    if (g.held) await 손.query('UPDATE explore_run_goal SET device_held = false WHERE request_id = $1 AND seq <> $2 AND device_held', [id, seq]);
    for (const f of g.findings) {
      // 사람이 이미 판정한 것은 재현 결과를 변경하지 않는다. 판정은 재현된 것에만 있을 수 있다(표의 CHECK)
      await 손.query(
        `INSERT INTO explore_finding AS f (run_goal_id, seq, title, steps, look, expected, actual, basis, basis_text, tries, hits, detail, repro, repro_detail)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
         ON CONFLICT (run_goal_id, seq) DO UPDATE
           SET title = EXCLUDED.title, steps = EXCLUDED.steps, look = EXCLUDED.look, expected = EXCLUDED.expected, actual = EXCLUDED.actual,
               basis = EXCLUDED.basis, basis_text = EXCLUDED.basis_text, tries = EXCLUDED.tries, hits = EXCLUDED.hits, detail = EXCLUDED.detail,
               repro = CASE WHEN f.verdict IS NULL THEN EXCLUDED.repro ELSE f.repro END,
               repro_detail = CASE WHEN f.verdict IS NULL THEN EXCLUDED.repro_detail ELSE f.repro_detail END`,
        [
          줄.goal, f.seq, f.title, JSON.stringify(f.steps), f.look, f.expected, f.actual, f.basis, f.basisText, f.tries, f.hits,
          JSON.stringify({ values: f.values, errors: f.errors, pos: f.pos, video: f.video }),
          f.repro.state, JSON.stringify({ seen: f.repro.seen, why: f.repro.why, video: f.repro.video }),
        ],
      );
    }
    return 'OK';
  });
  if (답 === 'OK' && !g.held) 탐색화면끊기(id);
  return 답;
}

/** GET /api/authoring/requests/:id/explore 의 응답 */
export interface 탐색할것 {
  goals: { seq: number; angle: string; mapKey: string | null; title: string; how: string; watch: string; walked: { buildNo: string | null; map: 맵 } | null }[];
  known: { title: string; basis: string; repro: string; verdict: string | null; issueKey: string | null }[];
  notTried: { goal: string; text: string; why: string }[];
}

export async function 탐색할것읽기(id: number, 서비스: number): Promise<탐색할것> {
  const pool = await 풀();
  const [목표, 의심, 못해본] = await Promise.all([
    pool.query<탐색할것['goals'][number]>(
      `SELECT x.seq, x.angle, x.map_key AS "mapKey", x.title, x.how, x.watch, w.walked
         FROM explore_run_goal x
         LEFT JOIN LATERAL (
           SELECT jsonb_build_object('buildNo', b.build_no, 'map', p.map) AS walked
             FROM explore_run_goal p JOIN authoring_request b ON b.id = p.request_id
            WHERE b.service_id = $2 AND p.map_key = x.map_key AND p.status = 'DONE' AND p.map IS NOT NULL AND p.id <> x.id
            ORDER BY p.finished_at DESC NULLS LAST, p.id DESC LIMIT 1) w ON true
        WHERE x.request_id = $1 ORDER BY x.seq`,
      [id, 서비스],
    ),
    pool.query<탐색할것['known'][number]>(
      `SELECT f.title, f.basis, f.repro, f.verdict, f.issue_key AS "issueKey"
         FROM explore_finding f JOIN explore_run_goal x ON x.id = f.run_goal_id JOIN authoring_request a ON a.id = x.request_id
        WHERE a.service_id = $2 AND a.id <> $1 ORDER BY f.id DESC LIMIT ${String(이전의심수)}`,
      [id, 서비스],
    ),
    pool.query<탐색할것['notTried'][number]>(
      `SELECT x.title AS goal, n.v->>'text' AS text, n.v->>'why' AS why
         FROM explore_run_goal x JOIN authoring_request a ON a.id = x.request_id, jsonb_array_elements(x.not_tried) WITH ORDINALITY AS n(v, 차례)
        WHERE a.service_id = $2 AND a.id <> $1 ORDER BY x.id DESC, n.차례 LIMIT ${String(이전못해본수)}`,
      [id, 서비스],
    ),
  ]);
  return { goals: 목표.rows, known: 의심.rows, notTried: 못해본.rows };
}
