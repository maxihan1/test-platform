// 탐색 목표 AI 일의 재료. 배운 줄 · 케이스 · 이전 탐색 · 맵 목록을 읽어 120,000자 안으로 줄인다 (도메인/탐색적테스트 §3.18 "목표" 후보 제안)

import { 믿음, 요소종류 } from '../prd/gameKinds.js';
import { 풀, type 묻기 } from '../perf/store.js';
import type { 맵재료 } from './shape.js';

export const 재료상한 = 120_000;
const 이전탐색수 = 10;

// 게임 규칙이 아닌 줄(플레이 기록 · 시뮬레이션 결과 · 보는 방법 · 진 이유 · 시험 · 궁금한 것)과 뒤집힌 줄은 재료가 아니다
const 쓰는줄 = `g.learned IS NOT NULL AND g.kind NOT IN ('PLAY', 'CALC', 'PROBE', 'FAIL', 'TRIAL', 'ASK') AND g.learned->>'belief' IS DISTINCT FROM 'OVERTURNED'`;

export interface 이전탐색 {
  id: number;
  goals: { title: string; notTried: unknown[]; findings: { title: string; repro: string; verdict: string | null }[] }[];
}

export interface 재료원본 {
  /** 배운 규칙 한 줄씩. DATA 는 아래 data 에 이름만 있다 */
  learned: string[];
  data: string[];
  cases: { tcId: string; name: string; expected: string[] }[];
  explorations: 이전탐색[];
  maps: 맵재료[];
}

export interface 재료 extends Omit<재료원본, 'cases'> {
  /** `<번호> | <이름> | <기대 결과>` 한 줄. 자리를 아끼려고 객체로 두지 않는다 */
  cases: string[];
  /** 상한을 넘어 뺀 것의 이름. 다 실었으면 빈 배열 */
  truncated: string[];
}

/**
 * 재료를 상한 안으로 줄인다. `덤` 은 재료와 같이 `input` 에 실리는 필드다(직접 추가한 목표의 글).
 * 기대 결과를 뒤에서부터 빼고, 그래도 넘으면 오래된 탐색 → 데이터 이름 → 케이스 → 배운 줄 순서로 뺀다. 맵 목록은 결과 검사가 써서 빼지 않는다
 */
export function 재료짓기(원본: 재료원본, 덤: Record<string, unknown> = {}, 상한 = 재료상한): Record<string, unknown> & 재료 {
  const 줄 = (c: 재료원본['cases'][number], 기대: boolean): string => [c.tcId, c.name, ...(기대 && c.expected.length > 0 ? [c.expected.join(' / ')] : [])].join(' | ');
  const 것 = {
    ...덤,
    learned: [...원본.learned],
    data: [...원본.data],
    cases: 원본.cases.map((c) => 줄(c, true)),
    explorations: [...원본.explorations],
    maps: 원본.maps,
    truncated: [] as string[],
  };
  const 글자 = (v: unknown): number => JSON.stringify(v).length;
  // 뺀 것의 이름을 적을 자리를 미리 남긴다
  let 넘침 = 글자(것) + 100 - 상한;
  if (넘침 <= 100) return 것;
  for (let i = 것.cases.length - 1; i >= 0 && 넘침 > 0; i -= 1) {
    const 짧은 = 줄(원본.cases[i]!, false);
    넘침 -= 글자(것.cases[i]) - 글자(짧은);
    것.cases[i] = 짧은;
  }
  것.truncated.push('expected');
  for (const 이름 of ['explorations', 'data', 'cases', 'learned'] as const) {
    if (넘침 <= 0) break;
    것.truncated.push(이름);
    while (넘침 > 0 && 것[이름].length > 0) 넘침 -= 글자(것[이름].pop()) + 1;
  }
  return 것;
}

/** 후보를 뽑을 배운 데이터가 있나. 재료로 쓰지 않는 종류만 있으면 없는 것이다 */
export async function 배운데이터있나(서비스: number, 손?: 묻기): Promise<boolean> {
  const r = await (손 ?? (await 풀())).query(`SELECT 1 FROM game_element g WHERE g.service_id = $1 AND ${쓰는줄} LIMIT 1`, [서비스]);
  return r.rows.length > 0;
}

/** 걷는 바닥이 있는 곳과 그 맵의 마지막 점검. 걷지 못한 칸은 칸 글자 3 이다 (도메인/탐색적테스트 §7 `맵`) */
async function 맵목록(서비스: number): Promise<맵재료[]> {
  const r = await (await 풀()).query<{ key: string; name: string; day: string | null; unwalked: number | null }>(
    `SELECT g.key, g.name, m.day, m.unwalked
       FROM game_element g
       LEFT JOIN LATERAL (
         SELECT to_char(x.finished_at AT TIME ZONE 'Asia/Seoul', 'YYYY-MM-DD') AS day,
                length(x.map->>'cells') - length(replace(x.map->>'cells', '3', '')) AS unwalked
           FROM explore_run_goal x JOIN authoring_request a ON a.id = x.request_id
          WHERE a.service_id = g.service_id AND x.map_key = g.key AND x.status = 'DONE' AND x.map IS NOT NULL
          ORDER BY x.finished_at DESC NULLS LAST, x.id DESC LIMIT 1) m ON true
      WHERE g.service_id = $1 AND g.kind = 'STAGE' AND ${쓰는줄}
        AND jsonb_typeof(g.learned->'data'->'맵'->'걷기') = 'object' AND NOT (g.learned->'data'->'맵'->'걷기' ? '없음')
      ORDER BY g.key COLLATE "C"`,
    [서비스],
  );
  return r.rows.map((x) => ({ key: x.key, name: x.name, lastChecked: x.day, unwalked: x.unwalked }));
}

