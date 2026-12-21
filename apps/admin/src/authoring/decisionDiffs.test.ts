// 결정 목록 "작성 결과의 기획서와 다름" — 작성 완료 보고 · 진행 신호의 specDiffers 를 항목으로 세우고 이슈 등록 · PRD 수정 · 테스트 수정으로 판정한다. 사진 경로도 본다 (도메인/작성-결정 "작성 결과의 기획서와 다름 판정")

import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import Fastify, { type FastifyInstance } from 'fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import type { 서비스권한 } from '../auth/permissions.js';
import { 보낼줄넣기, 보낼줄점검 } from '../bts/outbox.js';
import prdRoutes from '../prd/routes.js';
import authoringAgentRoutes from './agentRoutes.js';
import decisionRoutes from './decisionRoutes.js';

const 연결 = process.env.DATABASE_URL;
const 접두사 = 'XND';
const 케이스 = 'XND-FN-001';
const 쓰기: 서비스권한 = { cases: 'write', runs: 'write', authoring: 'write' };
const 비밀번호 = 'xnd-pw-7788';
const 문장 = `검증 실패: 닉네임은 20자까지 입력된다 (기대 20 · 화면 21) 비밀번호 ${비밀번호}`;

type 항목 = { key: string; kind: string; picks: string[]; blockedBy: string | null } & Record<string, unknown>;

