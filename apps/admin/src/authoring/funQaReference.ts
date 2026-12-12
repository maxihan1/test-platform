// fun QA 정답지 읽기 — 사람이 싱크 측정 도구로 맞춘 데이터(funqa_*)에서 그 측정과 같은 빌드의 실제 플레이 기록과 칸마다 사람 최선 작전 클리어율을 꺼낸다 (게임-결정 48 · 작성-통로-에이전트 §7 funqa-reference)

import { db } from './store.js';

export interface 펀QA정답지 {
  plays: { id: number; buildNo: string; scene: string; data: unknown }[];
  best: { scene: string; players: number; plan: string; runs: number; clear: number }[];
}

/** 기록 한 건은 실측 300KB 안팎이다(real-out21.json 276KB). 응답이 커지지 않게 건수 · 한 건 크기 · 합친 크기를 자른다 */
export const 정답지상한 = { 기록: 30, 기록바이트: 1_000_000, 합친바이트: 8_000_000, 작전이름: 100 } as const;

/** 측정의 빌드(build_no)가 없거나 그 빌드의 사람 데이터가 없으면 둘 다 빈 배열이다. 빌드가 다르면 차이가 AI 탓인지 빌드 탓인지 가를 수 없어서다 */
export async function 정답지읽기(서비스: number, 요청번호: number): Promise<펀QA정답지> {
  const pool = await db();
  const 빌드 = (await pool.query<{ build_no: string | null }>('SELECT build_no FROM authoring_request WHERE id = $1', [요청번호])).rows[0]?.build_no ?? null;
  if (빌드 === null) return { plays: [], best: [] };
  // 장면이 없는 옛 기록은 맵을 맞출 수 없어 뺀다
  const plays = await pool.query<{ id: string; build_no: string; scene: string; data: unknown }>(
    `SELECT id, build_no, scene, data FROM (
       SELECT id, build_no, scene, data, started_at,
              sum(octet_length(data::text)) OVER (ORDER BY started_at DESC NULLS LAST, id DESC) AS 합
         FROM funqa_real_play
        WHERE service_id = $1 AND build_no = $2 AND kind = 'play' AND scene IS NOT NULL AND octet_length(data::text) <= $3
     ) x WHERE 합 <= $5
      ORDER BY started_at DESC NULLS LAST, id DESC LIMIT $4`,
    [서비스, 빌드, 정답지상한.기록바이트, 정답지상한.기록, 정답지상한.합친바이트],
  );
  // 장면 · 인원마다 가장 높은 엔진판의 회차만 두고, 그 가운데 모델 · 작전마다 가장 늦게 시작한 묶음 하나만 센다.
  // 엔진판 · 손 표본 · 모델이 다른 회차를 한 클리어율에 섞지 않고, 옛 엔진판에서만 돈 작전이 최선으로 뽑히지 않게 한다.
  // 모델은 source 를 가리지 않는다(사람이 손으로 맞춘 hand 모델이 정답지라서)
  const best = await pool.query<{ scene: string; players: number; plan: string; runs: number; wins: number }>(
    `WITH r AS (
       SELECT m.scene, cardinality(s.team) AS players, s.map_model_id, s.plan_id, s.batch_id, b.engine_version, b.started_at, s.win
         FROM funqa_sim_round s
         JOIN funqa_map_model m ON m.id = s.map_model_id
         JOIN funqa_build_data d ON d.id = m.build_data_id
         JOIN funqa_sim_batch b ON b.id = s.batch_id
        WHERE s.service_id = $1 AND s.kind = 'montecarlo' AND d.build_no = $2
     ), top AS (
       SELECT * FROM r WHERE engine_version = (SELECT max(engine_version) FROM r r2 WHERE r2.scene = r.scene AND r2.players = r.players)
     ), pick AS (
       SELECT DISTINCT ON (scene, players, map_model_id, plan_id) scene, players, map_model_id, plan_id, batch_id
         FROM top ORDER BY scene, players, map_model_id, plan_id, started_at DESC, batch_id DESC
     ), agg AS (
       SELECT t.scene, t.players, t.plan_id, count(*)::int AS runs, (count(*) FILTER (WHERE t.win))::int AS wins
         FROM top t JOIN pick USING (scene, players, map_model_id, plan_id, batch_id) GROUP BY t.scene, t.players, t.map_model_id, t.plan_id
     )
     SELECT DISTINCT ON (a.scene, a.players) a.scene, a.players, left(p.name, $3) AS plan, a.runs, a.wins
       FROM agg a JOIN funqa_plan p ON p.id = a.plan_id
      ORDER BY a.scene, a.players, a.wins::float8 / a.runs DESC, a.runs DESC, p.name`,
    [서비스, 빌드, 정답지상한.작전이름],
  );
  return {
    plays: plays.rows.map((x) => ({ id: Number(x.id), buildNo: x.build_no, scene: x.scene, data: x.data })),
    best: best.rows.map((x) => ({ scene: x.scene, players: x.players, plan: x.plan, runs: x.runs, clear: x.wins / x.runs })),
  };
}
