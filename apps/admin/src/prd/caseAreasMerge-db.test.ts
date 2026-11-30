// 케이스 영역 목록 — 끝 보고에 실려 오고 반영(MERGE)이 DONE 으로 끝날 때만 서비스 설정에 더해지는지 (도메인/작성 §3.6 「★ 원장」 「영역 번호」)

import Fastify, { type FastifyInstance } from 'fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import authoringAgentRoutes from '../authoring/agentRoutes.js';
import { 영역칸읽기 } from './caseAreasMerge.js';

vi.mock('../catalog/scanRun.js', () => ({ 병합뒤훑기: async () => undefined }));

const 연결 = process.env.DATABASE_URL;
const 접두사 = 'XCA';
const 에이전트 = 'xca-agent';
const 식물 = { code: 'PLANT', name: '식물' };
const 상점 = { code: 'SHOP', name: '상점' };

describe.skipIf(연결 === undefined)('케이스 영역 — 병합 뒤 서비스 설정에 더하기', () => {
  let app: FastifyInstance;
  let 서비스 = 0;
  const 원래 = process.env.AUTHORING_AGENT_USER;

  const pool = async () => (await import('../db/index.js')).pool;
  const q = async <T extends object = Record<string, unknown>>(sql: string, 값: unknown[] = []) => (await pool()).query<T>(sql, 값);
  const 행넣기 = async (칸: Record<string, unknown>): Promise<number> => {
    const 이름들 = Object.keys(칸);
    const r = await q<{ id: string }>(
      `INSERT INTO authoring_request (service_id, requested_by, requested_by_name, ${이름들.join(', ')})
       VALUES ($1, 'xca-writer', '영역 병합 검사', ${이름들.map((_, i) => `$${String(i + 2)}`).join(', ')}) RETURNING id`,
      [서비스, ...이름들.map((k) => 칸[k])],
    );
    return Number(r.rows[0]!.id);
  };
  const 도는작성 = () => 행넣기({ kind: 'AUTHOR', status: 'RUNNING', claimed_by: 에이전트, started_at: new Date(), params: '{}' });
  const 도는머지 = (원본: number) => 행넣기({ kind: 'MERGE', source_id: 원본, status: 'RUNNING', claimed_by: 에이전트, started_at: new Date() });
  const 끝내기 = (id: number, 본문: object) => app.inject({ method: 'POST', url: `/api/authoring/requests/${String(id)}/finish`, payload: 본문 });
  const 영역들 = async () => (await q<{ case_areas: unknown }>('SELECT case_areas FROM service WHERE id = $1', [서비스])).rows[0]!.case_areas;
  const 영역넣기 = (v: unknown) => q('UPDATE service SET case_areas = $2::jsonb WHERE id = $1', [서비스, JSON.stringify(v)]);
  const 치우기 = async () => {
    await q(`DELETE FROM authoring_request WHERE service_id = $1 AND kind = 'MERGE'`, [서비스]);
    await q('DELETE FROM authoring_request WHERE service_id = $1', [서비스]);
    await 영역넣기([]);
  };

  beforeAll(async () => {
    const s = await q<{ id: string }>(
      `INSERT INTO service (prefix, name, color, tests_repo, tests_dir) VALUES ($1, 'XCA 영역 병합 검사용', '#3A5FCD', '', 'xca') RETURNING id`,
      [접두사],
    );
    서비스 = Number(s.rows[0]!.id);
    process.env.AUTHORING_AGENT_USER = 에이전트;
    app = Fastify();
    app.decorateRequest('user', null);
    app.addHook('preHandler', async (req) => {
      req.user = { username: 에이전트, displayName: '작성 에이전트', role: 'member' as const, dashboard: 'read' as const, mustChangePassword: false, services: [] };
    });
    await app.register(authoringAgentRoutes, { prefix: '/api' });
    await app.ready();
  });

  beforeEach(치우기);

  afterAll(async () => {
    await app.close();
    await 치우기();
    await q('DELETE FROM service WHERE id = $1', [서비스]);
    if (원래 === undefined) delete process.env.AUTHORING_AGENT_USER;
    else process.env.AUTHORING_AGENT_USER = 원래;
  });

  it('작성이 끝났을 때는 안 바뀌고, 그 실행을 반영한 MERGE 가 DONE 으로 끝나면 더해진다', async () => {
    const 작성 = await 도는작성();
    expect((await 끝내기(작성, { status: 'DONE', result: { caseAreas: [식물, 상점] } })).statusCode).toBe(200);
    expect(await 영역들()).toEqual([]);
    const 머지 = await 도는머지(작성);
    expect((await 끝내기(머지, { status: 'DONE', result: { pulled: true } })).statusCode).toBe(200);
    expect(await 영역들()).toEqual([식물, 상점]);
  });

  it('반영이 실패하면 더하지 않는다', async () => {
    const 작성 = await 도는작성();
    await 끝내기(작성, { status: 'DONE', result: { caseAreas: [식물] } });
    expect((await 끝내기(await 도는머지(작성), { status: 'FAILED', error: 'CI 가 빨갛다' })).statusCode).toBe(200);
    expect(await 영역들()).toEqual([]);
  });

  it('없는 code 만 끝에 더하고 있는 줄은 이름이 달라도 안 바꾼다', async () => {
    await 영역넣기([{ code: 'PLANT', name: '옛 이름' }]);
    const 작성 = await 도는작성();
    await 끝내기(작성, { status: 'DONE', result: { caseAreas: [식물, 상점] } });
    await 끝내기(await 도는머지(작성), { status: 'DONE', result: { pulled: true } });
    expect(await 영역들()).toEqual([{ code: 'PLANT', name: '옛 이름' }, 상점]);
  });

  it('더해서 50줄을 넘으면 하나도 안 더하고 반영 error 에 남긴다 — 반영은 DONE 그대로', async () => {
    await 영역넣기(Array.from({ length: 49 }, (_, i) => ({ code: `A${String(i).padStart(2, '0')}`, name: '영역' })));
    const 작성 = await 도는작성();
    await 끝내기(작성, { status: 'DONE', result: { caseAreas: [식물, 상점] } });
    const 머지 = await 도는머지(작성);
    expect((await 끝내기(머지, { status: 'DONE', result: { pulled: true } })).statusCode).toBe(200);
    expect(((await 영역들()) as unknown[]).length).toBe(49);
    const 줄 = (await q<{ status: string; error: string | null }>('SELECT status, error FROM authoring_request WHERE id = $1', [머지])).rows[0];
    expect(줄).toEqual({ status: 'DONE', error: '영역 목록 50줄 초과' });
  });

  it('반영에 이미 error 가 있으면 덮지 않고 뒤에 덧붙인다', async () => {
    await 영역넣기(Array.from({ length: 49 }, (_, i) => ({ code: `A${String(i).padStart(2, '0')}`, name: '영역' })));
    const 작성 = await 도는작성();
    await 끝내기(작성, { status: 'DONE', result: { caseAreas: [식물, 상점] } });
    const 머지 = await 도는머지(작성);
    await q('UPDATE authoring_request SET error = $2 WHERE id = $1', [머지, '앞 경고']);
    await 끝내기(머지, { status: 'DONE', result: { pulled: true } });
    const 줄 = (await q<{ error: string | null }>('SELECT error FROM authoring_request WHERE id = $1', [머지])).rows[0];
    expect(줄?.error).toBe('앞 경고 · 영역 목록 50줄 초과');
  });

  it('형식이 틀리거나 작성 DONE 이 아닌 끝내기가 실으면 400 BAD_RESULT caseAreas 로 받지 않는다', async () => {
    const 작성 = await 도는작성();
    const 틀림 = await 끝내기(작성, { status: 'DONE', result: { caseAreas: [{ code: 'UI', name: '화면' }] } });
    expect([틀림.statusCode, 틀림.json()]).toEqual([400, { error: 'BAD_RESULT', detail: 'caseAreas' }]);
    const 실패 = await 끝내기(작성, { status: 'FAILED', error: '못 했다', result: { caseAreas: [식물] } });
    expect([실패.statusCode, 실패.json()]).toEqual([400, { error: 'BAD_RESULT', detail: 'caseAreas' }]);
    const 머지 = await 도는머지(작성);
    const 반영 = await 끝내기(머지, { status: 'DONE', result: { pulled: true, caseAreas: [식물] } });
    expect([반영.statusCode, 반영.json()]).toEqual([400, { error: 'BAD_RESULT', detail: 'caseAreas' }]);
  });

  it('집기 응답 칸 — 목록이 비었으면 키가 없고 있으면 { code, name } 줄을 싣는다', async () => {
    expect(await 영역칸읽기(서비스)).toEqual({});
    await 영역넣기([식물]);
    expect(await 영역칸읽기(서비스)).toEqual({ caseAreas: [식물] });
  });
});
