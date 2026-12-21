// 결정 목록 상세에서 할 일에 중단 · 실패로 끝난 작성이 서는지 검사 (도메인/작성-통로-결정 FIX · 작성-결정 "상세에서 할 일" · AHI-F2-08)

import Fastify, { type FastifyInstance } from 'fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import decisionRoutes from './decisionRoutes.js';

const 연결 = process.env.DATABASE_URL;
const 접두사 = 'XWR';

type 항목 = { key: string; kind: string; picks: string[]; rootId?: number; why?: string; stopReason?: string | null; count?: number; summary?: { result: { stoppedAt: string | null } | null } };

describe.skipIf(연결 === undefined)('결정 목록 중단 · 실패한 작성', () => {
  let app: FastifyInstance;
  let 서비스 = 0;
  let 사람: { role: 'admin' | 'member'; authoring: 'read' | 'write' } = { role: 'admin', authoring: 'write' };

  const q = async <T extends object>(sql: string, 값: unknown[] = []) => {
    const { pool } = await import('../db/index.js');
    return pool.query<T & Record<string, unknown>>(sql, 값);
  };
  const 넣기 = async (칸: { kind?: string; source?: number; status: string; stopReason?: string; params?: object; discarded?: boolean }): Promise<number> => {
    const r = await q<{ id: string }>(
      `INSERT INTO authoring_request (service_id, kind, source_id, params, requested_by, requested_by_name, status, claimed_by, stop_reason, stopped_by,
                                      error, started_at, finished_at, discarded_at)
       VALUES ($1, $2, $3, $4, 'xwr', '검사', $5, 'xwr', $6, CASE WHEN $6::text IS NULL THEN NULL ELSE 'xwr' END,
               CASE WHEN $5 = 'FAILED' THEN '작성 폴더를 만들지 못했다' END, now() - interval '1 hour', now(), CASE WHEN $7 THEN now() END)
       RETURNING id`,
      [서비스, 칸.kind ?? 'AUTHOR', 칸.source ?? null, JSON.stringify(칸.params ?? {}), 칸.status, 칸.stopReason ?? null, 칸.discarded ?? false],
    );
    return Number(r.rows[0]!.id);
  };
  const 목록 = async () =>
    (await app.inject({ method: 'GET', url: `/api/authoring/decisions?service=${접두사}` })).json() as { count: number; items: 항목[] };

  beforeAll(async () => {
    const s = await q<{ id: string }>(
      `INSERT INTO service (prefix, name, color, tests_repo, tests_dir) VALUES ($1, $2, '#3A5FCD', '', 'xwr')
       ON CONFLICT (prefix) DO UPDATE SET is_active = true RETURNING id`,
      [접두사, `${접두사} 결정 목록 중단 검사용`],
    );
    서비스 = Number(s.rows[0]!.id);
    app = Fastify();
    app.decorateRequest('user', null);
    app.addHook('preHandler', async (req) => {
      req.user = {
        username: 'xwr', displayName: '검사', role: 사람.role, dashboard: 'read', mustChangePassword: false,
        services: [{ id: 서비스, prefix: 접두사, permissions: { cases: 'write', runs: 'write', authoring: 사람.authoring } }],
      } as unknown as NonNullable<typeof req.user>;
    });
    await app.register(decisionRoutes, { prefix: '/api' });
    await app.ready();
  });

  beforeEach(async () => {
    사람 = { role: 'admin', authoring: 'write' };
    await q('DELETE FROM authoring_request WHERE service_id = $1', [서비스]);
  });

  afterAll(async () => {
    await app.close();
    await q('DELETE FROM authoring_request WHERE service_id = $1', [서비스]);
    await q('DELETE FROM service WHERE id = $1', [서비스]);
  });

  it('업로드 거절 · 이어하기 뒤 작성 실패는 이유와 함께 할 일에 서고, 작성 write 인 사람에게만 결정 수에 한 건씩 든다', async () => {
    const 거절 = await 넣기({ status: 'STOPPED', stopReason: 'REJECTED' });
    const 이어함 = await 넣기({ status: 'STOPPED', stopReason: 'USER' });
    await 넣기({ kind: 'RERUN', source: 이어함, status: 'FAILED' });

    const 받음 = await 목록();
    expect(받음.count).toBe(2);
    const 할일 = 받음.items.filter((x) => x.kind === 'FIX');
    expect(할일.map((x) => [x.rootId, x.why, x.stopReason, x.count, x.picks])).toEqual([
      [거절, 'STOPPED', 'REJECTED', 0, []],
      [이어함, 'FAILED', null, 0, []],
    ]);
    expect(할일[0]!.summary?.result?.stoppedAt).toBe('준비');

    사람 = { role: 'member', authoring: 'read' };
    const 읽기만 = await 목록();
    expect(읽기만.count).toBe(0);
    expect(읽기만.items.filter((x) => x.kind === 'FIX')).toHaveLength(2);
  });

  it('fun QA · 테스트 수정 · 삭제한 작성은 할 일에 서지 않는다', async () => {
    await 넣기({ status: 'FAILED', params: { funQa: true } });
    await 넣기({ status: 'STOPPED', stopReason: 'REJECTED', params: { testFix: { cases: [{ tcId: 'XWR-FN-001' }] } } });
    await 넣기({ status: 'STOPPED', stopReason: 'REJECTED', params: { testFix: { auto: true, cases: [{ tcId: 'XWR-FN-002' }] } } });
    await 넣기({ status: 'STOPPED', stopReason: 'USER', discarded: true });

    expect((await 목록()).items.filter((x) => x.kind === 'FIX')).toEqual([]);
  });

  it('사람이 시작한 남은 Fail 수정은 테스트 수정이어도 할 일에 선다', async () => {
    const 남은Fail = await 넣기({
      status: 'STOPPED', stopReason: 'REJECTED',
      params: { prdApply: true, testFix: { held: true, cases: [{ tcId: 'XWR-FN-003', env: 'qa', reason: '보류 — 남은 Fail(안내 문구가 다르다)' }], note: '' }, decision: { after: [], count: 1 } },
    });

    expect((await 목록()).items.filter((x) => x.kind === 'FIX').map((x) => [x.rootId, x.why, x.stopReason])).toEqual([[남은Fail, 'STOPPED', 'REJECTED']]);
  });

  it('뒤 요청이 기다린다는 글은 아직 열린 작성에만 붙는다 — 첫 작성 중단은 닫혔고 끝난 실행 뒤 다시 작성 중단은 열려 있다', async () => {
    const 닫힘 = await 넣기({ status: 'STOPPED', stopReason: 'USER' });
    const 열림 = await 넣기({ status: 'DONE' });
    await 넣기({ kind: 'RERUN', source: 열림, status: 'STOPPED', stopReason: 'USER' });
    const 뒤 = await 넣기({ status: 'PENDING', params: { prdApply: true, decision: { after: [닫힘, 열림], count: 1 } } });

    const 할일 = (await 목록()).items.filter((x) => x.kind === 'FIX') as (항목 & { waiting: number[] })[];
    expect(할일.map((x) => [x.rootId, x.why, x.waiting])).toEqual([
      [닫힘, 'STOPPED', []],
      [열림, 'STOPPED', [뒤]],
    ]);
  });
});
