// 작성 에이전트의 화면 기록 통로 — 문턱 · 올리기(같은 키 바꾸기 · 연결 갈아 끼우기) · 다 본 상태만 지우기 (도메인/작성 §7 「표준 기획서 통로」)

import Fastify, { type FastifyInstance } from 'fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import prdAgentRoutes from './agentRoutes.js';
import { 다봄검사, 화면검사 } from './screens.js';

const 연결 = process.env.DATABASE_URL;
const 접두사 = 'XHG';
const 에이전트 = 'xhg-agent';
// 내려보낼 때 30일 넘은 기록은 빼므로 검사 기록은 방금 훑은 것이다
const 훑은때 = new Date().toISOString();
const 화면 = (state: string, url: string, record = `# https://x.test${url.replace(':n', '1')}\n본 것`) => ({
  state, url, name: `${url} 화면`, textFp: 'aaaaaaaaaaaa', structFp: 'bbbbbbbbbbbb', record, crawledAt: 훑은때,
});

describe('화면 기록 본문 검사', () => {
  it('칸이 틀리면 그 칸 이름을 돌려준다', () => {
    expect(화면검사({ ...화면('로그인:일반 회원', '/cart'), state: '손님' })).toEqual({ error: 'BAD_SCREEN', detail: 'state' });
    expect(화면검사({ ...화면('로그인:일반 회원', '/cart'), textFp: 'XYZ' })).toEqual({ error: 'BAD_SCREEN', detail: 'textFp' });
    expect(화면검사({ ...화면('로그인:일반 회원', '/cart'), record: 'x'.repeat(200_001) })).toEqual({ error: 'BAD_SCREEN', detail: 'record' });
    expect(화면검사({ ...화면('로그인:일반 회원', '/cart'), crawledAt: '어제' })).toEqual({ error: 'BAD_SCREEN', detail: 'crawledAt' });
    expect(화면검사({ ...화면('로그인:일반 회원', '/cart'), links: [{ toUrl: '/a', via: '' }] })).toEqual({ error: 'BAD_SCREEN', detail: 'links.0.via' });
    expect(다봄검사({ seen: [], complete: true })).toEqual({ error: 'BAD_SCREEN', detail: 'complete' });
    expect(다봄검사({ seen: [{ state: '로그인:일반 회원' }], complete: [] })).toEqual({ error: 'BAD_SCREEN', detail: 'seen.0' });
    expect(다봄검사({ seen: [{ state: '로그인:일반 회원', url: '/a', name: 3 }], complete: [] })).toEqual({ error: 'BAD_SCREEN', detail: 'seen.0' });
    expect(다봄검사({ seen: [{ state: '로그인:일반 회원', url: '/a', name: 'x'.repeat(501) }], complete: [] })).toEqual({ error: 'BAD_SCREEN', detail: 'seen.0' });
  });

  it('상태는 로그아웃 · 로그인:<역할> — 옛 「로그인」 · 앞뒤 공백 · 40자 넘는 역할은 틀린다 (PRD-F9-30)', () => {
    expect(화면검사(화면('로그인:관리자', '/cart'))).toMatchObject({ 화면: { state: '로그인:관리자' } });
    for (const state of ['로그인', '로그인:', '로그인: 관리자', '로그인:관리자 ', `로그인:${'가'.repeat(41)}`]) {
      expect(화면검사(화면(state, '/cart'))).toEqual({ error: 'BAD_SCREEN', detail: 'state' });
    }
    expect(다봄검사({ seen: [], complete: ['로그인'] })).toEqual({ error: 'BAD_SCREEN', detail: 'complete' });
    expect(다봄검사({ seen: [], complete: ['로그인:관리자', '로그아웃'] })).toEqual({ seen: [], complete: ['로그인:관리자', '로그아웃'] });
  });

  it('seen 의 이름은 없어도 빈 글자도 된다', () => {
    expect(다봄검사({ seen: [{ state: '로그인:일반 회원', url: '/a' }, { state: '로그인:일반 회원', url: '/b', name: '' }, { state: '로그아웃', url: '/c', name: '홈' }], complete: [] })).toEqual({
      seen: [
        { state: '로그인:일반 회원', url: '/a', name: '', viewport: null },
        { state: '로그인:일반 회원', url: '/b', name: '', viewport: null },
        { state: '로그아웃', url: '/c', name: '홈', viewport: null },
      ],
      complete: [],
    });
  });
});

