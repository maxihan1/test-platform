// fun QA [측정] · [리포트] 통로 — 측정 목록 · 번호로 리포트 · 1P 최선 작전 저장 · 실제 플레이만 하는 측정 요청 · 에이전트 자료 (도메인/작성-통로 §7 · 게임-플레이 "fun QA 작성")

import Fastify, { type FastifyInstance } from 'fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import authoringAgentRoutes from './agentRoutes.js';
import funQaRoutes from './funQaRoutes.js';
import { 다시플레이빌드 } from './funQaStore.js';
import authoringRoutes from './routes.js';

const 연결 = process.env.DATABASE_URL;
const 접두사 = 'XFM';
const 맥 = 'xfm-맥';

const 칸 = (stage: string, 덮을: Record<string, unknown> = {}) => ({ stage, waves: 2, reached: 2, hp: [9, 8], teams: [], plants: [], actions: [], loadouts: [], shared: null, ...덮을 });
const 리포트 = (실제?: Record<string, unknown>) => ({
  summary: '눈사람만 혼자 클리어했어요',
  caveat: '시뮬레이션 결과이고 실제 플레이로 확인하지 않았습니다. 플레이 횟수는 시뮬 횟수입니다.',
  stages: [
    { key: 'stage:Winter@1P', name: '소심한 눈사람 1P', plays: 10, cleared: 9 },
    { key: 'stage:Desert@1P', name: '뜨거운 사막 1P', plays: 10, cleared: 0 },
  ],
  items: [],
  sim: { maps: [{ key: 'stage:Winter', baseHp: 10, base: null, paths: [] }], cells: [칸('stage:Winter@1P', 실제 === undefined ? {} : { actual: 실제 }), 칸('stage:Desert@1P', { reached: 0 })] },
});
const 작전 = { world: '/* 세계 */', maps: { 'stage:Winter': { character: '보보', loadout: '해바라기+선인장', waves: 2, follow: { 정책: [], 버금: [], 모델: {} } } } };
const 깸 = { result: 'clear', reached: 2, hp: [9, 9], sec: 120, why: null };

