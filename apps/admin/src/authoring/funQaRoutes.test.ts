// fun QA 작성 통로 — 요청 검사(BAD_FUNQA · NOT_GAME_SERVICE · FUNQA_NEEDS_FEATURE) · 자료 0 제출 · 열린 작성 · 재실행 물려받기 · 끝내기 result.funQa · GET funqa (도메인/작성 §7 · 게임 §3.10 결정 42)

import Fastify, { type FastifyInstance } from 'fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { QA리포트를맡긴다 } from '../reporting/qaReport.js';
import authoringAgentRoutes from './agentRoutes.js';
import authoringAssetRoutes from './assets.js';
import funQaRoutes from './funQaRoutes.js';
import { 열린작성 } from './openRoots.js';
import authoringRoutes from './routes.js';

const 연결 = process.env.DATABASE_URL;
const 접두사 = 'XFQ';
const 앱접두사 = 'XFQA';
const 맥 = 'xfq-맥';

const 리포트 = (덮을: Record<string, unknown> = {}) => ({
  summary: '두 맵 모두 못 깼어요',
  stages: [{ key: 's1', name: '첫 맵', plays: 12, cleared: 0 }],
  items: [{ id: 'XFQ-FQ-001', stage: 's1', name: '버틴 시간', value: '37초', plays: 2, ai: '보스에서 졌어요', where: '세계수 체력', unit: '초', span: '6웨이브 → 0', agg: '판마다' }],
  ...덮을,
});