describe.skipIf(연결 === undefined)('화면 기록 에이전트 통로', () => {
  let app: FastifyInstance;
  let 서비스 = 0;
  let 부르는이 = 에이전트;
  const 원래 = process.env.AUTHORING_AGENT_USER;

  const q = async <T extends object>(sql: string, 값: unknown[] = []) => {
    const { pool } = await import('../db/index.js');
    return pool.query<T & Record<string, unknown>>(sql, 값);
  };
  const 요청넣기 = async (status: string, env: string | null = 'qa') => {
    const r = await q<{ id: string }>(
      `INSERT INTO authoring_request (service_id, kind, params, requested_by, requested_by_name, status, claimed_by, compare, env)
       VALUES ($1, 'AUTHOR', '{}', 'xhg', '검사', $2, $3, $4::text IS NOT NULL, $4::text) RETURNING id`,
      [서비스, status, 에이전트, env],
    );
    return Number(r.rows[0]!.id);
  };
  const 치우기 = async () => {
    await q('DELETE FROM screen_found WHERE service_id = $1', [서비스]);
    await q('DELETE FROM screen_link WHERE service_id = $1', [서비스]);
    await q('DELETE FROM screen_record WHERE service_id = $1', [서비스]);
    await q('DELETE FROM authoring_request WHERE service_id = $1', [서비스]);
    await q('DELETE FROM service_env WHERE service_id = $1', [서비스]);
  };
  const 올리기 = (id: number, 몸: object) => app.inject({ method: 'PUT', url: `/api/authoring/requests/${id}/screens`, payload: 몸 });
  const 차례 = <T extends { state: string }>(xs: T[]) => [...xs].sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
  // 정렬 차례는 DB 의 글자 정렬을 따른다 — 비교할 때는 이쪽에서 다시 줄 세운다
  const 읽기 = async (id: number) => {
    const 몸 = (await app.inject({ method: 'GET', url: `/api/authoring/requests/${id}/screens` })).json() as { screens: { state: string }[]; links: { state: string }[] };
    return { screens: 차례(몸.screens), links: 차례(몸.links) };
  };

  beforeAll(async () => {
    const s = await q<{ id: string }>(
      `INSERT INTO service (prefix, name, color, tests_repo, tests_dir)
            VALUES ($1, $2, '#3A5FCD', '', 'xhg')
       ON CONFLICT (prefix) DO UPDATE SET is_active = true
         RETURNING id`,
      [접두사, `${접두사} 화면 기록 통로 검사용`],
    );
    서비스 = Number(s.rows[0]!.id);
    process.env.AUTHORING_AGENT_USER = 에이전트;
    app = Fastify();
    app.decorateRequest('user', null);
    app.addHook('preHandler', async (req) => {
      req.user = { username: 부르는이, displayName: '작성 에이전트', role: 'member' as const, dashboard: 'read' as const, mustChangePassword: false, services: [] };
    });
    await app.register(prdAgentRoutes, { prefix: '/api' });
    await app.ready();
  });

  beforeEach(async () => {
    부르는이 = 에이전트;
    await 치우기();
  });

  afterAll(async () => {
    await app.close();
    await 치우기();
    await q('DELETE FROM service WHERE id = $1', [서비스]);
    // undefined 를 넣으면 글자 "undefined" 가 된다 — 없던 값은 지운다
    if (원래 === undefined) delete process.env.AUTHORING_AGENT_USER;
    else process.env.AUTHORING_AGENT_USER = 원래;
  });

  it('맥 계정이 아니면 403, 끝난 요청이면 409', async () => {
    const id = await 요청넣기('RUNNING');
    부르는이 = 'xhg-person';
    expect((await app.inject({ method: 'GET', url: `/api/authoring/requests/${id}/screens` })).json()).toEqual({ error: 'NOT_AUTHORING_AGENT' });
    부르는이 = 에이전트;
    const 끝난것 = await 요청넣기('DONE');
    const r = await 올리기(끝난것, 화면('로그인:일반 회원', '/cart'));
    expect([r.statusCode, r.json()]).toEqual([409, { error: 'NOT_RUNNING', detail: 'DONE' }]);
  });

  it('같은 상태 + 틀은 바꾸고 그 화면에서 나간 연결은 보낸 것으로 갈아 끼운다', async () => {
    const id = await 요청넣기('RUNNING');
    expect(await 읽기(id)).toEqual({ screens: [], links: [] });
    expect((await 올리기(id, { ...화면('로그인:일반 회원', '/board/:n'), links: [{ toUrl: '/cart', via: '담기' }, { toUrl: '/', via: '홈' }] })).statusCode).toBe(204);
    expect((await 올리기(id, 화면('로그아웃', '/board/:n'))).statusCode).toBe(204);
    const 바꿈 = { ...화면('로그인:일반 회원', '/board/:n', '# https://x.test/board/7\n바뀐 것'), textFp: 'cccccccccccc' };
    expect((await 올리기(id, { ...바꿈, links: [{ toUrl: '/cart', via: '담기' }, { toUrl: '/cart', via: '담기' }] })).statusCode).toBe(204);
    expect(await 읽기(id)).toEqual({
      screens: 차례([화면('로그아웃', '/board/:n'), 바꿈]),
      links: [{ state: '로그인:일반 회원', fromUrl: '/board/:n', toUrl: '/cart', via: '담기' }],
    });
    const 틀림 = await 올리기(id, { ...화면('로그인:일반 회원', '/cart'), structFp: '' });
    expect([틀림.statusCode, 틀림.json()]).toEqual([400, { error: 'BAD_SCREEN', detail: 'structFp' }]);
  });

  it('다 본 상태에서 못 본 화면만 지운다 — 다 본 상태가 비면 안 지우고, 다른 상태 기록은 남는다', async () => {
    const id = await 요청넣기('RUNNING');
    for (const [s, u] of [['로그아웃', '/'], ['로그아웃', '/old'], ['로그인:일반 회원', '/'], ['로그인:일반 회원', '/mypage']] as const) {
      await 올리기(id, { ...화면(s, u), links: [{ toUrl: '/x', via: '이동' }] });
    }
    const 다봄 = (몸: object) => app.inject({ method: 'POST', url: `/api/authoring/requests/${id}/screens/done`, payload: 몸 });
    const 본것 = [{ state: '로그아웃', url: '/' }];
    expect((await 다봄({ seen: 본것, complete: [] })).json()).toEqual({ deleted: 0, viewport: null });
    expect((await 다봄({ seen: 본것, complete: ['로그아웃'] })).json()).toEqual({ deleted: 1, viewport: null });
    const 남은것 = await 읽기(id);
    const 키들 = (xs: object[]) => xs.map((x) => Object.values(x).slice(0, 2).join(' ')).sort();
    expect(키들(남은것.screens)).toEqual(['로그아웃 /', '로그인:일반 회원 /', '로그인:일반 회원 /mypage']);
    expect(키들(남은것.links)).toEqual(['로그아웃 /', '로그인:일반 회원 /', '로그인:일반 회원 /mypage']);
  });

  it('params.rescanScreens 요청은 저장본을 안 준다 — 크롤러가 전부 새 화면으로 다시 훑는다', async () => {
    const 보통 = await 요청넣기('RUNNING');
    await 올리기(보통, 화면('로그아웃', '/'));
    expect((await 읽기(보통)).screens).toHaveLength(1);
    await q(`UPDATE authoring_request SET params = '{"rescanScreens": true}' WHERE id = $1`, [보통]);
    expect(await 읽기(보통)).toEqual({ screens: [], links: [] });
  });

  it('done 은 본 화면을 찾은 화면으로 남기고, 같은 키는 이름만 바꾸고, 다 본 상태에서 못 본 줄만 지운다', async () => {
    const id = await 요청넣기('RUNNING');
    const 다봄 = (몸: object) => app.inject({ method: 'POST', url: `/api/authoring/requests/${id}/screens/done`, payload: 몸 });
    const 찾음 = async () =>
      (await q<{ state: string; url: string; name: string }>('SELECT state, url, name FROM screen_found WHERE service_id = $1 ORDER BY state COLLATE "C", url COLLATE "C"', [서비스])).rows;

    expect((await 다봄({ seen: [{ state: '로그아웃', url: '/', name: '홈' }, { state: '로그인:일반 회원', url: '/', name: '홈' }, { state: '로그인:일반 회원', url: '/old' }], complete: [] })).json()).toEqual({ deleted: 0, viewport: null });
    expect(await 찾음()).toEqual([
      { state: '로그아웃', url: '/', name: '홈' },
      { state: '로그인:일반 회원', url: '/', name: '홈' },
      { state: '로그인:일반 회원', url: '/old', name: '' },
    ]);

    await 다봄({ seen: [{ state: '로그인:일반 회원', url: '/', name: '메인' }], complete: [] });
    expect((await 찾음()).map((x) => x.name)).toEqual(['홈', '메인', '']);

    await 올리기(id, 화면('로그인:일반 회원', '/old'));
    expect((await 다봄({ seen: [{ state: '로그아웃', url: '/', name: '홈' }, { state: '로그인:일반 회원', url: '/', name: '메인' }], complete: ['로그인:일반 회원'] })).json()).toEqual({ deleted: 1, viewport: null });
    expect(await 찾음()).toEqual([
      { state: '로그아웃', url: '/', name: '홈' },
      { state: '로그인:일반 회원', url: '/', name: '메인' },
    ]);

    expect((await 다봄({ seen: [], complete: [] })).json()).toEqual({ deleted: 0, viewport: null });
    expect(await 찾음()).toHaveLength(2);
    expect((await 다봄({ seen: [], complete: ['로그아웃', '로그인:일반 회원'] })).json()).toEqual({ deleted: 0, viewport: null });
    expect(await 찾음()).toEqual([]);
  });

  it('대상 서버마다 따로 둔다 — 다른 서버 요청은 읽지도 지우지도 않는다 · 대상 서버 없는 요청은 못 올린다 (PRD-F9-29)', async () => {
    const qa = await 요청넣기('RUNNING', 'qa');
    const 운영 = await 요청넣기('RUNNING', 'prod');
    await 올리기(qa, { ...화면('로그인:일반 회원', '/cart'), links: [{ toUrl: '/', via: '홈' }] });
    await 올리기(운영, { ...화면('로그인:일반 회원', '/cart'), textFp: 'dddddddddddd' });
    expect((await 읽기(qa)).screens).toEqual([화면('로그인:일반 회원', '/cart')]);
    expect(await 읽기(운영)).toEqual({ screens: [{ ...화면('로그인:일반 회원', '/cart'), textFp: 'dddddddddddd' }], links: [] });

    const 다봄 = (id: number, 몸: object) => app.inject({ method: 'POST', url: `/api/authoring/requests/${id}/screens/done`, payload: 몸 });
    await 다봄(qa, { seen: [{ state: '로그인:일반 회원', url: '/cart', name: '장바구니' }], complete: [] });
    expect((await 다봄(운영, { seen: [], complete: ['로그인:일반 회원'] })).json()).toEqual({ deleted: 1, viewport: null });
    expect(await 읽기(qa)).toEqual({ screens: [화면('로그인:일반 회원', '/cart')], links: [{ state: '로그인:일반 회원', fromUrl: '/cart', toUrl: '/', via: '홈' }] });
    expect((await q('SELECT env FROM screen_found WHERE service_id = $1', [서비스])).rows).toEqual([{ env: 'qa' }]);

    const 서버없음 = await 요청넣기('RUNNING', null);
    expect(await 읽기(서버없음)).toEqual({ screens: [], links: [] });
    const r = await 올리기(서버없음, 화면('로그인:일반 회원', '/cart'));
    expect([r.statusCode, r.json()]).toEqual([400, { error: 'BAD_SCREEN', detail: 'env' }]);
    const d = await 다봄(서버없음, { seen: [], complete: [] });
    expect([d.statusCode, d.json()]).toEqual([400, { error: 'BAD_SCREEN', detail: 'env' }]);
  });

  it('done 의 화면 크기 차이를 찾은 화면에 남기고 서버가 서비스 판정을 다시 가른다 — 차이 없이 오면 옛 값 그대로 · 틀린 차이는 400 (PRD-F10-07)', async () => {
    await q("INSERT INTO service_env (service_id, env, base_url) VALUES ($1, 'qa', 'https://x.test')", [서비스]);
    const id = await 요청넣기('RUNNING');
    const 다봄 = (몸: object) => app.inject({ method: 'POST', url: `/api/authoring/requests/${id}/screens/done`, payload: 몸 });
    const 판정 = async () => (await q<{ viewport_kind: string | null; 시각: boolean }>('SELECT viewport_kind, viewport_judged_at IS NOT NULL AS 시각 FROM service_env WHERE service_id = $1', [서비스])).rows;
    const 차이 = async () => (await q<{ url: string; viewport: unknown }>('SELECT url, viewport FROM screen_found WHERE service_id = $1 ORDER BY url COLLATE "C"', [서비스])).rows;
    const 같음 = { 넘침: false, 선언: true, 구조같음: true, PC만: [], 모바일만: [] };
    const 메뉴 = { ...같음, 구조같음: false, PC만: ['고객센터'], 모바일만: ['메뉴 열기'] };

    expect((await 다봄({ seen: [{ state: '로그아웃', url: '/', name: '홈', viewport: { ...같음, 선언: false } }], complete: [] })).json()).toEqual({ deleted: 0, viewport: null });
    expect(await 판정()).toEqual([{ viewport_kind: null, 시각: false }]);
    expect((await 다봄({ seen: [{ state: '로그아웃', url: '/', name: '홈', viewport: 같음 }, { state: '로그아웃', url: '/cart', name: '장바구니', viewport: 메뉴 }], complete: ['로그아웃'] })).json()).toEqual({ deleted: 0, viewport: 'responsive' });
    expect(await 판정()).toEqual([{ viewport_kind: 'responsive', 시각: true }]);
    expect(await 차이()).toEqual([{ url: '/', viewport: 같음 }, { url: '/cart', viewport: 메뉴 }]);

    expect((await 다봄({ seen: [{ state: '로그아웃', url: '/cart', name: '장바구니' }], complete: [] })).json()).toEqual({ deleted: 0, viewport: null });
    expect(await 판정()).toEqual([{ viewport_kind: 'responsive', 시각: true }]);
    expect((await 차이())[1]).toEqual({ url: '/cart', viewport: 메뉴 });

    const 적응 = { ...같음, 모바일주소: 'https://m.x.test/' };
    expect((await 다봄({ seen: [{ state: '로그아웃', url: '/', name: '홈' }, { state: '로그아웃', url: '/', name: '', viewport: 적응 }], complete: ['로그아웃'] })).json()).toEqual({ deleted: 0, viewport: 'adaptive' });
    expect(await 판정()).toEqual([{ viewport_kind: 'adaptive', 시각: true }]);
    expect(await 차이()).toEqual([{ url: '/', viewport: 적응 }]);

    const 틀림 = await 다봄({ seen: [{ state: '로그아웃', url: '/', viewport: { ...같음, 넘침: 'yes' } }], complete: [] });
    expect([틀림.statusCode, 틀림.json()]).toEqual([400, { error: 'BAD_SCREEN', detail: 'seen.0.viewport' }]);
  });

  it('done 에 같은 화면이 두 번 와도 받고, 빈 이름은 옛 이름을 지우지 않는다', async () => {
    const id = await 요청넣기('RUNNING');
    const 다봄 = (몸: object) => app.inject({ method: 'POST', url: `/api/authoring/requests/${id}/screens/done`, payload: 몸 });
    const 찾음 = async () => (await q<{ name: string }>('SELECT name FROM screen_found WHERE service_id = $1', [서비스])).rows;

    const 겹침 = await 다봄({ seen: [{ state: '로그인:일반 회원', url: '/cart', name: '장바구니' }, { state: '로그인:일반 회원', url: '/cart' }], complete: [] });
    expect(겹침.statusCode).toBe(200);
    expect(await 찾음()).toEqual([{ name: '장바구니' }]);

    await 다봄({ seen: [{ state: '로그인:일반 회원', url: '/cart' }], complete: [] });
    expect(await 찾음()).toEqual([{ name: '장바구니' }]);
  });
});
