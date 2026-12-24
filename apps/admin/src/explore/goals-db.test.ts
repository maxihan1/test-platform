// 탐색 목표 통로를 실제 DB 와 문으로 본다. 재료 고르기 · 후보 교체 · 직접 추가와 확정 · 늦은 검토 결과 · 권한과 다른 애플리케이션 (도메인/탐색적테스트 §7)

import Fastify, { type FastifyInstance } from 'fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { 인증등록 } from '../auth/gate.js';
import { 해시 } from '../auth/password.js';
import authRoutes from '../auth/routes.js';
import { 세션등록 } from '../auth/session.js';
import perfRoutes from '../perf/routes.js';
import { 집기기록지우기 } from '../scenario/flowJob.js';
import exploreRoutes from './routes.js';
import type { 탐색목록 } from './store.js';

const 연결 = process.env.DATABASE_URL;
const 계정들 = ['xvq-agent', 'xvq-writer', 'xvq-reader', 'xvq-outsider'];

describe.skipIf(연결 === undefined)('탐색 목표 통로', { timeout: 60_000 }, () => {
  let app: FastifyInstance;
  let pool: import('pg').Pool;
  // PC = Windows 게임 · 남 = 다른 프로젝트의 Windows 게임 · 폰 = Android 게임
  const 앱 = { PC: 0, 남: 0, 폰: 0 };
  const 쿠키: Record<string, string> = {};
  const 원래맥 = process.env.AUTHORING_AGENT_USER;

  const 부르기 = (누구: string, method: 'GET' | 'POST' | 'PATCH' | 'DELETE', url: string, payload?: object) =>
    app.inject({ method, url: `/api${url}`, headers: { cookie: 쿠키[누구] ?? '' }, ...(payload === undefined ? {} : { payload }) });
  const 쓰기 = async (method: 'POST' | 'PATCH' | 'DELETE', url: string, payload?: object) => {
    const r = await 부르기('xvq-writer', method, url, payload);
    return [r.statusCode, r.body === '' ? null : r.json<{ error?: string }>().error] as const;
  };
  const 목록 = async () => (await 부르기('xvq-reader', 'GET', '/explore?service=XVQ')).json<탐색목록>();
  const 집기 = async () => (await 부르기('xvq-agent', 'POST', '/perf/ai-jobs/claim')).json<{ job: { id: number; kind: string; input: Record<string, unknown> } | null }>().job;
  const 끝 = async (id: number, body: object) => (await 부르기('xvq-agent', 'POST', `/perf/ai-jobs/${String(id)}/finish`, body)).statusCode;
  const 제안 = () => 쓰기('POST', '/explore/suggest?service=XVQ');
  const 추가 = async (text: string) => {
    const r = await 부르기('xvq-writer', 'POST', '/explore/goals?service=XVQ', { text });
    expect(r.statusCode).toBe(201);
    return r.json<{ id: number }>().id;
  };
  const 플레이 = (title: string) => ({ angle: 'RULE', title, how: '해 봅니다', watch: '고기 수', why: '케이스가 없습니다' });
  const 검토 = (덮어 = {}) => ({ output: { title: '정리한 제목', how: '던집니다', watch: '쿨타임', overlap: 'XVQ-FN-001', question: null, map: null, ...덮어 } });
  const 일 = async (id: number) => (await pool.query<{ status: string; error: string | null; input: Record<string, unknown> }>('SELECT status, error, input FROM perf_ai_job WHERE id = $1', [id])).rows[0]!;
  const 탐색넣기 = async (status: string, 끝난때 = 'now()'): Promise<number> =>
    Number(
      (
        await pool.query<{ id: string }>(
          `INSERT INTO authoring_request (service_id, kind, requested_by, requested_by_name, status, stop_reason, stopped_by, started_at, finished_at)
           VALUES ($1, 'EXPLORE', 'xvq-writer', '검사', $2, $3, $4, now(), ${끝난때}) RETURNING id`,
          [앱.PC, status, status === 'STOPPED' ? 'USER' : null, status === 'STOPPED' ? 'xvq-writer' : null],
        )
      ).rows[0]!.id,
    );
  const 실행목표 = async (요청: number, seq: number, 덮어: Record<string, unknown> = {}): Promise<number> => {
    const v = { angle: 'RULE', map_key: null, title: '해 본 목표', status: 'DONE', not_tried: [], map: null, finished_at: '2026-12-20T16:00:00Z', ...덮어 };
    const r = await pool.query<{ id: string }>(
      `INSERT INTO explore_run_goal (request_id, seq, angle, map_key, title, how, watch, status, not_tried, map, finished_at) VALUES ($1, $2, $3, $4, $5, '', '', $6, $7, $8, $9) RETURNING id`,
      [요청, seq, v.angle, v.map_key, v.title, v.status, JSON.stringify(v.not_tried), v.map === null ? null : JSON.stringify(v.map), v.finished_at],
    );
    return Number(r.rows[0]!.id);
  };
  const 의심넣기 = (목표: number, seq: number, title: string, repro: string, verdict: string | null) =>
    pool.query(
      `INSERT INTO explore_finding (run_goal_id, seq, title, steps, look, expected, actual, basis, basis_text, tries, hits, repro, verdict, judged_by)
       VALUES ($1, $2, $3, '[]', '', '', '', 'ERROR', '', 2, 2, $4, $5, $6)`,
      [목표, seq, title, repro, verdict, verdict === null ? null : 'xvq-writer'],
    );
  const 배운줄 = (kind: string, key: string, name: string, learned: object) =>
    pool.query('INSERT INTO game_element (service_id, kind, key, name, learned) VALUES ($1, $2, $3, $4, $5)', [앱.PC, kind, key, name, JSON.stringify(learned)]);
  const 비우기 = async () => {
    const 앱들 = Object.values(앱);
    await pool.query('DELETE FROM explore_goal WHERE service_id = ANY($1::bigint[])', [앱들]);
    await pool.query('DELETE FROM perf_ai_job WHERE service_id = ANY($1::bigint[])', [앱들]);
    await pool.query('DELETE FROM authoring_request WHERE service_id = ANY($1::bigint[])', [앱들]);
  };

  beforeAll(async () => {
    ({ pool } = await import('../db/index.js'));
    process.env.AUTHORING_AGENT_USER = 'xvq-agent';
    app = Fastify();
    세션등록(app, 'xvq-검사용-세션-열쇠-32글자를-넘긴다-넉넉히');
    인증등록(app);
    await app.register(authRoutes, { prefix: '/api' });
    await app.register(perfRoutes, { prefix: '/api' });
    await app.register(exploreRoutes, { prefix: '/api' });
    await app.ready();

    const 프로젝트 = async (name: string) => Number((await pool.query<{ id: string }>('INSERT INTO project (name) VALUES ($1) RETURNING id', [name])).rows[0]!.id);
    const 내것 = await 프로젝트('XVQ 프로젝트');
    const 남의것 = await 프로젝트('XVQB 프로젝트');
    const 게임 = async (prefix: string, projectId: number, platform: string) =>
      Number(
        (
          await pool.query<{ id: string }>(
            `INSERT INTO service (prefix, name, color, tests_repo, tests_dir, project_id, kind, game_platform) VALUES ($1, $1, '#445566', '', $1, $2, 'GAME', $3) RETURNING id`,
            [prefix, projectId, platform],
          )
        ).rows[0]!.id,
      );
    앱.PC = await 게임('XVQ', 내것, 'windows');
    앱.폰 = await 게임('XVQA', 내것, 'android');
    앱.남 = await 게임('XVQB', 남의것, 'windows');

    const 계정 = async (username: string, projectId: number, runs: string, authoring: string) => {
      await pool.query(`INSERT INTO app_user (username, display_name, password_hash, role, is_approved, must_change_password) VALUES ($1, $1, $2, 'member', true, false)`, [username, await 해시('열려라참깨')]);
      await pool.query(`INSERT INTO user_project (username, project_id, perm_cases, perm_runs, perm_authoring) VALUES ($1, $2, 'read', $3, $4)`, [username, projectId, runs, authoring]);
      const res = await app.inject({ method: 'POST', url: '/api/auth/login', payload: { username, password: '열려라참깨' } });
      쿠키[username] = (res.headers['set-cookie'] as string).split(';')[0] ?? '';
    };
    await 계정('xvq-agent', 내것, 'none', 'write');
    await 계정('xvq-writer', 내것, 'write', 'none');
    await 계정('xvq-reader', 내것, 'read', 'none');
    await 계정('xvq-outsider', 남의것, 'write', 'none');

    await 배운줄('RULE', 'rule:고기', '고기', { text: '웨이브마다 5 늘어난다', belief: 'CONFIRMED' });
    await 배운줄('SPICE', 'spice:불', '불 꽃', { text: '넓게 때린다', belief: 'GUESS' });
    await 배운줄('RULE', 'rule:옛것', '뒤집힌 규칙', { text: '틀린 규칙', belief: 'OVERTURNED' });
    await 배운줄('DATA', 'monster:슬라임', '슬라임', { text: '체력 120', belief: 'CONFIRMED' });
    await 배운줄('DATA', 'monster:유령', '뒤집힌 유령', { text: '체력 9', belief: 'OVERTURNED' });
    for (const kind of ['PLAY', 'CALC', 'PROBE', 'FAIL', 'TRIAL', 'ASK']) await 배운줄(kind, `${kind.toLowerCase()}:하나`, `뺄 ${kind}`, { text: '재료가 아니다', belief: 'SEEN' });
    // 기획서에서만 온 줄은 배운 줄이 아니다
    await pool.query(`INSERT INTO game_element (service_id, kind, key, name, value) VALUES ($1, 'WORLD', 'zone:광장', '기획서 광장', '{}')`, [앱.PC]);
    const 걷기 = { 주소: '/NavMesh', 값: [[0, 0]], 본때: 'a' };
    await 배운줄('STAGE', 'stage:Winter', '소심한 눈사람', { text: '첫 맵', belief: 'CONFIRMED', data: { 맵: { 걷기 } } });
    await 배운줄('STAGE', 'stage:Village', '고양이 마을', { text: '둘째 맵', belief: 'CONFIRMED', data: { 맵: { 걷기 } } });
    await 배운줄('STAGE', 'stage:Menu', '메인 메뉴', { text: '메뉴', belief: 'CONFIRMED', data: { 맵: { 걷기: { 없음: '걷는 바닥이 없다' } } } });
    await 배운줄('STAGE', 'stage:NotYet', '안 가 본 맵', { text: '잠김', belief: 'SEEN', data: { 상태: '못감' } });
    await 배운줄('STAGE', 'stage:Gone', '뒤집힌 맵', { text: '없는 맵', belief: 'OVERTURNED', data: { 맵: { 걷기 } } });
    const 케이스 = (tcId: string, name: string, active: boolean, 기대: string[] | null) =>
      pool.query(
        `INSERT INTO test_case (tc_id, name, file_path, param_schema, expected_schema, is_active, verify_statements) VALUES ($1, $2, 'xvq/a.spec.ts', '{}', '{}', $3, $4)`,
        [tcId, name, active, 기대],
      );
    await 케이스('XVQ-FN-001', '고기를 센다', true, ['고기가 5 늘어난다', '숫자가 표시된다']);
    await 케이스('XVQ-FN-002', '확인 문장 없는 케이스', true, null);
    await 케이스('XVQ-FN-003', '치운 케이스', false, ['안 나온다']);
    await 케이스('XVQB-FN-001', '다른 게임 케이스', true, ['안 나온다']);
  });

  beforeEach(async () => {
    await 비우기();
    집기기록지우기();
  });

  afterAll(async () => {
    await 비우기();
    await pool.query(`DELETE FROM test_case WHERE tc_id = ANY($1)`, [['XVQ-FN-001', 'XVQ-FN-002', 'XVQ-FN-003', 'XVQB-FN-001']]);
    await pool.query('DELETE FROM user_project WHERE username = ANY($1)', [계정들]);
    await pool.query('DELETE FROM app_user WHERE username = ANY($1)', [계정들]);
    await pool.query('DELETE FROM service WHERE id = ANY($1::bigint[])', [Object.values(앱)]);
    process.env.AUTHORING_AGENT_USER = 원래맥;
    await app.close();
  });

  it('처음에는 빈 목록이고, 응답은 §7 의 필드뿐이다', async () => {
    expect(await 목록()).toEqual({ learned: true, suggest: { status: 'NONE', error: null, finishedAt: null, stale: false }, goals: [], runs: [] });
  });

  it('보기는 실행 read, 변경은 실행 write 이고, 다른 애플리케이션의 목표는 번호로도 건드리지 못한다', async () => {
    const id = await 추가('폭탄 던지기');
    for (const [누구, 답] of [['xvq-reader', 403], ['xvq-outsider', 403], ['xvq-agent', 403]] as const) {
      expect((await 부르기(누구, 'POST', '/explore/suggest?service=XVQ')).statusCode).toBe(답);
      expect((await 부르기(누구, 'POST', '/explore/goals?service=XVQ', { text: '가' })).statusCode).toBe(답);
      expect((await 부르기(누구, 'PATCH', `/explore/goals/${String(id)}`, { text: '나' })).statusCode).toBe(답);
      expect((await 부르기(누구, 'DELETE', `/explore/goals/${String(id)}`)).statusCode).toBe(답);
    }
    expect((await 부르기('xvq-outsider', 'GET', '/explore?service=XVQ')).statusCode).toBe(403);
    // 자기 애플리케이션을 붙여도 목표 번호가 정한 애플리케이션으로 본다
    const 남의것 = await 부르기('xvq-outsider', 'DELETE', `/explore/goals/${String(id)}?service=XVQB`);
    expect([남의것.statusCode, 남의것.json<{ error: string }>().error]).toEqual([403, 'SERVICE_FORBIDDEN']);
    expect((await 부르기('xvq-reader', 'DELETE', `/explore/goals/${String(id)}`)).json()).toMatchObject({ error: 'FORBIDDEN' });
    expect((await 목록()).goals).toHaveLength(1);
  });

  it('틀린 요청은 400, 없는 번호는 404, Windows PC 게임이 아니면 NOT_SUPPORTED, 배운 데이터가 없으면 NOT_LEARNED 다', async () => {
    const id = await 추가('폭탄 던지기');
    for (const text of ['', '   ', '가'.repeat(301), 3]) expect(await 쓰기('POST', '/explore/goals?service=XVQ', { text })).toEqual([400, 'INVALID_REQUEST']);
    expect(await 쓰기('PATCH', `/explore/goals/${String(id)}`, {})).toEqual([400, 'INVALID_REQUEST']);
    expect(await 쓰기('PATCH', `/explore/goals/${String(id)}`, { text: '가', confirm: true })).toEqual([400, 'INVALID_REQUEST']);
    expect(await 쓰기('PATCH', `/explore/goals/${String(id)}`, { confirm: false })).toEqual([400, 'INVALID_REQUEST']);
    expect(await 쓰기('POST', '/explore/suggest')).toEqual([400, 'INVALID_REQUEST']);
    expect(await 쓰기('PATCH', '/explore/goals/999999999', { confirm: true })).toEqual([404, 'NOT_FOUND']);
    expect(await 쓰기('DELETE', '/explore/goals/999999999')).toEqual([404, 'NOT_FOUND']);
    expect(await 쓰기('POST', '/explore/suggest?service=XVQA')).toEqual([400, 'NOT_SUPPORTED']);
    expect((await 부르기('xvq-reader', 'GET', '/explore?service=XVQA')).json()).toEqual({ error: 'NOT_SUPPORTED' });

    const 남 = (url: string, body?: object) => 부르기('xvq-outsider', 'POST', url, body);
    expect((await 부르기('xvq-outsider', 'GET', '/explore?service=XVQB')).json()).toMatchObject({ learned: false });
    expect((await 남('/explore/suggest?service=XVQB')).json()).toEqual({ error: 'NOT_LEARNED' });
    expect((await 남('/explore/goals?service=XVQB', { text: '가' })).json()).toEqual({ error: 'NOT_LEARNED' });
    // 재료로 쓰지 않는 종류만 있으면 없는 것과 같다
    await pool.query(`INSERT INTO game_element (service_id, kind, key, name, learned) VALUES ($1, 'PLAY', 'play:하나', '플레이', '{"text":"가","belief":"SEEN"}')`, [앱.남]);
    expect((await 남('/explore/suggest?service=XVQB')).statusCode).toBe(409);
  });

  it('재료는 쓰는 배운 줄 · 사용 중인 케이스 · 이전 탐색 · 걷는 맵뿐이고 그 일의 input 에 남는다', async () => {
    const 이전 = await 탐색넣기('STOPPED');
    const 목표 = await 실행목표(이전, 1, { title: '앞 목표', not_tried: [{ text: '보스', why: '시간' }] });
    await 의심넣기(목표, 1, '고기가 두 배', 'REPRODUCED', 'NOT_DEFECT');
    await 의심넣기(목표, 2, '확인 못 한 것', 'NOT_CHECKED', null);
    await 실행목표(이전, 2, { angle: 'MAP', map_key: 'stage:Winter', title: '앞 맵', map: { origin: [0, 0], size: [3, 2], cell: 1, cells: '113324' } });
    await 실행목표(이전, 3, { title: '시작 못 한 목표', status: 'SKIPPED' });
    // 목표를 하나도 실행하지 못한 탐색은 알려 줄 것이 없다
    await 실행목표(await 탐색넣기('STOPPED'), 1, { status: 'SKIPPED' });

    expect(await 제안()).toEqual([202, undefined]);
    expect((await 목록()).suggest).toMatchObject({ status: 'QUEUED' });
    const job = (await 집기())!;
    expect(job).toMatchObject({ kind: 'EXPLORE_GOALS' });
    expect(job.input).toEqual({
      learned: ['[규칙] 고기: 웨이브마다 5 늘어난다 (확인)', '[SPICE] 불 꽃: 넓게 때린다 (추측)', '[진행] 메인 메뉴: 메뉴 (확인)', '[진행] 안 가 본 맵: 잠김 (덜 봄)', '[진행] 고양이 마을: 둘째 맵 (확인)', '[진행] 소심한 눈사람: 첫 맵 (확인)'],
      data: ['슬라임'],
      cases: ['XVQ-FN-001 | 고기를 센다 | 고기가 5 늘어난다 / 숫자가 표시된다', 'XVQ-FN-002 | 확인 문장 없는 케이스'],
      explorations: [{
        id: 이전,
        goals: [
          { title: '앞 목표', notTried: [{ text: '보스', why: '시간' }], findings: [{ title: '고기가 두 배', repro: 'REPRODUCED', verdict: 'NOT_DEFECT' }, { title: '확인 못 한 것', repro: 'NOT_CHECKED', verdict: null }] },
          { title: '앞 맵', notTried: [], findings: [] },
        ],
      }],
      maps: [
        { key: 'stage:Village', name: '고양이 마을', lastChecked: null, unwalked: null },
        { key: 'stage:Winter', name: '소심한 눈사람', lastChecked: '2026-12-21', unwalked: 2 },
      ],
      truncated: [],
    });
    expect((await 일(job.id)).input).toEqual(job.input);
    // 결과는 탐색 통로로만 읽는다
    expect((await 부르기('xvq-writer', 'GET', `/perf/ai-jobs/${String(job.id)}`)).statusCode).toBe(404);
  });

  it('제안이 완료되면 AI 후보만 교체되고 직접 추가한 목표는 남는다. 실패하면 이전 후보가 그대로다', async () => {
    const 내목표 = await 추가('내 목표');
    await 끝((await 집기())!.id, 검토());

    await 제안();
    expect(await 제안()).toEqual([409, 'ALREADY_SUGGESTING']);
    const 첫 = (await 집기())!;
    expect(await 끝(첫.id, { output: { goals: [플레이('첫 후보'), { map: 'stage:Winter', why: '먼저 봅니다' }, { map: 'stage:없음', why: '' }] } })).toBe(204);
    const 앞 = await 목록();
    expect(앞.suggest).toMatchObject({ status: 'DONE', error: null, finishedAt: expect.any(String), stale: false });
    expect(앞.goals.map((g) => [g.source, g.angle, g.title, g.state])).toEqual([
      ['PERSON', 'MINE', '정리한 제목', 'REVIEWED'],
      ['AI', 'RULE', '첫 후보', 'READY'],
      ['AI', 'MAP', '소심한 눈사람 맵 점검', 'READY'],
      ['AI', 'MAP', '고양이 마을 맵 점검', 'READY'],
    ]);
    expect(앞.goals[1]).toEqual({ id: expect.any(Number), source: 'AI', angle: 'RULE', title: '첫 후보', how: '해 봅니다', watch: '고기 수', why: '케이스가 없습니다', question: null, state: 'READY', failed: false, text: null });

    // 실패 셋. 에이전트의 오류, 모양이 틀린 결과, 플레이 목표가 없는 결과
    for (const [body, 답] of [[{ error: 'claude 가 끊겼습니다' }, 204], [{ output: { goals: [] } }, 400], [{ output: { goals: [{ map: 'stage:Winter', why: '' }] } }, 400]] as const) {
      expect((await 제안())[0]).toBe(202);
      expect(await 끝((await 집기())!.id, body)).toBe(답);
      const r = await 목록();
      expect(r.suggest).toMatchObject({ status: 'FAILED', error: expect.any(String) });
      expect(r.goals).toEqual(앞.goals);
    }

    await 제안();
    const 둘 = (await 집기())!;
    expect(await 끝(둘.id, { output: { goals: [플레이('신규 후보')] } })).toBe(204);
    expect((await 목록()).goals.map((g) => g.title)).toEqual(['정리한 제목', '신규 후보', '고양이 마을 맵 점검', '소심한 눈사람 맵 점검']);
    expect((await 목록()).goals[0]!.id).toBe(내목표);
    // 이미 닫힌 일을 또 알리면 목록이 변하지 않는다
    expect(await 끝(첫.id, { output: { goals: [플레이('늦은 후보')] } })).toBe(409);
    expect((await 목록()).goals[1]!.title).toBe('신규 후보');
  });

  it('직접 추가한 목표는 검토가 완료된 뒤 사람이 확정해야만 READY 가 된다', async () => {
    const id = await 추가('  폭탄 던지기  ');
    const 길 = `/explore/goals/${String(id)}`;
    const 하나 = async () => (await 목록()).goals.find((g) => g.id === id)!;
    expect(await 하나()).toMatchObject({ source: 'PERSON', angle: 'MINE', title: '폭탄 던지기', text: '폭탄 던지기', state: 'REVIEWING', failed: false });
    expect(await 쓰기('PATCH', 길, { confirm: true })).toEqual([409, 'NOT_REVIEWED']);

    const job = (await 집기())!;
    expect(job).toMatchObject({ kind: 'EXPLORE_REVIEW', input: { goalId: id, text: '폭탄 던지기', data: ['슬라임'], truncated: [] } });
    expect(await 쓰기('PATCH', 길, { confirm: true })).toEqual([409, 'NOT_REVIEWED']);
    expect(await 끝(job.id, 검토({ question: '어느 맵입니까' }))).toBe(204);
    expect(await 하나()).toMatchObject({ title: '정리한 제목', how: '던집니다', watch: '쿨타임', why: 'XVQ-FN-001', question: '어느 맵입니까', state: 'REVIEWED', text: '폭탄 던지기' });

    // 서버 코드가 놓쳐도 확정한 사람이 없으면 DB 가 막는다
    await expect(pool.query(`UPDATE explore_goal SET state = 'READY' WHERE id = $1`, [id])).rejects.toThrow(/check constraint/);
    expect(await 쓰기('PATCH', 길, { confirm: true })).toEqual([204, null]);
    expect((await pool.query('SELECT state, confirmed_by FROM explore_goal WHERE id = $1', [id])).rows).toEqual([{ state: 'READY', confirmed_by: 'xvq-writer' }]);

    // 수정하면 확정이 풀리고 다시 검토한다. 맵 점검으로 정리되면 종류가 변한다
    expect(await 쓰기('PATCH', 길, { text: '눈사람 맵 돌기' })).toEqual([204, null]);
    expect(await 하나()).toMatchObject({ title: '눈사람 맵 돌기', how: '', question: null, state: 'REVIEWING' });
    await 끝((await 집기())!.id, 검토({ map: 'stage:Winter' }));
    expect((await pool.query('SELECT angle, map_key, confirmed_by FROM explore_goal WHERE id = $1', [id])).rows).toEqual([{ angle: 'MAP', map_key: 'stage:Winter', confirmed_by: null }]);
    expect(await 쓰기('DELETE', 길)).toEqual([204, null]);
    expect((await 목록()).goals).toEqual([]);
  });

  it('되묻기만 하고 탐색 방법이나 볼 것을 정하지 못한 목표는 확정할 수 없다', async () => {
    const id = await 추가('저번에 그거 다시');
    const 길 = `/explore/goals/${String(id)}`;
    for (const 빈것 of [{ how: '' }, { watch: '' }]) {
      await 끝((await 집기())!.id, 검토({ ...빈것, question: '무엇을 다시 해 봅니까' }));
      expect((await 목록()).goals[0]).toMatchObject({ state: 'REVIEWED', question: '무엇을 다시 해 봅니까' });
      expect(await 쓰기('PATCH', 길, { confirm: true })).toEqual([409, 'NOT_REVIEWED']);
      expect(await 쓰기('PATCH', 길, { text: '폭탄 던지기' })).toEqual([204, null]);
    }
  });

  it('검토가 실패하면 REVIEWING 그대로 failed 이고, 같은 글로 다시 부를 수 있다. 목록에 없는 맵도 실패다', async () => {
    const id = await 추가('맵 돌기');
    expect(await 끝((await 집기())!.id, 검토({ map: 'stage:없음' }))).toBe(400);
    expect((await 목록()).goals[0]).toMatchObject({ state: 'REVIEWING', failed: true, title: '맵 돌기' });
    expect(await 쓰기('PATCH', `/explore/goals/${String(id)}`, { text: '맵 돌기' })).toEqual([204, null]);
    expect((await 목록()).goals[0]).toMatchObject({ failed: false });
    expect(await 끝((await 집기())!.id, 검토())).toBe(204);
    expect((await 목록()).goals[0]).toMatchObject({ state: 'REVIEWED', failed: false });
  });

  it('검토하는 사이 수정하거나 삭제한 목표에는 늦은 결과가 적히지 않는다', async () => {
    const 수정할 = await 추가('처음 글');
    const 옛일 = (await 집기())!;
    await 쓰기('PATCH', `/explore/goals/${String(수정할)}`, { text: '다시 적은 글' });
    expect(await 끝(옛일.id, 검토({ title: '늦은 결과' }))).toBe(204);
    expect((await 목록()).goals[0]).toMatchObject({ title: '다시 적은 글', state: 'REVIEWING', failed: false });
    expect(await 끝((await 집기())!.id, 검토({ title: '맞는 결과' }))).toBe(204);
    expect((await 목록()).goals[0]).toMatchObject({ title: '맞는 결과', state: 'REVIEWED' });

    const 삭제할 = await 추가('삭제할 글');
    const 일번호 = (await 집기())!.id;
    await 쓰기('DELETE', `/explore/goals/${String(삭제할)}`);
    expect(await 끝(일번호, 검토())).toBe(204);
    expect((await 목록()).goals.map((g) => g.id)).toEqual([수정할]);

    // 아직 가져가지 않은 검토는 AI 를 부르지 않고 닫는다
    const 또 = await 추가('곧 삭제');
    const 대기 = (await pool.query<{ job_id: string }>('SELECT job_id FROM explore_goal WHERE id = $1', [또])).rows[0]!;
    await 쓰기('DELETE', `/explore/goals/${String(또)}`);
    expect(await 집기()).toBeNull();
    expect(await 일(Number(대기.job_id))).toMatchObject({ status: 'FAILED', error: expect.stringContaining('수정되거나 삭제') });
  });

  it('AI 후보는 삭제만 한다. 수정과 확정은 NOT_PERSON_GOAL 이다', async () => {
    await 제안();
    await 끝((await 집기())!.id, { output: { goals: [플레이('후보')] } });
    const 길 = `/explore/goals/${String((await 목록()).goals[0]!.id)}`;
    expect(await 쓰기('PATCH', 길, { text: '가' })).toEqual([409, 'NOT_PERSON_GOAL']);
    expect(await 쓰기('PATCH', 길, { confirm: true })).toEqual([409, 'NOT_PERSON_GOAL']);
    expect(await 쓰기('DELETE', 길)).toEqual([204, null]);
  });

  it('탐색이 대기 중이거나 실행 중이면 목록을 변경하지 못한다', async () => {
    const id = await 추가('내 목표');
    await 끝((await 집기())!.id, 검토());
    const 탐색 = await 탐색넣기('PENDING', 'NULL');
    for (const status of ['PENDING', 'RUNNING']) {
      await pool.query('UPDATE authoring_request SET status = $2 WHERE id = $1', [탐색, status]);
      expect(await 제안()).toEqual([409, 'EXPLORE_RUNNING']);
      expect(await 쓰기('POST', '/explore/goals?service=XVQ', { text: '가' })).toEqual([409, 'EXPLORE_RUNNING']);
      expect(await 쓰기('PATCH', `/explore/goals/${String(id)}`, { confirm: true })).toEqual([409, 'EXPLORE_RUNNING']);
      expect(await 쓰기('PATCH', `/explore/goals/${String(id)}`, { text: '가' })).toEqual([409, 'EXPLORE_RUNNING']);
      expect(await 쓰기('DELETE', `/explore/goals/${String(id)}`)).toEqual([409, 'EXPLORE_RUNNING']);
    }
    await expect(탐색넣기('PENDING', 'NULL')).rejects.toThrow(/authoring_request_explore_open/);
    await pool.query(`UPDATE authoring_request SET status = 'DONE' WHERE id = $1`, [탐색]);
    expect(await 쓰기('PATCH', `/explore/goals/${String(id)}`, { confirm: true })).toEqual([204, null]);
  });

  it('같은 때에 눌러도 제안 일은 하나만 선다', async () => {
    const 답들 = await Promise.all([제안(), 제안(), 제안()]);
    expect(답들.map((x) => x[0]).sort()).toEqual([202, 409, 409]);
    expect((await pool.query(`SELECT 1 FROM perf_ai_job WHERE service_id = $1`, [앱.PC])).rowCount).toBe(1);
  });

  it('최근 탐색은 목표 수 · 재현된 수 · 미판정 수와 같이 새것부터 20번이고, 제안 뒤에 실행한 탐색이 있으면 stale 이다', async () => {
    await 제안();
    await 끝((await 집기())!.id, { output: { goals: [플레이('후보')] } });
    await 탐색넣기('STOPPED');
    // 목표를 실행하기 전에 중단한 탐색은 후보에 반영할 결과가 없다
    expect((await 목록()).suggest.stale).toBe(false);
    for (let i = 0; i < 20; i += 1) await 탐색넣기('DONE');
    const 끝난것 = await 탐색넣기('FAILED');
    const 목표 = await 실행목표(끝난것, 1);
    await 실행목표(끝난것, 2, { status: 'SKIPPED' });
    await 의심넣기(목표, 1, '가', 'REPRODUCED', 'CONFIRMED');
    await 의심넣기(목표, 2, '나', 'REPRODUCED', null);
    await 의심넣기(목표, 3, '다', 'NOT_REPRODUCED', null);
    const r = await 목록();
    expect(r.suggest.stale).toBe(true);
    expect(r.runs).toHaveLength(20);
    expect(r.runs[0]).toEqual({ id: 끝난것, status: 'FAILED', stopReason: null, startedAt: expect.any(String), buildNo: null, by: '검사', goals: 2, findings: 2, unjudged: 1 });
    expect(r.runs[1]).toMatchObject({ status: 'DONE', goals: 0, findings: 0, unjudged: 0 });

    // 다시 제안하다 실패해도 지금 후보는 여전히 이전 것이다
    await 제안();
    await 끝((await 집기())!.id, { error: '끊겼습니다' });
    expect((await 목록()).suggest).toMatchObject({ status: 'FAILED', stale: true });
  });

  it('에이전트가 긴 일을 막 마치고 다음 일을 가져가기 전에는 대기 일을 꺼진 것으로 보지 않는다', async () => {
    await 제안();
    const 긴일 = (await 집기())!;
    await 추가('기다리는 목표');
    await pool.query(`UPDATE perf_ai_job SET created_at = now() - interval '3 minutes' WHERE service_id = $1 AND status = 'QUEUED'`, [앱.PC]);
    // 긴 일을 하는 동안 마지막 가져가기가 오래되었다
    집기기록지우기();
    expect(await 끝(긴일.id, { output: { goals: [플레이('후보')] } })).toBe(204);
    expect((await 목록()).goals[0]).toMatchObject({ source: 'PERSON', state: 'REVIEWING', failed: false });
  });

  it('성능 일보다 먼저 주고, 에이전트가 꺼져 있으면 2분 뒤 실패로 닫아 다시 제안할 수 있다', async () => {
    await pool.query(`INSERT INTO perf_ai_job (kind, service_id, input, status) VALUES ('SUGGEST_TARGETS', $1, '{}', 'QUEUED')`, [앱.PC]);
    const id = await 추가('내 목표');
    await 제안();
    expect([(await 집기())!.kind, (await 집기())!.kind, (await 집기())!.kind]).toEqual(['EXPLORE_REVIEW', 'EXPLORE_GOALS', 'SUGGEST_TARGETS']);

    // 가져간 일이 20분을 넘으면 닫힌다
    await pool.query(`UPDATE perf_ai_job SET claimed_at = now() - interval '21 minutes' WHERE service_id = $1 AND status = 'RUNNING'`, [앱.PC]);
    expect(await 목록()).toMatchObject({ suggest: { status: 'FAILED', error: expect.stringContaining('20분') }, goals: [{ id, failed: true }] });

    expect((await 제안())[0]).toBe(202);
    집기기록지우기();
    expect((await 목록()).suggest.status).toBe('QUEUED');
    await pool.query(`UPDATE perf_ai_job SET created_at = now() - interval '3 minutes' WHERE service_id = $1 AND status = 'QUEUED'`, [앱.PC]);
    expect((await 제안())[0]).toBe(202);
    const r = await pool.query<{ status: string; error: string | null }>(`SELECT status, error FROM perf_ai_job WHERE service_id = $1 AND kind = 'EXPLORE_GOALS' ORDER BY id`, [앱.PC]);
    expect(r.rows.slice(1)).toEqual([{ status: 'FAILED', error: '작성 에이전트가 꺼져 있습니다' }, { status: 'QUEUED', error: null }]);
  });
});