describe.skipIf(연결 === undefined)('fun QA 측정 · 리포트 통로', () => {
  let app: FastifyInstance;
  let 서비스 = 0;

  const q = async <T extends object>(sql: string, 값: unknown[] = []) => {
    const { pool } = await import('../db/index.js');
    return pool.query<T & Record<string, unknown>>(sql, 값);
  };
  const 넣기 = async (칸들: { kind?: string; status: string; params?: object; result?: object; discarded?: boolean; build?: string; source?: number }): Promise<number> => {
    const r = await q<{ id: string }>(
      `INSERT INTO authoring_request (service_id, kind, params, requested_by, requested_by_name, status, claimed_by, result, finished_at, discarded_at, build_no, build_env, source_id)
       VALUES ($1, $2, $3, $8, '검사', $4, $5, $6, CASE WHEN $4 = 'DONE' THEN now() END, CASE WHEN $7 THEN now() END, $9::text, CASE WHEN $9::text IS NULL THEN NULL ELSE 'qa' END, $10)
       RETURNING id`,
      [서비스, 칸들.kind ?? 'AUTHOR', JSON.stringify(칸들.params ?? {}), 칸들.status, 칸들.status === 'RUNNING' ? 맥 : null, 칸들.result === undefined ? null : JSON.stringify(칸들.result), 칸들.discarded === true, 맥, 칸들.build ?? null, 칸들.source ?? null],
    );
    return Number(r.rows[0]!.id);
  };
  const 측정 = { funQa: true, maps: ['stage:Winter', 'stage:Desert'], players: [1] };
  const 끝난측정 = (덮을: { result?: object; build?: string } = {}) => 넣기({ status: 'DONE', params: 측정, result: { funQa: 리포트(), funQaPlans: 작전 }, build: '59', ...덮을 });
  const 요청 = (params: Record<string, unknown>) => app.inject({ method: 'POST', url: `/api/authoring/requests?service=${접두사}`, payload: { kind: 'AUTHOR', params } });
  const 치우기 = async () => {
    await q('DELETE FROM qa_report WHERE service_id = $1', [서비스]);
    await q('DELETE FROM authoring_request WHERE service_id = $1', [서비스]);
    await q('DELETE FROM app_build WHERE service_id = $1', [서비스]);
    await q(`UPDATE service SET game_platform = 'windows' WHERE id = $1`, [서비스]);
  };

  beforeAll(async () => {
    const g = await q<{ id: string }>(
      `INSERT INTO service (prefix, name, color, tests_repo, tests_dir, kind, game_platform) VALUES ($1, 'XFM fun QA 측정 검사용', '#3A5FCD', '', 'xfm', 'GAME', 'windows')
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
    await app.register(authoringRoutes, { prefix: '/api' });
    await app.register(authoringAgentRoutes, { prefix: '/api' });
    await app.register(funQaRoutes, { prefix: '/api' });
    await app.ready();
  });

  beforeEach(치우기);

  afterAll(async () => {
    await app.close();
    await 치우기();
    await q('DELETE FROM service WHERE id = $1', [서비스]);
  });

  it('끝내기 result.funQaPlans 는 실제 플레이만 하는 측정이 아닌 fun QA DONE 에만 실린다', async () => {
    const 끝내기 = (id: number, result: object) => app.inject({ method: 'POST', url: `/api/authoring/requests/${id}/finish?service=${접두사}`, payload: { status: 'DONE', result } });
    const 됨 = await 넣기({ status: 'RUNNING', params: 측정 });
    expect((await 끝내기(됨, { funQa: 리포트(), funQaPlans: 작전 })).statusCode).toBe(200);
    expect((await q<{ result: { funQaPlans: unknown } }>('SELECT result FROM authoring_request WHERE id = $1', [됨])).rows[0]!.result.funQaPlans).toEqual(작전);
    const 다시 = await 넣기({ status: 'RUNNING', params: { ...측정, replayOf: 됨 } });
    expect((await 끝내기(다시, { funQa: 리포트(), funQaPlans: 작전 })).json()).toEqual({ error: 'BAD_RESULT', detail: 'funQaPlans' });
    const 틀림 = await 넣기({ status: 'RUNNING', params: 측정 });
    expect((await 끝내기(틀림, { funQa: 리포트(), funQaPlans: { world: '', maps: {} } })).json()).toEqual({ error: 'BAD_RESULT', detail: 'funQaPlans' });
  });

  it('끝내기 본문이 서버 기본 1MiB 를 넘어도 작전 상한 안이면 저장한다 — 2P~4P 칸 작전이 본문 상한에 막혀 저장되지 않았다(#16839)', async () => {
    const 됨 = await 넣기({ status: 'RUNNING', params: 측정 });
    const 큰작전 = { world: 작전.world, maps: Object.fromEntries(Array.from({ length: 40 }, (_, i) => [`stage:M${i}@1P`, { ...작전.maps['stage:Winter'], follow: { 모델: { 길: 'x'.repeat(30_000) } } }])) };
    const res = await app.inject({ method: 'POST', url: `/api/authoring/requests/${됨}/finish?service=${접두사}`, payload: { status: 'DONE', result: { funQa: 리포트(), funQaPlans: 큰작전 } } });
    expect(res.statusCode).toBe(200);
    expect(Object.keys((await q<{ result: { funQaPlans: { maps: object } } }>('SELECT result FROM authoring_request WHERE id = $1', [됨])).rows[0]!.result.funQaPlans.maps)).toHaveLength(40);
  });

  it('측정 목록은 최근 것부터 원래 측정 · 실제 플레이만 한 측정을 다 싣고, 원래 측정은 덧붙인 리포트로 1P 클리어 · 실제 플레이 수를 센다', async () => {
    const 원래 = await 끝난측정();
    await 넣기({ status: 'DONE', params: { ...측정, players: [1], maps: ['stage:Winter'], replayOf: 원래 }, result: { funQa: 리포트(깸) }, build: '59' });
    const 도는 = await 넣기({ status: 'RUNNING', params: { ...측정, play: false } });
    await 넣기({ status: 'DRAFT', params: 측정 });
    await 넣기({ status: 'DONE', params: 측정, result: { funQa: 리포트() }, discarded: true });
    const { runs } = (await app.inject({ method: 'GET', url: `/api/authoring/funqa/runs?service=${접두사}` })).json<{ runs: Record<string, unknown>[] }>();
    expect(runs.map((r) => [r.replayOf, r.status, r.play, r.cleared1P, r.played])).toEqual([
      [null, 'RUNNING', false, null, null],
      [원래, 'DONE', true, null, null],
      [null, 'DONE', true, 1, 1],
    ]);
    expect(runs[2]).toMatchObject({ id: 원래, buildNo: '59', maps: ['stage:Winter', 'stage:Desert'], players: [1], requestedByName: '검사' });
    expect(runs[0]!.id).toBe(도는);
  });

  it('측정 목록의 실제 플레이 수는 1P 클리어 수와 같은 1P 칸만 센다 — 2P 칸을 플레이해도 n/m 이 1P 칸 수를 넘지 않는다', async () => {
    const r = 리포트(깸);
    const 둘 = { ...r, stages: [...r.stages, { key: 'stage:Winter@2P', name: '소심한 눈사람 2P', plays: 10, cleared: 5 }], sim: { ...r.sim!, cells: [...r.sim!.cells, 칸('stage:Winter@2P', { actual: 깸 })] } };
    const 원래 = await 끝난측정({ result: { funQa: 둘 } });
    const { runs } = (await app.inject({ method: 'GET', url: `/api/authoring/funqa/runs?service=${접두사}` })).json<{ runs: Record<string, unknown>[] }>();
    expect(runs.find((x) => x.id === 원래)).toMatchObject({ cleared1P: 1, played: 1 });
  });

  it('측정 목록의 실제 플레이 수는 시뮬이 클리어한 1P 칸만 센다 — 클리어하지 못한 칸을 플레이해도 n/m 이 1P 클리어 칸 수를 넘지 않는다', async () => {
    const r = 리포트(깸);
    const 진 = { result: 'fail', reached: 0, hp: [0], sec: 30, why: '1웨이브에서 실패했습니다(마지막으로 읽은 거점 HP 0)' };
    const 둘 = { ...r, sim: { ...r.sim, cells: r.sim.cells.map((c) => (c.stage === 'stage:Desert@1P' ? { ...c, actual: 진 } : c)) } };
    const 원래 = await 끝난측정({ result: { funQa: 둘 } });
    const { runs } = (await app.inject({ method: 'GET', url: `/api/authoring/funqa/runs?service=${접두사}` })).json<{ runs: Record<string, unknown>[] }>();
    expect(runs.find((x) => x.id === 원래)).toMatchObject({ cleared1P: 1, played: 1 });
  });

  it('측정 목록은 실패한 측정의 이유를 error 로, 이어서 측정할 수 있는지를 canResume 으로 싣는다 — [측정]이 [테스트 작성] 상세로 가지 않고 보인다', async () => {
    const 실패 = await 넣기({ status: 'FAILED', params: 측정 });
    await q("UPDATE authoring_request SET error = '설계 검사를 못 실행했다', finished_at = now() WHERE id = $1", [실패]);
    const 끝 = await 끝난측정();
    const { runs } = (await app.inject({ method: 'GET', url: `/api/authoring/funqa/runs?service=${접두사}` })).json<{ runs: { id: number; error: unknown; canResume: unknown }[] }>();
    expect(runs.map((r) => [r.id, r.error, r.canResume])).toEqual([[끝, null, false], [실패, '설계 검사를 못 실행했다', true]]);
  });

  it('측정 목록의 canDiscard 는 삭제 통로와 같은 규칙이다 — 내가 건 마지막 FAILED · STOPPED 만 참이고, 이어받은 앞 측정 · 남이 건 측정 · DONE 은 거짓이다', async () => {
    const 이어받힌 = await 넣기({ status: 'FAILED', params: 측정 });
    const 이은것 = await 넣기({ kind: 'RERUN', status: 'FAILED', params: 측정, source: 이어받힌 });
    const 남의것 = await 넣기({ status: 'FAILED', params: 측정 });
    await q("UPDATE authoring_request SET requested_by = 'xfm-남' WHERE id = $1", [남의것]);
    const 끝 = await 끝난측정();
    const 목록 = async () =>
      (await app.inject({ method: 'GET', url: `/api/authoring/funqa/runs?service=${접두사}` })).json<{ runs: { id: number; canDiscard: unknown }[] }>().runs.map((r) => [r.id, r.canDiscard]);
    expect(await 목록()).toEqual([[끝, false], [남의것, false], [이은것, true], [이어받힌, false]]);
    expect((await app.inject({ method: 'POST', url: `/api/authoring/requests/${이은것}/discard?service=${접두사}` })).statusCode).toBe(200);
    expect(await 목록()).toEqual([[끝, false], [남의것, false]]);
  });

  it('번호로 읽으면 가장 늦게 끝난 실제 플레이만 한 측정의 리포트와 작전이 저장된 맵을 준다. 없는 번호 · 다시 플레이 번호는 404 다', async () => {
    const 원래 = await 끝난측정();
    const 읽기 = (id: number | string) => app.inject({ method: 'GET', url: `/api/authoring/funqa?service=${접두사}&id=${id}` });
    expect((await 읽기(원래)).json()).toMatchObject({ request: { id: 원래, buildNo: '59' }, report: 리포트(), plans: ['stage:Winter@1P'] });
    const 다시 = await 넣기({ status: 'DONE', params: { ...측정, maps: ['stage:Winter'], replayOf: 원래 }, result: { funQa: 리포트(깸) } });
    expect((await 읽기(원래)).json<{ report: unknown }>().report).toEqual(리포트(깸));
    expect((await 읽기(다시)).statusCode).toBe(404);
    expect((await 읽기('x')).json()).toEqual({ error: 'BAD_ID' });
  });

  it('실제 플레이만 하는 측정은 작전이 저장된 맵 · 1P 만 받고 원래 측정의 빌드를 적는다', async () => {
    // 끝났고 반영 전인 작성은 열린 작성이라 새 요청을 막는다 — 병합까지 끝난 기능 작성으로 차린다
    await 넣기({ kind: 'MERGE', status: 'DONE', source: await 넣기({ status: 'DONE' }) });
    const 원래 = await 끝난측정();
    const 막힘 = { error: 'BAD_FUNQA' };
    expect((await 요청({ funQa: true, replayOf: 원래, maps: ['stage:Desert'], players: [1] })).json()).toEqual(막힘);
    expect((await 요청({ funQa: true, replayOf: 원래, maps: ['stage:Winter'], players: [2] })).json()).toEqual(막힘);
    expect((await 요청({ funQa: true, replayOf: 원래, maps: ['stage:Winter'], players: [1], play: false })).json()).toEqual(막힘);
    expect((await 요청({ funQa: true, replayOf: 999_999_999, maps: ['stage:Winter'], players: [1] })).json()).toEqual(막힘);
    expect((await 요청({ replayOf: 원래 })).json()).toEqual(막힘);
    const 됨 = await 요청({ funQa: true, replayOf: 원래, maps: ['stage:Winter'], players: [1] });
    expect(됨.statusCode).toBe(201);
    const 행 = (await q<{ build_no: string; build_env: string }>('SELECT build_no, build_env FROM authoring_request WHERE id = $1', [됨.json<{ id: number }>().id])).rows[0]!;
    expect([행.build_no, 행.build_env]).toEqual(['59', 'qa']);
  });

  it('2P 이상 칸 작전이 저장됐으면 그 인원 하나로 실제 플레이만 하는 측정을 걸고, 에이전트는 맵 × 인원 칸의 작전만 받는다', async () => {
    await 넣기({ kind: 'MERGE', status: 'DONE', source: await 넣기({ status: 'DONE' }) });
    const 팀칸 = { character: '보보 + 루미', loadout: '해바라기 / 선인장', waves: 2, follow: { 모델: {}, 작전들: [] } };
    const 원래 = await 끝난측정({ result: { funQa: 리포트(), funQaPlans: { world: 작전.world, maps: { 'stage:Winter@1P': 작전.maps['stage:Winter'], 'stage:Winter@2P': 팀칸 } } } });
    const 읽기 = (id: number) => app.inject({ method: 'GET', url: `/api/authoring/funqa?service=${접두사}&id=${id}` });
    expect((await 읽기(원래)).json<{ plans: string[] }>().plans).toEqual(['stage:Winter@1P', 'stage:Winter@2P']);
    const 막힘 = { error: 'BAD_FUNQA' };
    expect((await 요청({ funQa: true, replayOf: 원래, maps: ['stage:Winter'], players: [3] })).json()).toEqual(막힘);
    expect((await 요청({ funQa: true, replayOf: 원래, maps: ['stage:Winter'], players: [1, 2] })).json()).toEqual(막힘);
    expect((await 요청({ funQa: true, replayOf: 원래, maps: ['stage:Winter'], players: [5] })).json()).toEqual(막힘);
    expect((await 요청({ funQa: true, replayOf: 원래, maps: ['stage:Winter'], players: [2] })).statusCode).toBe(201);
    const 다시 = await 넣기({ status: 'RUNNING', params: { ...측정, maps: ['stage:Winter'], players: [2], replayOf: 원래 } });
    const 답 = await app.inject({ method: 'GET', url: `/api/authoring/requests/${다시}/funqa-replay?service=${접두사}` });
    expect(답.json()).toEqual({ report: 리포트(), plans: { world: 작전.world, maps: { 'stage:Winter@2P': 팀칸 } } });
  });

  it('[측정]의 play 는 false 만 받는다', async () => {
    await 넣기({ kind: 'MERGE', status: 'DONE', source: await 넣기({ status: 'DONE' }) });
    expect((await 요청({ ...측정, play: true })).json()).toEqual({ error: 'BAD_FUNQA' });
    expect((await 요청({ play: false })).json()).toEqual({ error: 'BAD_FUNQA' });
  });

  it('에이전트는 실제 플레이만 하는 측정의 원래 리포트와 고른 맵의 작전을 받는다', async () => {
    const 원래 = await 끝난측정();
    const 다시 = await 넣기({ status: 'RUNNING', params: { ...측정, maps: ['stage:Winter'], replayOf: 원래 } });
    const 답 = await app.inject({ method: 'GET', url: `/api/authoring/requests/${다시}/funqa-replay?service=${접두사}` });
    expect(답.json()).toEqual({ report: 리포트(), plans: { world: 작전.world, maps: { 'stage:Winter@1P': 작전.maps['stage:Winter'] } } });
    const 보통 = await 넣기({ status: 'RUNNING', params: 측정 });
    expect((await app.inject({ method: 'GET', url: `/api/authoring/requests/${보통}/funqa-replay?service=${접두사}` })).json()).toEqual({ error: 'NOT_REPLAY' });
  });

  it('[리포트] 목록(reports=1)은 끝난 원래 측정만 50개다 — 다시 플레이 · 실패가 자리를 먹지 않는다. 형이 틀린 cleared 도 목록을 깨지 않는다', async () => {
    const 원래 = await 끝난측정();
    await 넣기({ status: 'DONE', params: { ...측정, maps: ['stage:Winter'], replayOf: 원래 }, result: { funQa: 리포트(깸) } });
    await 넣기({ status: 'FAILED', params: 측정 });
    const 이상한 = await 넣기({ status: 'DONE', params: 측정, result: { funQa: { ...리포트(), stages: [{ key: 'stage:X@1P', name: 'X', plays: 1, cleared: 'x' }] } } });
    const 답 = await app.inject({ method: 'GET', url: `/api/authoring/funqa/runs?service=${접두사}&reports=1` });
    expect(답.json<{ runs: { id: number; cleared1P: number | null }[] }>().runs.map((r) => [r.id, r.cleared1P])).toEqual([[이상한, 0], [원래, 1]]);
  });

  it('id 없이 읽는 최신 리포트는 가장 늦게 끝난 원래 측정이고 그 측정의 지금 리포트다 — 옛 측정을 나중에 다시 플레이해도 바뀌지 않는다', async () => {
    const 옛 = await 끝난측정();
    const 새 = await 끝난측정({ result: { funQa: 리포트(깸) } });
    await q(`UPDATE authoring_request SET finished_at = now() + interval '1 hour' WHERE id = $1`, [새]);
    await 넣기({ status: 'DONE', params: { ...측정, maps: ['stage:Winter'], replayOf: 옛 }, result: { funQa: 리포트({ ...깸, result: 'fail' }) } });
    await q(`UPDATE authoring_request SET finished_at = now() + interval '2 hour' WHERE params->>'replayOf' = $1`, [String(옛)]);
    expect((await app.inject({ method: 'GET', url: `/api/authoring/funqa?service=${접두사}` })).json()).toMatchObject({ request: { id: 새 }, report: 리포트(깸) });
  });

  it('Windows PC 게임이 아니면 작전이 있어도 실제 플레이만 하는 측정을 받지 않고 상세의 plans 가 빈다', async () => {
    await 넣기({ kind: 'MERGE', status: 'DONE', source: await 넣기({ status: 'DONE' }) });
    const 원래 = await 끝난측정();
    await q(`UPDATE service SET game_platform = 'android' WHERE id = $1`, [서비스]);
    expect((await 요청({ funQa: true, replayOf: 원래, maps: ['stage:Winter'], players: [1] })).json()).toEqual({ error: 'BAD_FUNQA' });
    expect((await app.inject({ method: 'GET', url: `/api/authoring/funqa?service=${접두사}&id=${원래}` })).json()).toMatchObject({ plans: [] });
  });

  it('실제 플레이만 하는 측정과 그 다시 실행은 원래 측정의 빌드 파일을 설치하고, 파일이 지워졌으면 다른 빌드로 가지 않는다', async () => {
    const 원래 = await 끝난측정();
    const b = await q<{ id: string }>(`INSERT INTO app_build (service_id, env, build_no, file_path, uploaded_by) VALUES ($1, 'qa', '59', 'x.zip', 'xfm-맥'), ($1, 'qa', '61', 'y.zip', 'xfm-맥') RETURNING id`, [서비스]);
    const 실패 = await 넣기({ status: 'FAILED', params: { ...측정, maps: ['stage:Winter'], replayOf: 원래 } });
    const 다시 = await 넣기({ kind: 'RERUN', status: 'RUNNING', source: 실패, params: { ...측정, maps: ['stage:Winter'], replayOf: 원래 } });
    expect(await 다시플레이빌드(다시)).toBe(Number(b.rows[0]!.id));
    await q(`UPDATE app_build SET file_path = NULL, app_url = NULL WHERE id = $1`, [b.rows[0]!.id]);
    expect(await 다시플레이빌드(다시)).toBeUndefined();
  });
});