async function 이전탐색들(서비스: number): Promise<이전탐색[]> {
  const r = await (await 풀()).query<{ id: string; goals: 이전탐색['goals'] }>(
    `SELECT a.id, COALESCE((
              SELECT jsonb_agg(jsonb_build_object('title', x.title, 'notTried', x.not_tried, 'findings', COALESCE((
                       SELECT jsonb_agg(jsonb_build_object('title', f.title, 'repro', f.repro, 'verdict', f.verdict) ORDER BY f.seq)
                         FROM explore_finding f WHERE f.run_goal_id = x.id), '[]'::jsonb)) ORDER BY x.seq)
                FROM explore_run_goal x WHERE x.request_id = a.id AND x.status = 'DONE'), '[]'::jsonb) AS goals
       FROM authoring_request a
      WHERE a.service_id = $1 AND a.kind = 'EXPLORE' AND a.status IN ('DONE', 'STOPPED', 'FAILED')
        AND EXISTS (SELECT 1 FROM explore_run_goal x WHERE x.request_id = a.id AND x.status = 'DONE')
      ORDER BY a.id DESC LIMIT $2`,
    [서비스, 이전탐색수],
  );
  return r.rows.map((x) => ({ id: Number(x.id), goals: x.goals }));
}

async function 원본읽기(서비스: number): Promise<재료원본> {
  const pool = await 풀();
  const [줄들, 케이스들, explorations, maps] = await Promise.all([
    pool.query<{ kind: string; name: string; text: string; belief: string | null }>(
      `SELECT g.kind, g.name, g.learned->>'text' AS text, g.learned->>'belief' AS belief FROM game_element g WHERE g.service_id = $1 AND ${쓰는줄} ORDER BY g.kind, g.key COLLATE "C"`,
      [서비스],
    ),
    pool.query<{ tc_id: string; name: string; expected: string[] | null }>(
      `SELECT c.tc_id, c.name, c.verify_statements AS expected
         FROM test_case c JOIN service s ON s.prefix = split_part(c.tc_id, '-', 1)
        WHERE s.id = $1 AND c.is_active ORDER BY c.tc_id COLLATE "C"`,
      [서비스],
    ),
    이전탐색들(서비스),
    맵목록(서비스),
  ]);
  const 이름 = (표: Readonly<Record<string, string>>, 값: string | null): string => (값 !== null && Object.hasOwn(표, 값) ? 표[값]! : (값 ?? ''));
  const 글 = (x: (typeof 줄들.rows)[number]): string => `[${이름(요소종류, x.kind)}] ${x.name}: ${x.text}${x.belief === null ? '' : ` (${이름(믿음, x.belief)})`}`;
  return {
    learned: 줄들.rows.filter((x) => x.kind !== 'DATA').map(글),
    data: 줄들.rows.filter((x) => x.kind === 'DATA').map((x) => x.name),
    cases: 케이스들.rows.map((c) => ({ tcId: c.tc_id, name: c.name, expected: c.expected ?? [] })),
    explorations,
    maps,
  };
}

/**
 * 가져간 일의 재료를 만들어 그 일의 input 에 남긴다. 완료 알림이 같은 맵 목록으로 결과를 본다.
 * 검토 일은 기다리는 사이 목표를 수정하거나 삭제했으면 이유를 낸다. 부르는 곳이 그 일을 실패로 닫아 토큰을 쓰지 않는다
 */
export async function 탐색재료(jobId: number, 서비스: number, kind: 'EXPLORE_GOALS' | 'EXPLORE_REVIEW', input: unknown): Promise<{ input: Record<string, unknown> } | { error: string }> {
  const pool = await 풀();
  let 덤: Record<string, unknown> = {};
  if (kind === 'EXPLORE_REVIEW') {
    const { goalId, text } = input as { goalId?: unknown; text?: unknown };
    if ((await pool.query('SELECT 1 FROM explore_goal WHERE job_id = $1', [jobId])).rows.length === 0) return { error: '검토하기 전에 목표가 수정되거나 삭제되었습니다' };
    덤 = { goalId, text };
  }
  const 만든 = 재료짓기(await 원본읽기(서비스), 덤);
  await pool.query('UPDATE perf_ai_job SET input = $2 WHERE id = $1', [jobId, JSON.stringify(만든)]);
  return { input: 만든 };
}
