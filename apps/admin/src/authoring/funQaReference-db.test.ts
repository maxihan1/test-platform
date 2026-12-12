// fun QA 정답지 통로 — 같은 빌드의 사람 실제 플레이 기록과 칸마다 사람 최선 작전 클리어율만 준다 (게임-결정 48 · 작성-통로-에이전트 §7 funqa-reference)

import Fastify, { type FastifyInstance } from 'fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import funQaRoutes from './funQaRoutes.js';

const 연결 = process.env.DATABASE_URL;
const 접두사 = 'XFN';
const 맥 = 'xfn-맥';

describe.skipIf(연결 === undefined)('fun QA 정답지 통로', () => {
  let app: FastifyInstance;
  let 서비스 = 0;

  const q = async <T extends object>(sql: string, 값: unknown[] = []) => {
    const { pool } = await import('../db/index.js');
    return pool.query<T & Record<string, unknown>>(sql, 값);
  };
  const 번호 = (r: { rows: { id: string }[] }) => Number(r.rows[0]!.id);
  const 요청넣기 = async (params: object, build: string | null = '59'): Promise<number> =>
    번호(await q<{ id: string }>(
      `INSERT INTO authoring_request (service_id, kind, params, requested_by, requested_by_name, status, claimed_by, build_no, build_env)
       VALUES ($1, 'AUTHOR', $2, $3, '검사', 'RUNNING', $3, $4::text, CASE WHEN $4::text IS NULL THEN NULL ELSE 'qa' END) RETURNING id`,
      [서비스, JSON.stringify(params), 맥, build],
    ));
  const 빌드넣기 = async (build: string) =>
    번호(await q<{ id: string }>(`INSERT INTO funqa_build_data (service_id, build_no, build_values, calc) VALUES ($1, $2, '{}', '{}') RETURNING id`, [서비스, build]));
  const 모델넣기 = async (빌드: number, scene: string, source = 'build') =>
    번호(await q<{ id: string }>(`INSERT INTO funqa_map_model (service_id, build_data_id, map, scene, name, source, model, grid, hash) VALUES ($1, $2, $3, $3, $3, $4, '{}', '{}', $5) RETURNING id`, [서비스, 빌드, scene, source, `${scene}-${source}`]));
  const 작전넣기 = async (name: string) =>
    번호(await q<{ id: string }>(`INSERT INTO funqa_plan (service_id, name, plan, hash) VALUES ($1, $2, '{}', $2) RETURNING id`, [서비스, name]));
  const 묶음넣기 = async (engine: number, 시작: string) =>
    번호(await q<{ id: string }>(`INSERT INTO funqa_sim_batch (service_id, started_at, command, engine_version) VALUES ($1, $2, 'montecarlo', $3) RETURNING id`, [서비스, 시작, engine]));
  /** 이긴 회차 wins 개와 진 회차를 합쳐 runs 개 */
  const 회차넣기 = async (묶음: number, 모델: number, 작전: number, team: string[], runs: number, wins: number) => {
    for (let i = 0; i < runs; i += 1)
      await q(`INSERT INTO funqa_sim_round (service_id, batch_id, map_model_id, plan_id, kind, team, hand, seed, win, wave_hp) VALUES ($1, $2, $3, $4, 'montecarlo', $5, '{}', $6, $7, '{}')`, [서비스, 묶음, 모델, 작전, team, i, i < wins]);
  };
  const 기록넣기 = async (build: string, kind: string, file: string, scene: string | null, 시작: string | null = null) =>
    번호(await q<{ id: string }>(`INSERT INTO funqa_real_play (service_id, build_no, kind, file, scene, started_at, data) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`, [서비스, build, kind, file, scene, 시작, JSON.stringify({ 파일: file })]));
  const 읽기 = (id: number) => app.inject({ method: 'GET', url: `/api/authoring/requests/${id}/funqa-reference?service=${접두사}` });
  const 치우기 = async () => {
    for (const 표 of ['funqa_sim_round', 'funqa_sim_batch', 'funqa_plan', 'funqa_real_play', 'funqa_map_model', 'funqa_build_data', 'authoring_request']) await q(`DELETE FROM ${표} WHERE service_id = $1`, [서비스]);
  };

  beforeAll(async () => {
    const g = await q<{ id: string }>(
      `INSERT INTO service (prefix, name, color, tests_repo, tests_dir, kind, game_platform) VALUES ($1, 'XFN fun QA 정답지 검사용', '#3A5FCD', '', 'xfn', 'GAME', 'windows')
       ON CONFLICT (prefix) DO UPDATE SET is_active = true RETURNING id`,
      [접두사],
    );
    서비스 = Number(g.rows[0]!.id);
    process.env.AUTHORING_AGENT_USER = 맥;
    app = Fastify();
    app.decorateRequest('user', null);
    app.addHook('preHandler', async (req) => {
      req.user = { username: 맥, displayName: '검사', role: 'member', dashboard: 'read', mustChangePassword: false, services: [] };
    });
    await app.register(funQaRoutes, { prefix: '/api' });
  });

  beforeEach(치우기);

  afterAll(async () => {
    await app.close();
    await 치우기();
    await q('DELETE FROM service WHERE id = $1', [서비스]);
  });

  it('같은 빌드의 장면 있는 실제 플레이 기록만 늦은 차례로 준다 — 측정 기록 · 장면 없는 기록 · 다른 빌드는 뺀다', async () => {
    const 옛 = await 기록넣기('59', 'play', 'real-out20.json', 'BossRoom3', '2026-12-10T00:00:00Z');
    const 새 = await 기록넣기('59', 'play', 'real-out21.json', 'BossRoom3', '2026-12-11T00:00:00Z');
    await 기록넣기('59', 'measure', 'melee-out1.json', 'BossRoom3');
    await 기록넣기('59', 'play', 'real-out4.json', null);
    await 기록넣기('60', 'play', 'real-out30.json', 'BossRoom3');
    const 답 = await 읽기(await 요청넣기({ funQa: true }));
    expect(답.statusCode).toBe(200);
    expect(답.json()).toEqual({
      plays: [
        { id: 새, buildNo: '59', scene: 'BossRoom3', data: { 파일: 'real-out21.json' } },
        { id: 옛, buildNo: '59', scene: 'BossRoom3', data: { 파일: 'real-out20.json' } },
      ],
      best: [],
    });
  });

  it('칸마다 가장 높은 엔진판에서 모델 · 작전별로 가장 늦은 묶음만 세서 클리어율이 가장 높은 작전 하나를 준다', async () => {
    const 빌드 = await 빌드넣기('59');
    const 손모델 = await 모델넣기(빌드, 'BossRoom3', 'hand');
    const 가 = await 작전넣기('best_upgrade_focus_lumi');
    const 나 = await 작전넣기('plant_first');
    // 가: 옛 엔진판 묶음은 10/10 이지만 엔진판 2 의 늦은 묶음(3/10)만 센다. 같은 엔진판의 이른 묶음(9/10)도 섞지 않는다
    await 회차넣기(await 묶음넣기(1, '2026-12-11T05:00:00Z'), 손모델, 가, ['루미'], 10, 10);
    await 회차넣기(await 묶음넣기(2, '2026-12-11T01:00:00Z'), 손모델, 가, ['루미'], 10, 9);
    const 늦은 = await 묶음넣기(2, '2026-12-11T06:00:00Z');
    await 회차넣기(늦은, 손모델, 가, ['루미'], 10, 3);
    await 회차넣기(늦은, 손모델, 나, ['루미'], 5, 3);
    await 회차넣기(늦은, 손모델, 가, ['캣피', '캣피'], 4, 1);
    // 옛 엔진판에서만 돈 작전은 10/10 이어도 최선이 아니다
    await 회차넣기(await 묶음넣기(1, '2026-12-11T07:00:00Z'), 손모델, await 작전넣기('old_engine_only'), ['루미'], 10, 10);
    // 같은 장면의 다른 모델 회차는 한 클리어율에 더하지 않는다(더하면 나는 3/10 이 된다)
    await 회차넣기(늦은, await 모델넣기(빌드, 'BossRoom3'), 나, ['루미'], 5, 0);
    // 작전 이름은 리포트 상한(100자)까지만 준다
    await 회차넣기(늦은, 손모델, await 작전넣기('긴'.repeat(120)), ['루미', '루미', '루미'], 2, 1);
    // 다른 빌드의 회차는 정답지가 아니다
    await 회차넣기(늦은, await 모델넣기(await 빌드넣기('60'), 'BossRoom3'), 나, ['루미'], 10, 10);
    expect((await 읽기(await 요청넣기({ funQa: true }))).json()).toEqual({
      plays: [],
      best: [
        { scene: 'BossRoom3', players: 1, plan: 'plant_first', runs: 5, clear: 0.6 },
        { scene: 'BossRoom3', players: 2, plan: 'best_upgrade_focus_lumi', runs: 4, clear: 0.25 },
        { scene: 'BossRoom3', players: 3, plan: '긴'.repeat(100), runs: 2, clear: 0.5 },
      ],
    });
  });

  it('측정에 빌드가 없으면 둘 다 빈 배열이고, fun QA 가 아닌 요청은 400 NOT_FUNQA 다', async () => {
    await 기록넣기('59', 'play', 'real-out21.json', 'BossRoom3');
    expect((await 읽기(await 요청넣기({ funQa: true }, null))).json()).toEqual({ plays: [], best: [] });
    const 기능 = await 읽기(await 요청넣기({}));
    expect([기능.statusCode, 기능.json()]).toEqual([400, { error: 'NOT_FUNQA' }]);
  });
});
