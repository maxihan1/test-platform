import Fastify, { type FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import authoringAgentRoutes from './agentRoutes.js';
import authoringAssetRoutes from './assets.js';
import { 로그검사 } from './log.js';
import authoringRoutes from './routes.js';

const 연결 = process.env.DATABASE_URL;
const 접두사 = 'XWLG';
const 맥 = 'xwlg-맥';
const 사람 = 'xwlg1';
const 때 = '2026-12-01T01:00:00.000Z';

describe('로그 모양', () => {
  it('정해진 줄만 받고 시각은 ISO 로 다시 적는다', () => {
    const 줄 = [
      { at: '2026-12-01T10:00:00+09:00', kind: 'SAID', text: '말' },
      { at: 때, kind: 'SILENT', text: '24분간 AI 출력 없음', until: 때 },
    ];
    expect(로그검사(줄)).toEqual([
      { at: '2026-12-01T01:00:00.000Z', kind: 'SAID', text: '말' },
      { at: 때, kind: 'SILENT', text: '24분간 AI 출력 없음', until: 때 },
    ]);
    expect(로그검사([])).toEqual([]);
    expect(로그검사(Array.from({ length: 50 }, () => ({ at: 때, kind: 'WAIT', text: 'a' })))).toHaveLength(50);
  });

  it.each([
    ['배열 아님', { at: 때 }],
    ['51줄', Array.from({ length: 51 }, () => ({ at: 때, kind: 'WAIT', text: 'a' }))],
    ['모르는 키', [{ at: 때, kind: 'WAIT', text: 'a', extra: 1 }]],
    ['모르는 종류', [{ at: 때, kind: 'NOPE', text: 'a' }]],
    ['빈 글', [{ at: 때, kind: 'WAIT', text: '' }]],
    ['301자', [{ at: 때, kind: 'WAIT', text: 'a'.repeat(301) }]],
    ['NUL 이 든 글', [{ at: 때, kind: 'SAID', text: 'a\u0000b' }]],
    ['반쪽 이모지', [{ at: 때, kind: 'SAID', text: `a${'🔍'.slice(0, 1)}` }]],
    ['시각 아님', [{ at: '어제', kind: 'WAIT', text: 'a' }]],
    ['SILENT 아닌데 until', [{ at: 때, kind: 'WAIT', text: 'a', until: 때 }]],
    ['until 시각 아님', [{ at: 때, kind: 'SILENT', text: 'a', until: '곧' }]],
    ['줄이 객체 아님', ['글']],
  ])('%s 는 거절한다', (_이름, 값) => {
    expect(로그검사(값)).toBeNull();
  });
});

describe.skipIf(연결 === undefined)('작성 기록 통로', () => {
  let app: FastifyInstance;
  let 서비스 = 0;
  let 부르는이 = 맥;

  const 질의 = async (sql: string, 값: unknown[] = []) => {
    const { pool } = await import('../db/index.js');
    return (await pool.query(sql, 값)).rows;
  };
  const 넣기 = async (칸: { status: string; source?: number; kind?: string }): Promise<number> => {
    const 행 = await 질의(
      `INSERT INTO authoring_request (service_id, kind, source_id, requested_by, requested_by_name, status, claimed_by, started_at, progress, stage_at)
       VALUES ($1, $2, $3, $4, '요청자', $5, $6, now(), '{"childRunning": true}', now()) RETURNING id`,
      [서비스, 칸.kind ?? 'AUTHOR', 칸.source ?? null, 사람, 칸.status, 맥],
    );
    return Number(행[0].id);
  };
  const 기록 = async (id: number) =>
    질의('SELECT kind, text, until_at FROM authoring_log WHERE request_id = $1 ORDER BY id', [id]);
  const 신호 = (id: number, payload: object) =>
    app.inject({ method: 'PATCH', url: `/api/authoring/requests/${id}/stage`, payload });
  const 상세 = async (id: number) => {
    부르는이 = 사람;
    const 응답 = await app.inject({ method: 'GET', url: `/api/authoring/requests/${id}` });
    부르는이 = 맥;
    return 응답.json();
  };

  beforeAll(async () => {
    const r = await 질의(
      `INSERT INTO service (prefix, name, color, tests_repo, tests_dir)
            VALUES ($1, 'XWLG 기록 검사용', '#3A5FCD', 'https://github.com/acme/xwlg', 'xwlg')
       ON CONFLICT (prefix) DO UPDATE SET is_active = true RETURNING id`,
      [접두사],
    );
    서비스 = Number(r[0].id);
    await 질의('DELETE FROM authoring_request WHERE service_id = $1', [서비스]);
    await 질의(
      `INSERT INTO app_user (username, display_name, password_hash, is_approved, must_change_password) VALUES ($1, '기록 사람', 'x', true, false) ON CONFLICT DO NOTHING`,
      [사람],
    );
    process.env.AUTHORING_AGENT_USER = 맥;
    app = Fastify();
    app.decorateRequest('user', null);
    app.addHook('preHandler', async (req) => {
      req.user = { username: 부르는이, displayName: 부르는이, role: 'member', dashboard: 'read', mustChangePassword: false, services: [] };
    });
    await app.register(authoringRoutes, { prefix: '/api' });
    await app.register(authoringAssetRoutes, { prefix: '/api' });
    await app.register(authoringAgentRoutes, { prefix: '/api' });
    await app.ready();
  });

  afterAll(async () => {
    await 질의('DELETE FROM authoring_request WHERE service_id = $1', [서비스]);
    await 질의('DELETE FROM service WHERE id = $1', [서비스]);
    await 질의('DELETE FROM app_user WHERE username = $1', [사람]);
    await app.close();
  });

  it('stage 가 진척과 같이 log 를 쌓는다 · 보낸 차례대로', async () => {
    const id = await 넣기({ status: 'RUNNING' });
    const 진척 = { childRunning: true, elapsedSec: 5, limitSec: 3600, caseFiles: 0, tokens: 1, contextPct: 12 };
    const res = await 신호(id, {
      stage: '준비',
      progress: 진척,
      log: [
        { at: '2026-12-01T01:00:00.000Z', kind: 'SESSION', text: '세션 1 시작' },
        { at: '2026-12-01T01:00:05.000Z', kind: 'SILENT', text: '24분간 AI 출력 없음', until: '2026-12-01T01:24:05.000Z' },
      ],
    });
    expect(res.json()).toEqual({ ok: true, stop: false });
    const 줄 = await 기록(id);
    expect(줄.map((x) => [x.kind, x.text])).toEqual([
      ['SESSION', '세션 1 시작'],
      ['SILENT', '24분간 AI 출력 없음'],
    ]);
    expect(줄[0].until_at).toBeNull();
    expect(줄[1].until_at.toISOString()).toBe('2026-12-01T01:24:05.000Z');
    expect((await 질의('SELECT progress FROM authoring_request WHERE id = $1', [id]))[0].progress.contextPct).toBe(12);
  });

  it('log 가 없는 옛 신호도 받는다', async () => {
    const id = await 넣기({ status: 'RUNNING' });
    expect((await 신호(id, { stage: '준비' })).json()).toEqual({ ok: true, stop: false });
    expect(await 기록(id)).toEqual([]);
  });

  it('RUNNING 이 아니면 409 이고 줄도 안 들어간다', async () => {
    const id = await 넣기({ status: 'DONE' });
    const res = await 신호(id, { stage: '준비', log: [{ at: 때, kind: 'WAIT', text: '기다림' }] });
    expect(res.statusCode).toBe(409);
    expect(await 기록(id)).toEqual([]);
  });

  it.each([
    ['배열 아님', { at: 때 }],
    ['모르는 종류', [{ at: 때, kind: 'NOPE', text: 'a' }]],
    ['모르는 키', [{ at: 때, kind: 'WAIT', text: 'a', extra: 1 }]],
    ['SILENT 아닌 until', [{ at: 때, kind: 'WAIT', text: 'a', until: 때 }]],
    ['301자', [{ at: 때, kind: 'WAIT', text: 'a'.repeat(301) }]],
    ['51줄', Array.from({ length: 51 }, () => ({ at: 때, kind: 'WAIT', text: 'a' }))],
  ])('틀린 log(%s)는 400 BAD_LOG 이고 단계도 안 올라간다', async (_이름, log) => {
    const id = await 넣기({ status: 'RUNNING' });
    const res = await 신호(id, { stage: '다음 단계', log });
    expect([res.statusCode, res.json()]).toEqual([400, { error: 'BAD_LOG' }]);
    expect(await 기록(id)).toEqual([]);
    expect((await 질의('SELECT stage FROM authoring_request WHERE id = $1', [id]))[0].stage).not.toBe('다음 단계');
  });

  it('틀린 진척은 log 가 맞아도 400 BAD_PROGRESS 이고 줄이 안 들어간다', async () => {
    const id = await 넣기({ status: 'RUNNING' });
    const res = await 신호(id, { stage: '준비', progress: { childRunning: true }, log: [{ at: 때, kind: 'WAIT', text: 'a' }] });
    expect(res.json()).toEqual({ error: 'BAD_PROGRESS' });
    expect(await 기록(id)).toEqual([]);
  });

  it('상세는 그 뿌리 실행 전부에서 최신 50줄을 최신 먼저 준다', async () => {
    const 뿌리 = await 넣기({ status: 'DONE' });
    const 다시 = await 넣기({ status: 'RUNNING', kind: 'RERUN', source: 뿌리 });
    const 남의 = await 넣기({ status: 'DONE' });
    await 질의(
      `INSERT INTO authoring_log (request_id, at, kind, text, until_at)
       SELECT CASE WHEN n <= 30 THEN $1::bigint ELSE $2::bigint END, '2026-12-01T00:00:00Z'::timestamptz + n * interval '1 minute',
              'SAID', '말 ' || n, CASE WHEN n = 60 THEN '2026-12-01T05:00:00Z'::timestamptz END
         FROM generate_series(1, 60) n`,
      [뿌리, 다시],
    );
    await 질의(`INSERT INTO authoring_log (request_id, at, kind, text) VALUES ($1, '2026-12-01T09:00:00Z', 'WAIT', '남의 줄')`, [남의]);

    for (const 번호 of [뿌리, 다시]) {
      const 줄 = (await 상세(번호)).log as { at: string; kind: string; text: string; until: string | null }[];
      expect(줄).toHaveLength(50);
      expect(줄[0]).toEqual({ at: '2026-12-01T01:00:00.000Z', kind: 'SAID', text: '말 60', until: '2026-12-01T05:00:00.000Z' });
      expect(줄[49]!.text).toBe('말 11');
      expect(줄[1]!.until).toBeNull();
      expect(줄.map((x) => x.text)).not.toContain('남의 줄');
    }
    expect((await 상세(남의)).log.map((x: { text: string }) => x.text)).toEqual(['남의 줄']);
  });

  it('줄이 없으면 빈 배열', async () => {
    expect((await 상세(await 넣기({ status: 'DONE' }))).log).toEqual([]);
  });
});