describe.skipIf(연결 === undefined)('fun QA 작성 통로', () => {
  let app: FastifyInstance;
  let 서비스 = 0;
  let 앱서비스 = 0;

  const q = async <T extends object>(sql: string, 값: unknown[] = []) => {
    const { pool } = await import('../db/index.js');
    return pool.query<T & Record<string, unknown>>(sql, 값);
  };
  const 넣기 = async (칸: { kind?: string; status: string; params?: object; source?: number; service?: number; result?: object; discarded?: boolean }): Promise<number> => {
    const r = await q<{ id: string }>(
      `INSERT INTO authoring_request (service_id, kind, source_id, params, requested_by, requested_by_name, status, claimed_by, result, finished_at, discarded_at, stop_reason, stopped_by)
       VALUES ($1, $2, $3, $4, $9, '검사', $5, $6, $7, CASE WHEN $5 = 'DONE' THEN now() END, CASE WHEN $8 THEN now() END,
               CASE WHEN $5 = 'STOPPED' THEN 'USER' END, CASE WHEN $5 = 'STOPPED' THEN 'xfq' END)
       RETURNING id`,
      [칸.service ?? 서비스, 칸.kind ?? 'AUTHOR', 칸.source ?? null, JSON.stringify(칸.params ?? {}), 칸.status, 칸.status === 'RUNNING' ? 맥 : null, 칸.result === undefined ? null : JSON.stringify(칸.result), 칸.discarded === true, 맥],
    );
    return Number(r.rows[0]!.id);
  };
  const 요청 = (본문: Record<string, unknown>, 접 = 접두사) =>
    app.inject({ method: 'POST', url: `/api/authoring/requests?service=${접}`, payload: { kind: 'AUTHOR', ...본문 } });
  const 끝내기 = (id: number, 본문: object) =>
    app.inject({ method: 'POST', url: `/api/authoring/requests/${id}/finish?service=${접두사}`, payload: 본문 });
  const 읽기 = (접 = 접두사) => app.inject({ method: 'GET', url: `/api/authoring/funqa?service=${접}` });
  const 상태 = async (id: number) => (await q<{ status: string }>('SELECT status FROM authoring_request WHERE id = $1', [id])).rows[0]!.status;
  const 치우기 = async () => {
    await q('DELETE FROM qa_report WHERE service_id = ANY($1::bigint[])', [[서비스, 앱서비스]]);
    await q('DELETE FROM authoring_request WHERE service_id = ANY($1::bigint[])', [[서비스, 앱서비스]]);
    await q('DELETE FROM game_element WHERE service_id = $1', [서비스]);
  };
  const 지도넣기 = async (key: string, learned: object, kind = 'STAGE') => {
    await q(`INSERT INTO game_element (service_id, kind, key, name, learned) VALUES ($1, $2, $3, $3, $4)`, [서비스, kind, key, JSON.stringify(learned)]);
  };
  const 맵들 = async () => {
    await 지도넣기('stage:Winter', { text: '맵 선택 창 1번째 맵 "소심한 눈사람"(소형 · 쉬움). 들어가면', belief: 'CONFIRMED', data: { 맵: { 적: { 값: { a: 1 } }, 지킬것: { 값: { b: 1 } } } } });
    await 지도넣기('stage:Desert', { text: '맵 선택 창 2번째 맵 "뜨거운 사막"(중형 · 보통). 들어가면', belief: 'CONFIRMED', data: { 맵: { 적: { 값: { a: 1 } }, 지킬것: { 값: { b: 1 } } } } });
    await 지도넣기('stage:메인메뉴', { text: '메인 메뉴. 인원수 선택 창(1P~2P)', belief: 'CONFIRMED', data: {} });
  };
  // 끝났고 반영 전인 작성은 열린 작성이라 새 요청을 막는다 — 병합까지 끝난 기능 작성으로 차린다
  const 기능끝남 = async () => {
    const id = await 넣기({ status: 'DONE' });
    await 넣기({ kind: 'MERGE', status: 'DONE', source: id });
    return id;
  };

  beforeAll(async () => {
    const g = await q<{ id: string }>(
      `INSERT INTO service (prefix, name, color, tests_repo, tests_dir, kind, game_platform) VALUES ($1, 'XFQ fun QA 검사용', '#3A5FCD', '', 'xfq', 'GAME', 'android')
       ON CONFLICT (prefix) DO UPDATE SET is_active = true RETURNING id`,
      [접두사],
    );
    서비스 = Number(g.rows[0]!.id);
    const a = await q<{ id: string }>(
      `INSERT INTO service (prefix, name, color, tests_repo, tests_dir) VALUES ($1, 'XFQA 게임 아님 검사용', '#3A5FCD', '', 'xfqa')
       ON CONFLICT (prefix) DO UPDATE SET is_active = true RETURNING id`,
      [앱접두사],
    );
    앱서비스 = Number(a.rows[0]!.id);
    process.env.AUTHORING_AGENT_USER = 맥;
    app = Fastify();
    app.decorateRequest('user', null);
    app.addHook('preHandler', async (req) => {
      req.user = { username: 맥, displayName: '검사', role: 'member', dashboard: 'read', mustChangePassword: false, services: [] };
    });
    await app.register(authoringRoutes, { prefix: '/api' });
    await app.register(authoringAssetRoutes, { prefix: '/api' });
    await app.register(authoringAgentRoutes, { prefix: '/api' });
    await app.register(funQaRoutes, { prefix: '/api' });
    await app.ready();
  });

  beforeEach(치우기);

  afterAll(async () => {
    await app.close();
    await 치우기();
    await q('DELETE FROM service WHERE id = ANY($1::bigint[])', [[서비스, 앱서비스]]);
  });

  describe('요청', () => {
    it('funQa 가 true 가 아니거나 figma · compare · gamePads 와 같이 오면 400 BAD_FUNQA 다', async () => {
      await 기능끝남();
      const 고름 = async (본문: Record<string, unknown>) => (await 요청(본문)).json();
      expect(await 고름({ params: { funQa: false } })).toEqual({ error: 'BAD_FUNQA' });
      expect(await 고름({ params: { funQa: 'true' } })).toEqual({ error: 'BAD_FUNQA' });
      expect(await 고름({ params: { funQa: true }, figma: ['https://www.figma.com/design/abc/x'] })).toEqual({ error: 'BAD_FUNQA' });
      expect(await 고름({ params: { funQa: true }, compare: true })).toEqual({ error: 'BAD_FUNQA' });
      expect(await 고름({ params: { funQa: true }, gamePads: ['ps5'] })).toEqual({ error: 'BAD_FUNQA' });
    });

    it('게임이 아닌 애플리케이션이면 400 NOT_GAME_SERVICE 다', async () => {
      const res = await 요청({ params: { funQa: true } }, 앱접두사);
      expect([res.statusCode, res.json()]).toEqual([400, { error: 'NOT_GAME_SERVICE' }]);
    });

    it('끝난 게임 기능 작성이 없으면 409 FUNQA_NEEDS_FEATURE 다 — 실패 · 폐기 · fun QA 끼리 · 고치기는 문턱을 못 넘긴다', async () => {
      await 넣기({ status: 'FAILED' });
      await 넣기({ status: 'DONE', discarded: true });
      await 넣기({ status: 'DONE', params: { funQa: true } });
      await 넣기({ status: 'DONE', params: { edits: [] } });
      const res = await 요청({ params: { funQa: true } });
      expect([res.statusCode, res.json()]).toEqual([409, { error: 'FUNQA_NEEDS_FEATURE' }]);
    });

    it('끝난 게임 기능 작성이 있으면 초안이 서고 params 에 funQa · maps · players 가 남는다', async () => {
      await 기능끝남();
      await 맵들();
      const res = await 요청({ params: { funQa: true, maps: ['stage:Winter', 'stage:Desert'], players: [1, 2] } });
      expect(res.statusCode).toBe(201);
      const { id } = res.json<{ id: number }>();
      const 행 = (await q<{ params: { funQa?: boolean; maps?: string[]; players?: number[] }; status: string }>('SELECT params, status FROM authoring_request WHERE id = $1', [id])).rows[0]!;
      expect([행.params.funQa, 행.params.maps, 행.params.players, 행.status]).toEqual([true, ['stage:Winter', 'stage:Desert'], [1, 2], 'DRAFT']);
    });

    it('maps · players 가 없거나 비었거나 겹치거나 선택지에 없으면 400 BAD_FUNQA 다', async () => {
      await 기능끝남();
      await 맵들();
      const 고름 = async (params: Record<string, unknown>) => (await 요청({ params: { funQa: true, ...params } })).json();
      const 막힘 = { error: 'BAD_FUNQA' };
      expect(await 고름({})).toEqual(막힘);
      expect(await 고름({ maps: [], players: [1] })).toEqual(막힘);
      expect(await 고름({ maps: ['stage:Winter'], players: [] })).toEqual(막힘);
      expect(await 고름({ maps: ['stage:Winter', 'stage:Winter'], players: [1] })).toEqual(막힘);
      expect(await 고름({ maps: ['stage:없는맵'], players: [1] })).toEqual(막힘);
      expect(await 고름({ maps: ['stage:메인메뉴'], players: [1] })).toEqual(막힘);
      expect(await 고름({ maps: ['stage:Winter'], players: [3] })).toEqual(막힘);
    });

    it('funQa 없이 maps · players 가 오면 400 BAD_FUNQA 다', async () => {
      await 기능끝남();
      await 맵들();
      expect((await 요청({ params: { maps: ['stage:Winter'] } })).json()).toEqual({ error: 'BAD_FUNQA' });
      expect((await 요청({ params: { players: [1] } })).json()).toEqual({ error: 'BAD_FUNQA' });
    });

    it('자료가 0 이어도 제출하면 PENDING 이고, fun QA 가 아닌 초안은 NO_ASSETS 다', async () => {
      await 기능끝남();
      await 맵들();
      const { id } = (await 요청({ params: { funQa: true, maps: ['stage:Winter'], players: [1] } })).json<{ id: number }>();
      const 낸 = await app.inject({ method: 'POST', url: `/api/authoring/requests/${id}/submit?service=${접두사}` });
      expect(낸.statusCode).toBe(200);
      expect(await 상태(id)).toBe('PENDING');
      await q(`UPDATE authoring_request SET status = 'DONE' WHERE id = $1`, [id]);
      const 일반 = await 넣기({ status: 'DRAFT' });
      expect((await app.inject({ method: 'POST', url: `/api/authoring/requests/${일반}/submit?service=${접두사}` })).json()).toEqual({ error: 'NO_ASSETS' });
    });
  });

  describe('열린 작성', () => {
    it('끝난 fun QA 는 열린 작성이 아니고 대기 · 도는 중 fun QA 는 열린 작성이다', async () => {
      const 끝 = await 넣기({ status: 'DONE', params: { funQa: true } });
      expect(await 열린작성(서비스)).toEqual([]);
      const 대기 = await 넣기({ status: 'PENDING', params: { funQa: true } });
      const 도는 = await 넣기({ status: 'RUNNING', params: { funQa: true } });
      expect(await 열린작성(서비스)).toEqual([대기, 도는]);
      expect(끝).toBeGreaterThan(0);
    });

    it('끝난 fun QA 를 원본으로 한 반영 요청은 409 다', async () => {
      const 원본 = await 넣기({ status: 'DONE', params: { funQa: true } });
      const res = await app.inject({ method: 'POST', url: `/api/authoring/merges?service=${접두사}`, payload: { sourceId: 원본 } });
      expect(res.statusCode).toBe(409);
    });
  });

  describe('재실행', () => {
    it('본문 params 의 funQa 는 400 BAD_FUNQA 이고, 원본의 funQa 는 물려받는다', async () => {
      const 원본 = await 넣기({ status: 'FAILED', params: { funQa: true, maps: ['stage:Winter'], players: [1] } });
      const 막힘 = await app.inject({ method: 'POST', url: `/api/authoring/requests?service=${접두사}`, payload: { kind: 'RERUN', sourceId: 원본, params: { funQa: true } } });
      expect([막힘.statusCode, 막힘.json()]).toEqual([400, { error: 'BAD_FUNQA' }]);
      const 됨 = await app.inject({ method: 'POST', url: `/api/authoring/requests?service=${접두사}`, payload: { kind: 'RERUN', sourceId: 원본 } });
      expect(됨.statusCode).toBe(201);
      const 행 = (await q<{ params: { funQa?: boolean; maps?: string[]; players?: number[] } }>('SELECT params FROM authoring_request WHERE id = $1', [됨.json<{ id: number }>().id])).rows[0]!;
      expect([행.params.funQa, 행.params.maps, 행.params.players]).toEqual([true, ['stage:Winter'], [1]]);
      const 맵만 = await app.inject({ method: 'POST', url: `/api/authoring/requests?service=${접두사}`, payload: { kind: 'RERUN', sourceId: 원본, params: { maps: ['stage:Winter'] } } });
      expect([맵만.statusCode, 맵만.json()]).toEqual([400, { error: 'BAD_FUNQA' }]);
    });
  });

  describe('끝내기 result.funQa', () => {
    it('fun QA 행의 DONE 에 맞는 리포트를 실으면 그대로 저장한다', async () => {
      const id = await 넣기({ status: 'RUNNING', params: { funQa: true } });
      expect((await 끝내기(id, { status: 'DONE', result: { funQa: 리포트() } })).statusCode).toBe(200);
      const 행 = (await q<{ result: { funQa: unknown } }>('SELECT result FROM authoring_request WHERE id = $1', [id])).rows[0]!;
      expect(행.result.funQa).toEqual(리포트());
    });

    it('빌드를 받은 fun QA 가 DONE 으로 끝나면 그 빌드의 QA 리포트가 다시 만들어진다', async () => {
      const id = await 넣기({ status: 'RUNNING', params: { funQa: true } });
      await q(`UPDATE authoring_request SET build_no = '59', build_env = 'qa', started_at = now() WHERE id = $1`, [id]);
      expect((await 끝내기(id, { status: 'DONE', result: { funQa: 리포트() } })).statusCode).toBe(200);
      // 다시 만들기는 한 줄로 차례로 돈다 — 뒤에 하나를 더 맡겨 기다리면 앞 일이 끝났다
      await QA리포트를맡긴다({ funqaId: 0 });
      const 리포트줄 = (await q<{ funqa_ids: string[] }>('SELECT funqa_ids FROM qa_report WHERE bundle_key = $1', [`B:${서비스}:qa:59`])).rows;
      expect(리포트줄.map((r) => r.funqa_ids.map(Number))).toEqual([[id]]);
    });

    it('fun QA 가 아닌 행에 실리면 400 BAD_RESULT funQa 다', async () => {
      const id = await 넣기({ status: 'RUNNING' });
      const res = await 끝내기(id, { status: 'DONE', result: { funQa: 리포트() } });
      expect([res.statusCode, res.json()]).toEqual([400, { error: 'BAD_RESULT', detail: 'funQa' }]);
      expect(await 상태(id)).toBe('RUNNING');
    });

    it('fun QA 행의 DONE 에 없거나 모양이 틀리면 400 BAD_RESULT funQa 다', async () => {
      const id = await 넣기({ status: 'RUNNING', params: { funQa: true } });
      expect((await 끝내기(id, { status: 'DONE', result: {} })).json()).toEqual({ error: 'BAD_RESULT', detail: 'funQa' });
      expect((await 끝내기(id, { status: 'DONE', result: { funQa: 리포트({ summary: '' }) } })).json()).toEqual({ error: 'BAD_RESULT', detail: 'funQa' });
      const 남의번호 = 리포트({ items: [{ ...리포트().items[0], id: 'ZZZ-FQ-001' }] });
      expect((await 끝내기(id, { status: 'DONE', result: { funQa: 남의번호 } })).json()).toEqual({ error: 'BAD_RESULT', detail: 'funQa' });
      expect(await 상태(id)).toBe('RUNNING');
    });

    it('fun QA 행이 실패로 끝날 때는 리포트가 없어도 된다', async () => {
      const id = await 넣기({ status: 'RUNNING', params: { funQa: true } });
      expect((await 끝내기(id, { status: 'FAILED', error: '못 돌렸다' })).statusCode).toBe(200);
    });
  });

  describe('GET /api/authoring/funqa', () => {
    it('게임이 아니면 400 NOT_GAME_SERVICE 다', async () => {
      expect((await 읽기(앱접두사)).json()).toEqual({ error: 'NOT_GAME_SERVICE' });
    });

    it('아무것도 없으면 canStart false · request · report null 이다', async () => {
      expect((await 읽기()).json()).toEqual({ canStart: false, options: { maps: [], players: [1] }, request: null, report: null });
    });

    it('지도의 STAGE 줄에서 맵 · 인원 선택지(options)를 낸다', async () => {
      await 맵들();
      expect((await 읽기()).json<{ options: unknown }>().options).toEqual({
        maps: [
          { key: 'stage:Winter', name: '소심한 눈사람', level: '쉬움' },
          { key: 'stage:Desert', name: '뜨거운 사막', level: '보통' },
        ],
        players: [1, 2],
      });
    });

    it('기능 작성이 끝나면 canStart true 이고 가장 늦게 끝난 fun QA 의 리포트를 낸다', async () => {
      await 기능끝남();
      await 넣기({ status: 'DONE', params: { funQa: true }, result: { funQa: 리포트({ summary: '옛 리포트' }) } });
      const 최신 = await 넣기({ status: 'DONE', params: { funQa: true }, result: { funQa: 리포트() } });
      await 넣기({ status: 'DONE', params: { funQa: true }, result: { funQa: 리포트({ summary: '폐기됨' }) }, discarded: true });
      await q(`UPDATE authoring_request SET finished_at = now() + interval '1 hour' WHERE id = $1`, [최신]);
      const 답 = (await 읽기()).json<{ canStart: boolean; request: { id: number; finishedAt: string; requestedByName: string }; report: unknown }>();
      expect(답.canStart).toBe(true);
      expect(답.request).toMatchObject({ id: 최신, requestedByName: '검사' });
      expect(답.report).toEqual(리포트());
    });

    it('저장된 리포트 모양이 틀리면 request 는 있고 report 만 null 이다', async () => {
      const id = await 넣기({ status: 'DONE', params: { funQa: true }, result: { funQa: { summary: '' } } });
      const 답 = (await 읽기()).json<{ request: { id: number }; report: unknown }>();
      expect([답.request.id, 답.report]).toEqual([id, null]);
    });
  });
});