describe.skipIf(연결 === undefined)('결정 목록 · 작성 결과의 기획서와 다름', () => {
  let app: FastifyInstance;
  let 서비스 = 0;
  let 프로젝트 = 0;
  let 사람: { role: 'admin' | 'member'; 권한: 서비스권한 } = { role: 'admin', 권한: 쓰기 };

  const q = async <T extends object>(sql: string, 값: unknown[] = []) => {
    const { pool } = await import('../db/index.js');
    return pool.query<T & Record<string, unknown>>(sql, 값);
  };
  const 목록 = async () =>
    (await app.inject({ method: 'GET', url: `/api/authoring/decisions?service=${접두사}` })).json() as { prdVersion: number; count: number; items: 항목[] };
  const 진행 = (payload: object) => app.inject({ method: 'POST', url: `/api/authoring/decisions/run?service=${접두사}`, payload });
  const 다름들 = async () => (await 목록()).items.filter((x) => x.kind === 'DIFF');

  /** 끝난 작성 실행 — 뿌리면 source 없이, 이어서 작성이면 그 뿌리를 source 로 */
  const 작성넣기 = async (칸: { result: object; status?: string; source?: number; kind?: string }): Promise<number> => {
    const r = await q<{ id: string }>(
      `INSERT INTO authoring_request (service_id, kind, source_id, params, requested_by, requested_by_name, status, pr_url, env, result, finished_at)
       VALUES ($1, $2, $3, '{}', 'xnd', '검사', $4, 'https://github.com/x/y/pull/9', 'qa', $5, now()) RETURNING id`,
      [서비스, 칸.kind ?? (칸.source === undefined ? 'AUTHOR' : 'RERUN'), 칸.source ?? null, 칸.status ?? 'DONE', JSON.stringify(칸.result)],
    );
    return Number(r.rows[0]!.id);
  };
  const 만든 = { tcId: 케이스, name: '닉네임 길이 제한', file: 'tests/xnd/a.spec.ts', change: 'NEW', verifies: [], reqs: ['XND-REQ-001'] };
  const 결과 = { cases: [만든], specDiffers: [{ tcId: 케이스, statement: 문장 }] };

  const 치우기 = async () => {
    await q('DELETE FROM bts_outbox WHERE service_id = $1', [서비스]);
    await q('DELETE FROM bts_issue_case WHERE service_id = $1', [서비스]);
    await q('DELETE FROM bts_link WHERE project_id = $1', [프로젝트]);
    await q('DELETE FROM test_run WHERE service_id = $1', [서비스]);
    await q('DELETE FROM authoring_case_diff WHERE request_id IN (SELECT id FROM authoring_request WHERE service_id = $1)', [서비스]);
    await q('UPDATE authoring_request SET prd_version = NULL WHERE service_id = $1', [서비스]);
    await q('DELETE FROM prd_version WHERE service_id = $1', [서비스]);
    await q('DELETE FROM authoring_request WHERE service_id = $1 AND source_id IS NOT NULL', [서비스]);
    await q('DELETE FROM authoring_request WHERE service_id = $1', [서비스]);
    await q('DELETE FROM req_case WHERE service_id = $1', [서비스]);
    await q('DELETE FROM test_case WHERE tc_id = $1', [케이스]);
  };

  beforeAll(async () => {
    프로젝트 = Number((await q<{ id: string }>(`INSERT INTO project (name) VALUES ('XND 프로젝트') RETURNING id`)).rows[0]!.id);
    const s = await q<{ id: string }>(
      `INSERT INTO service (prefix, name, color, tests_repo, tests_dir, project_id) VALUES ($1, $2, '#3A5FCD', '', 'xnd', $3)
       ON CONFLICT (prefix) DO UPDATE SET is_active = true, project_id = $3 RETURNING id`,
      [접두사, `${접두사} 기획서와 다름 검사용`, 프로젝트],
    );
    서비스 = Number(s.rows[0]!.id);
    await q(`INSERT INTO service_env (service_id, env, base_url, login_password) VALUES ($1, 'qa', 'https://qa.xnd.test', $2) ON CONFLICT DO NOTHING`, [서비스, 비밀번호]);
    app = Fastify();
    app.decorateRequest('user', null);
    app.addHook('preHandler', async (req) => {
      req.user = {
        username: 'xnd', displayName: '검사', role: 사람.role, dashboard: 'read', mustChangePassword: false,
        services: [{ id: 서비스, prefix: 접두사, permissions: 사람.권한 }],
      } as unknown as NonNullable<typeof req.user>;
    });
    await app.register(decisionRoutes, { prefix: '/api' });
    await app.register(prdRoutes, { prefix: '/api' });
    await app.ready();
  });

  beforeEach(async () => {
    사람 = { role: 'admin', 권한: 쓰기 };
    await 치우기();
    const 판 = await app.inject({
      method: 'PUT',
      url: `/api/prd?service=${접두사}`,
      payload: { baseVersion: 0, items: [{ feature: '회원', text: '닉네임은 20자까지 입력된다', basis: [{ from: '기획서.docx', quote: '20자' }], status: 'CONFIRMED' }] },
    });
    expect(판.statusCode).toBe(200);
  });

  afterAll(async () => {
    await app.close();
    await 치우기();
    await q('DELETE FROM service_env WHERE service_id = $1', [서비스]);
    await q('DELETE FROM service WHERE id = $1', [서비스]);
    await q('DELETE FROM project WHERE id = $1', [프로젝트]);
  });

  it('끝난 작성이 실은 기획서와 다름이 결함 판정 항목으로 선다 — 커버 요구사항은 같은 실행의 cases 에서, 실패 문장의 비밀번호는 가린다', async () => {
    const id = await 작성넣기({ result: 결과 });
    const 앞 = await 목록();
    expect(앞.items.filter((x) => x.kind === 'DIFF')).toEqual([
      {
        key: `diff:${String(id)}:${케이스}`, group: 2, kind: 'DIFF', picks: ['BUG', 'EDIT', 'TEST'], blockedBy: null,
        requestId: id, rootId: id, tcId: 케이스, name: '닉네임 길이 제한',
        reqs: [{ reqId: 'XND-REQ-001', text: '닉네임은 20자까지 입력된다', feature: '회원' }],
        statement: 문장.replace(비밀번호, '********'), screen: null, shot: null, running: false,
        env: 'qa', prUrl: 'https://github.com/x/y/pull/9', finishedAt: expect.any(String),
      },
    ]);

    사람 = { role: 'member', 권한: { cases: 'write', runs: 'read', authoring: 'write' } };
    expect((await 다름들()).map((x) => [x.picks, x.blockedBy])).toEqual([[['EDIT', 'TEST'], 'NO_RUN_WRITE']]);
  });

  it('cases 에 없는 케이스는 반영된 지도로 커버 요구사항을 읽고, 지금 버전 요구사항을 커버하지 않으면 안 선다', async () => {
    await q(`INSERT INTO test_case (tc_id, name, file_path, param_schema, expected_schema, is_active) VALUES ($1, '닉네임', 'tests/xnd/a.spec.ts', '{}', '{}', true)`, [케이스]);
    await q(`INSERT INTO req_case (service_id, req_id, tc_id, axis) VALUES ($1, 'XND-REQ-001', $2, '정상')`, [서비스, 케이스]);
    const id = await 작성넣기({ result: { specDiffers: 결과.specDiffers } });
    expect((await 다름들()).map((x) => [x.key, x.reqs])).toEqual([[`diff:${String(id)}:${케이스}`, [{ reqId: 'XND-REQ-001', text: '닉네임은 20자까지 입력된다', feature: '회원' }]]]);

    await q('DELETE FROM req_case WHERE service_id = $1', [서비스]);
    expect(await 다름들()).toEqual([]);
  });

  it('이어서 작성하면 가장 늦은 실행 것만 본다. 도는 중 · 폐기한 뿌리는 안 선다', async () => {
    const 뿌리 = await 작성넣기({ result: 결과 });
    const 다음 = await 작성넣기({ result: { cases: [만든] }, source: 뿌리, status: 'RUNNING' });
    expect(await 다름들()).toEqual([]);
    await q(`UPDATE authoring_request SET status = 'DONE', result = $2 WHERE id = $1`, [다음, JSON.stringify(결과)]);
    expect((await 다름들()).map((x) => x.key)).toEqual([`diff:${String(다음)}:${케이스}`]);
    // 반영(MERGE)이 끝나도 판정할 때까지 남는다
    await 작성넣기({ result: {}, source: 다음, kind: 'MERGE' });
    expect((await 다름들()).map((x) => x.key)).toEqual([`diff:${String(다음)}:${케이스}`]);
    await q('UPDATE authoring_request SET discarded_at = now() WHERE id = $1', [뿌리]);
    expect(await 다름들()).toEqual([]);
  });

  it('실패한 재작성은 앞 실행의 항목을 그대로 두고, 뿌리 안 앞 실행에서 판정한 케이스는 다음 실행이 또 보고해도 안 선다', async () => {
    const 뿌리 = await 작성넣기({ result: 결과 });
    await 작성넣기({ result: {}, source: 뿌리, status: 'FAILED' });
    expect((await 다름들()).map((x) => x.key)).toEqual([`diff:${String(뿌리)}:${케이스}`]);

    expect((await 진행({ prdVersion: 1, picks: [{ key: `diff:${String(뿌리)}:${케이스}`, pick: 'BUG' }] })).statusCode).toBe(201);
    await 작성넣기({ result: 결과, source: 뿌리 });
    expect(await 다름들()).toEqual([]);
  });

  it('이슈 등록은 판정 기록을 남기고, Issue Bunker 를 잇지 않았으면 보낼 줄이 없다. 같은 것을 또 고르면 낡음이다', async () => {
    const id = await 작성넣기({ result: 결과 });
    const key = `diff:${String(id)}:${케이스}`;
    const r = await 진행({ prdVersion: 1, picks: [{ key, pick: 'BUG' }] });
    expect(r.statusCode).toBe(201);
    expect(r.json()).toEqual({ steps: [{ step: 1, key, requestId: null, version: null }] });
    expect((await q('SELECT verdict, marked_by FROM authoring_case_diff WHERE request_id = $1', [id])).rows).toEqual([{ verdict: 'BUG', marked_by: 'xnd' }]);
    expect((await q('SELECT 1 FROM bts_outbox WHERE service_id = $1', [서비스])).rowCount).toBe(0);
    expect(await 다름들()).toEqual([]);
    expect((await 진행({ prdVersion: 1, picks: [{ key, pick: 'BUG' }] })).statusCode).toBe(409);
  });

  it('[테스트 수정]은 판정 기록만 남기고 이슈 · 기획서는 그대로다. 실행 쓰기 권한이 없어도 선택할 수 있다', async () => {
    const id = await 작성넣기({ result: 결과 });
    const key = `diff:${String(id)}:${케이스}`;
    사람 = { role: 'member', 권한: { cases: 'write', runs: 'read', authoring: 'write' } };
    const r = await 진행({ prdVersion: 1, picks: [{ key, pick: 'TEST' }] });
    expect([r.statusCode, r.json()]).toEqual([201, { steps: [] }]);
    expect((await q('SELECT verdict, marked_by FROM authoring_case_diff WHERE request_id = $1', [id])).rows).toEqual([{ verdict: 'TEST', marked_by: 'xnd' }]);
    expect((await q('SELECT 1 FROM bts_outbox WHERE service_id = $1', [서비스])).rowCount).toBe(0);
    expect((await q('SELECT 1 FROM prd_version WHERE service_id = $1 AND version = 2', [서비스])).rowCount).toBe(0);
    expect(await 다름들()).toEqual([]);
  });

  it('작성 중이면 진행 신호의 목록으로 카드가 서고, 거기서 판정한 케이스는 완료 보고에 다시 실려도 안 선다', async () => {
    const id = await 작성넣기({ result: {}, status: 'RUNNING' });
    await q('UPDATE authoring_request SET result = NULL, finished_at = NULL, progress = $2 WHERE id = $1', [
      id,
      JSON.stringify({ childRunning: true, specDiffers: [{ tcId: 케이스, statement: 문장, reqs: ['XND-REQ-001'] }] }),
    ]);
    const key = `diff:${String(id)}:${케이스}`;
    expect(await 다름들()).toEqual([
      expect.objectContaining({
        key, name: '', running: true, screen: null, shot: null, finishedAt: null, picks: ['BUG', 'EDIT', 'TEST'],
        statement: 문장.replace(비밀번호, '********'), reqs: [{ reqId: 'XND-REQ-001', text: '닉네임은 20자까지 입력된다', feature: '회원' }],
      }),
    ]);
    expect((await 진행({ prdVersion: 1, picks: [{ key, pick: 'TEST' }] })).statusCode).toBe(201);
    await q(`UPDATE authoring_request SET status = 'DONE', finished_at = now(), result = $2 WHERE id = $1`, [id, JSON.stringify(결과)]);
    expect(await 다름들()).toEqual([]);
  });

  it('완료 보고의 화면 글은 비밀번호를 가려 싣고, 사진은 그 작성 폴더에 없으면 같은 애플리케이션 앞 요청 폴더에서 찾는다', async () => {
    const 폴더 = mkdtempSync(join(tmpdir(), 'xnd-'));
    vi.stubEnv('PLATFORM_ARTIFACTS_DIR', 폴더);
    try {
      const 화면 = `닉네임 · 21자까지 입력할 수 있어요 · ${비밀번호}`;
      const 앞 = await 작성넣기({ result: 결과 });
      const 뒤 = await 작성넣기({ result: { cases: [만든], specDiffers: [{ tcId: 케이스, statement: 문장, screen: 화면 }] }, source: 앞 });
      const 나중 = await 작성넣기({ result: {} });
      await q(`UPDATE authoring_request SET screenshot_dir = 'authoring/' || id WHERE id = ANY($1::bigint[])`, [[앞, 뒤, 나중]]);
      const 사진두기 = (id: number) => {
        mkdirSync(join(폴더, 'authoring', String(id)), { recursive: true });
        writeFileSync(join(폴더, 'authoring', String(id), `diff-${케이스}.png`), Buffer.from([0x89, 0x50, 0x4e, 0x47]));
      };
      const 카드 = async () => (await 다름들()).map((x) => [x.key, x.screen, x.shot]);
      사진두기(나중);
      expect(await 카드()).toEqual([[`diff:${String(뒤)}:${케이스}`, 화면.replace(비밀번호, '********'), null]]);
      사진두기(앞);
      expect(await 카드()).toEqual([[`diff:${String(뒤)}:${케이스}`, 화면.replace(비밀번호, '********'), 앞]]);
      사진두기(뒤);
      expect(await 카드()).toEqual([[`diff:${String(뒤)}:${케이스}`, 화면.replace(비밀번호, '********'), 뒤]]);
    } finally {
      vi.unstubAllEnvs();
      rmSync(폴더, { recursive: true, force: true });
    }
  });

  it('읽지 못하는 사진 폴더는 그 폴더의 사진만 숨기고 결정 목록은 그대로 낸다', async () => {
    const 폴더 = mkdtempSync(join(tmpdir(), 'xnd-'));
    vi.stubEnv('PLATFORM_ARTIFACTS_DIR', 폴더);
    const 알림 = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      const 앞 = await 작성넣기({ result: 결과 });
      const 뒤 = await 작성넣기({ result: 결과, source: 앞 });
      await q(`UPDATE authoring_request SET screenshot_dir = 'authoring/' || id WHERE id = ANY($1::bigint[])`, [[앞, 뒤]]);
      mkdirSync(join(폴더, 'authoring', String(앞)), { recursive: true });
      writeFileSync(join(폴더, 'authoring', String(앞), `diff-${케이스}.png`), Buffer.from([0x89, 0x50, 0x4e, 0x47]));
      writeFileSync(join(폴더, 'authoring', String(뒤)), '');
      expect((await 다름들()).map((x) => [x.key, x.shot])).toEqual([[`diff:${String(뒤)}:${케이스}`, 앞]]);
      expect(알림.mock.calls.map((x) => String(x[0]))).toEqual([expect.stringContaining(`authoring/${String(뒤)}`)]);
    } finally {
      알림.mockRestore();
      vi.unstubAllEnvs();
      rmSync(폴더, { recursive: true, force: true });
    }
  });

  it('사진 경로는 그 작성 폴더의 diff-<tcId>.png 만 내주고, 없거나 바로가기면 404 다', async () => {
    const 폴더 = mkdtempSync(join(tmpdir(), 'xnd-'));
    vi.stubEnv('PLATFORM_ARTIFACTS_DIR', 폴더);
    const 사진앱 = Fastify();
    사진앱.decorateRequest('user', null);
    사진앱.addHook('preHandler', async (req) => {
      req.user = { username: 'xnd', displayName: '검사', role: 'member' as const, dashboard: 'read' as const, mustChangePassword: false, services: [] };
    });
    await 사진앱.register(authoringAgentRoutes, { prefix: '/api' });
    try {
      const id = await 작성넣기({ result: 결과 });
      const 폴더없음 = await 작성넣기({ result: 결과 });
      await q(`UPDATE authoring_request SET screenshot_dir = 'authoring/' || id WHERE id = $1`, [id]);
      const 자리 = join(폴더, 'authoring', String(id));
      mkdirSync(자리, { recursive: true });
      const 사진 = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]);
      writeFileSync(join(자리, `diff-${케이스}.png`), 사진);
      symlinkSync('/etc/hosts', join(자리, 'diff-XND-FN-002.png'));
      const 받기 = (번호: string, 이름: string) => 사진앱.inject({ method: 'GET', url: `/api/authoring/requests/${번호}/screenshots/${이름}` });
      const 됨 = await 받기(String(id), `diff-${케이스}.png`);
      expect([됨.statusCode, 됨.headers['content-type'], 됨.rawPayload.equals(사진)]).toEqual([200, 'image/png', true]);
      const 안됨: [string, string, number, string][] = [
        [String(id), 'diff-XND-FN-002.png', 404, 'NOT_FOUND'],
        [String(id), 'diff-XND-FN-003.png', 404, 'NOT_FOUND'],
        [String(폴더없음), `diff-${케이스}.png`, 404, 'NOT_FOUND'],
        ['999999999', `diff-${케이스}.png`, 404, 'NOT_FOUND'],
        [String(id), 'shot-1.png', 400, 'INVALID_REQUEST'],
        [String(id), 'diff-..%2F..%2Fx.png', 400, 'INVALID_REQUEST'],
        ['x', `diff-${케이스}.png`, 400, 'INVALID_REQUEST'],
      ];
      for (const [번호, 이름, 상태, 오류] of 안됨) {
        const r = await 받기(번호, 이름);
        expect([번호, 이름, r.statusCode, (r.json() as { error: string }).error]).toEqual([번호, 이름, 상태, 오류]);
      }
    } finally {
      await 사진앱.close();
      vi.unstubAllEnvs();
      rmSync(폴더, { recursive: true, force: true });
    }
  });

  it('Issue Bunker 를 이었으면 실행 번호 없이 이슈를 보낼 줄에 넣고, 같은 케이스에 열린 이슈가 있으면 댓글을 단다', async () => {
    await q(
      `INSERT INTO bts_link (project_id, base_url, bts_project, bot_username, webhook_secret, status_map, resolution_map, updated_by)
       VALUES ($1, 'https://bts.xnd.test', 'XNDB', 'qahub-xnd', 's', '{}', '{"ENV": "환경 문제"}', 'xnd')`,
      [프로젝트],
    );
    const id = await 작성넣기({ result: 결과 });
    expect((await 진행({ prdVersion: 1, picks: [{ key: `diff:${String(id)}:${케이스}`, pick: 'BUG' }] })).statusCode).toBe(201);
    const 줄 = (await q<{ kind: string; run_id: string | null; tc_id: string; env: string; payload: { projectKey: string; summary: string; description: string; labels: string[] } }>(
      'SELECT kind, run_id, tc_id, env, payload FROM bts_outbox WHERE service_id = $1',
      [서비스],
    )).rows;
    expect(줄.map((x) => [x.kind, x.run_id, x.tc_id, x.env, x.payload.projectKey, x.payload.summary, x.payload.labels])).toEqual([
      ['CREATE', null, 케이스, 'qa', 'XNDB', `[${접두사} 기획서와 다름 검사용] 닉네임 길이 제한`, ['QA Hub', '결함 가능성 높음']],
    ]);
    expect(줄[0]!.payload.description).toContain(`테스트 작성 #${String(id)}`);
    expect(줄[0]!.payload.description).toContain('- XND-REQ-001 닉네임은 20자까지 입력된다');
    expect(줄[0]!.payload.description).not.toContain(비밀번호);
    expect(줄[0]!.payload.description.endsWith('\n\n### 닫을 때\n- 환경 문제: 다음 Fail 은 신규 이슈를 만들지 않고 이 이슈에 댓글로 이어 적습니다')).toBe(true);

    await q(`INSERT INTO bts_issue_case (project_id, issue_key, service_id, tc_id, env) VALUES ($1, 'XNDB-1', $2, $3, 'qa')`, [프로젝트, 서비스, 케이스]);
    const 둘째 = await 작성넣기({ result: 결과 });
    expect((await 진행({ prdVersion: 1, picks: [{ key: `diff:${String(둘째)}:${케이스}`, pick: 'BUG' }] })).statusCode).toBe(201);
    expect((await q<{ kind: string; issue_key: string | null; 닫기: boolean }>(`SELECT kind, issue_key, payload->>'body' LIKE '%닫을 때%' AS 닫기 FROM bts_outbox WHERE service_id = $1 AND kind = 'COMMENT'`, [서비스])).rows).toEqual([
      { kind: 'COMMENT', issue_key: 'XNDB-1', 닫기: false },
    ]);
  });

  it('작성 결과로 만든 이슈는 첫 실패 실행이 비어 있다가 정식 실행의 댓글이 닿으면 그 실행으로 채워진다', async () => {
    await q(
      `INSERT INTO bts_link (project_id, base_url, bts_project, bot_username, webhook_secret, status_map, resolution_map, updated_by)
       VALUES ($1, 'https://bts.xnd.test', 'XNDB', 'qahub-xnd', 's', '{}', '{}', 'xnd')`,
      [프로젝트],
    );
    await q(`INSERT INTO bts_issue_case (project_id, issue_key, service_id, tc_id, env) VALUES ($1, 'XNDB-2', $2, $3, 'qa')`, [프로젝트, 서비스, 케이스]);
    const runId = Number((await q<{ run_id: string }>(
      `INSERT INTO test_run (title, triggered_by, env, status, service_id, service_name, tests_repo, base_url, kind, finished_at)
       VALUES ('XND 실행', 'xnd', 'qa', 'FINISHED', $1, 'XND', '', '', 'FN', now()) RETURNING run_id`,
      [서비스],
    )).rows[0]!.run_id);
    await 보낼줄넣기({ projectId: 프로젝트, kind: 'COMMENT', issueKey: 'XNDB-2', payload: { body: '또 실패' }, serviceId: 서비스, runId, tcId: 케이스, env: 'qa' });
    expect((await 보낼줄점검(async () => ({ status: 201, json: {} }))).보냄).toBe(1);
    expect((await q<{ first_run: string }>(`SELECT first_run FROM bts_issue_case WHERE issue_key = 'XNDB-2'`)).rows).toEqual([{ first_run: String(runId) }]);
  });

  it('PRD 수정은 커버하는 요구사항 문장을 고친 새 버전과 다시 만들기 요청을 세우고 변경 기록에 케이스 번호를 단다', async () => {
    const id = await 작성넣기({ result: 결과 });
    const key = `diff:${String(id)}:${케이스}`;
    expect((await 진행({ prdVersion: 1, picks: [{ key, pick: 'EDIT', text: '닉네임은 20자까지 입력된다' }] })).json()).toEqual({ error: 'BAD_PICK', detail: key });

    const 새문장 = '닉네임은 30자까지 입력된다';
    const r = await 진행({ prdVersion: 1, picks: [{ key, pick: 'EDIT', text: 새문장 }] });
    expect(r.statusCode).toBe(201);
    const steps = (r.json() as { steps: { step: number; key: string | null; requestId: number | null; version: number | null }[] }).steps;
    expect(steps.map((s) => [s.step, s.key, s.version])).toEqual([
      [2, key, 2],
      [4, null, null],
    ]);
    const 판 = (await q<{ items: { reqId: string; text: string }[]; changes: unknown }>('SELECT items, changes FROM prd_version WHERE service_id = $1 AND version = 2', [서비스])).rows[0]!;
    expect(판.items.map((x) => [x.reqId, x.text])).toEqual([['XND-REQ-001', 새문장]]);
    expect(판.changes).toEqual([{ kind: 'EDIT', reqId: 'XND-REQ-001', text: 새문장, asset: null, tcId: 케이스 }]);
    expect((await q('SELECT verdict FROM authoring_case_diff WHERE request_id = $1', [id])).rows).toEqual([{ verdict: 'RULE' }]);
    expect(await 다름들()).toEqual([]);
  });

  it('같은 요구사항을 커버하는 기획서와 다름 둘이 같은 문장으로 PRD 를 수정하면 버전은 하나이고 판정은 둘 다 남는다. 문장이 다르면 BAD_PICK 이다', async () => {
    const 둘째 = 'XND-FN-002';
    const id = await 작성넣기({ result: { cases: [만든, { ...만든, tcId: 둘째, name: '닉네임 길이 제한 둘째' }], specDiffers: [{ tcId: 케이스, statement: 문장 }, { tcId: 둘째, statement: 문장 }] } });
    const [가, 나] = [`diff:${String(id)}:${케이스}`, `diff:${String(id)}:${둘째}`];
    const 새문장 = '닉네임은 30자까지 입력된다';
    expect((await 진행({ prdVersion: 1, picks: [{ key: 가, pick: 'EDIT', text: 새문장 }, { key: 나, pick: 'EDIT', text: '닉네임은 25자까지 입력된다' }] })).json()).toEqual({ error: 'BAD_PICK', detail: 나 });

    const r = await 진행({ prdVersion: 1, picks: [{ key: 가, pick: 'EDIT', text: 새문장 }, { key: 나, pick: 'EDIT', text: 새문장 }] });
    expect(r.statusCode).toBe(201);
    const steps = (r.json() as { steps: { step: number; key: string | null; version: number | null }[] }).steps;
    expect(steps.map((s) => [s.step, s.key, s.version])).toEqual([
      [2, 가, 2],
      [2, 나, 2],
      [4, null, null],
    ]);
    const 판 = (await q<{ items: { reqId: string; text: string }[]; changes: unknown }>('SELECT items, changes FROM prd_version WHERE service_id = $1 AND version = 2', [서비스])).rows[0]!;
    expect(판.items.map((x) => [x.reqId, x.text])).toEqual([['XND-REQ-001', 새문장]]);
    expect(판.changes).toEqual([{ kind: 'EDIT', reqId: 'XND-REQ-001', text: 새문장, asset: null, tcId: 케이스 }]);
    expect((await q('SELECT tc_id, verdict FROM authoring_case_diff WHERE request_id = $1 ORDER BY tc_id', [id])).rows).toEqual([
      { tc_id: 케이스, verdict: 'RULE' },
      { tc_id: 둘째, verdict: 'RULE' },
    ]);
    expect(await 다름들()).toEqual([]);
  });

  it('끝내기는 작성 DONE 의 specDiffers 만 받아 저장하고, 형식이 틀리거나 실패 끝내기가 실으면 400 BAD_RESULT specDiffers 다', async () => {
    const 원래 = process.env.AUTHORING_AGENT_USER;
    process.env.AUTHORING_AGENT_USER = 'xnd-agent';
    const 에이전트앱 = Fastify();
    에이전트앱.decorateRequest('user', null);
    에이전트앱.addHook('preHandler', async (req) => {
      req.user = { username: 'xnd-agent', displayName: '작성 에이전트', role: 'member' as const, dashboard: 'read' as const, mustChangePassword: false, services: [] };
    });
    await 에이전트앱.register(authoringAgentRoutes, { prefix: '/api' });
    try {
      const 도는작성 = async () =>
        Number((await q<{ id: string }>(
          `INSERT INTO authoring_request (service_id, kind, params, requested_by, requested_by_name, status, claimed_by, started_at)
           VALUES ($1, 'AUTHOR', '{}', 'xnd', '검사', 'RUNNING', 'xnd-agent', now()) RETURNING id`,
          [서비스],
        )).rows[0]!.id);
      const 끝내기 = (id: number, 본문: object) => 에이전트앱.inject({ method: 'POST', url: `/api/authoring/requests/${String(id)}/finish?service=${접두사}`, payload: 본문 });
      const 거절 = { error: 'BAD_RESULT', detail: 'specDiffers' };

      const 틀림 = await 도는작성();
      const r1 = await 끝내기(틀림, { status: 'DONE', result: { specDiffers: [{ tcId: 케이스, statement: '' }] } });
      expect([r1.statusCode, r1.json()]).toEqual([400, 거절]);
      const r2 = await 끝내기(틀림, { status: 'FAILED', error: '못 했다', result: { specDiffers: 결과.specDiffers } });
      expect([r2.statusCode, r2.json()]).toEqual([400, 거절]);
      const r3 = await 끝내기(틀림, { status: 'DONE', result: { specDiffers: [{ tcId: 'XNX-FN-001', statement: '검증 실패: 가' }] } });
      expect([r3.statusCode, r3.json()]).toEqual([400, 거절]);

      const 맞음 = await 도는작성();
      expect((await 끝내기(맞음, { status: 'DONE', result: 결과 })).statusCode).toBe(200);
      expect((await q<{ d: unknown }>(`SELECT result->'specDiffers' AS d FROM authoring_request WHERE id = $1`, [맞음])).rows[0]!.d).toEqual(결과.specDiffers);
    } finally {
      await 에이전트앱.close();
      if (원래 === undefined) delete process.env.AUTHORING_AGENT_USER;
      else process.env.AUTHORING_AGENT_USER = 원래;
    }
  });
});
