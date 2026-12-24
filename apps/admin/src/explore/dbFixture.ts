// 탐색 실행 DB 검사가 같이 쓰는 fixture. 앱 · 게임 둘 · 계정 넷 · 목표와 작성 행 넣기 · 정리 (검사 전용, 제품 코드가 아니다)

import Fastify, { type FastifyInstance, type LightMyRequestResponse } from 'fastify';
import type { Pool } from 'pg';

import { 에이전트토큰만들기 } from '../auth/agentToken.js';
import { 인증등록 } from '../auth/gate.js';
import { 해시 } from '../auth/password.js';
import authRoutes from '../auth/routes.js';
import { 세션등록 } from '../auth/session.js';
import authoringAgentRoutes from '../authoring/agentRoutes.js';
import appScreenAgentRoutes from '../authoring/appScreen.js';
import authoringDecisionRoutes from '../authoring/decisionRoutes.js';
import authoringRoutes from '../authoring/routes.js';
import notificationRoutes from '../notifications/routes.js';
import exploreRoutes from './routes.js';
import type { 탐색상세 } from './runs.js';

type 메서드 = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
export type 누구 = 'agent' | 'writer' | 'reader' | 'outsider';

/** 목표 하나의 기록. 빈 것에서 시작해 테스트가 필요한 것만 채운다 */
export const 기록 = (덮어: object = {}) => ({ status: 'EXPLORING', held: false, tried: [], notTried: [], questions: [], findings: [], ...덮어 });
export const 의심 = (seq: number, 덮어: object = {}) => ({
  seq, title: `의심 ${String(seq)}`, steps: ['맵에 들어간다', '던진다'], look: '고기 수', expected: '하나 준다', actual: '줄지 않는다', basis: 'INCONSISTENT', basisText: '상점과 다르다',
  tries: 2, hits: 2, values: [], errors: null, pos: null, video: null, repro: { state: 'WAITING', seen: [], why: null, video: null }, ...덮어,
});

/** 접두사 하나가 곧 이 검사의 이름이다. 애플리케이션은 접두사 · 접두사+W(같은 프로젝트) · 접두사+X(다른 프로젝트), 계정은 소문자 접두사 + -agent 들이다 */
export async function 탐색차리기(접두사: string) {
  const { pool }: { pool: Pool } = await import('../db/index.js');
  const 계정이름 = (누가: 누구) => `${접두사.toLowerCase()}-${누가}`;
  const 원래맥 = process.env.AUTHORING_AGENT_USER;
  process.env.AUTHORING_AGENT_USER = 계정이름('agent');

  const app: FastifyInstance = Fastify();
  세션등록(app, `${접두사}-검사용-세션-열쇠-32글자를-넘긴다-넉넉히`);
  인증등록(app);
  for (const 라우트 of [authRoutes, authoringRoutes, authoringAgentRoutes, authoringDecisionRoutes, appScreenAgentRoutes, notificationRoutes, exploreRoutes]) await app.register(라우트, { prefix: '/api' });
  await app.ready();

  const 하나 = async (sql: string, 값: unknown[]): Promise<number> => Number((await pool.query<{ id: string }>(sql, 값)).rows[0]!.id);
  const 프로젝트 = await 하나('INSERT INTO project (name) VALUES ($1) RETURNING id', [`${접두사} 프로젝트`]);
  const 남의프로젝트 = await 하나('INSERT INTO project (name) VALUES ($1) RETURNING id', [`${접두사} 다른 프로젝트`]);
  const 게임 = (prefix: string, projectId: number) =>
    하나(`INSERT INTO service (prefix, name, color, tests_repo, tests_dir, project_id, kind, game_platform) VALUES ($1, $1, '#445566', '', $1, $2, 'GAME', 'windows') RETURNING id`, [prefix, projectId]);
  const 앱 = { 내것: await 게임(접두사, 프로젝트), 옆것: await 게임(`${접두사}W`, 프로젝트), 남의것: await 게임(`${접두사}X`, 남의프로젝트) };
  const 앱들 = Object.values(앱);

  const 쿠키 = {} as Record<누구, string>;
  const 계정 = async (누가: 누구, projectId: number, runs: string, authoring: string) => {
    await pool.query(`INSERT INTO app_user (username, display_name, password_hash, role, is_approved, must_change_password) VALUES ($1, $2, $3, 'member', true, false)`, [계정이름(누가), `${누가} 이름`, await 해시('열려라참깨')]);
    await pool.query(`INSERT INTO user_project (username, project_id, perm_cases, perm_runs, perm_authoring) VALUES ($1, $2, 'read', $3, $4)`, [계정이름(누가), projectId, runs, authoring]);
    const res = await app.inject({ method: 'POST', url: '/api/auth/login', payload: { username: 계정이름(누가), password: '열려라참깨' } });
    쿠키[누가] = (res.headers['set-cookie'] as string).split(';')[0] ?? '';
  };
  await 계정('agent', 프로젝트, 'none', 'write');
  await 계정('writer', 프로젝트, 'write', 'write');
  await 계정('reader', 프로젝트, 'read', 'read');
  await 계정('outsider', 남의프로젝트, 'write', 'write');

  const 부르기 = (누가: 누구, method: 메서드, url: string, payload?: object): Promise<LightMyRequestResponse> =>
    app.inject({ method, url: `/api${url}`, headers: { cookie: 쿠키[누가] }, ...(payload === undefined ? {} : { payload }) });
  /** 상태 코드와 오류 이름만 */
  const 답 = async (누가: 누구, method: 메서드, url: string, payload?: object): Promise<[number, string | undefined]> => {
    const r = await 부르기(누가, method, url, payload);
    return [r.statusCode, r.body.startsWith('{') ? r.json<{ error?: string }>().error : undefined];
  };
  const 목표넣기 = (title: string, 덮어: { angle?: string; mapKey?: string; 서비스?: number } = {}) =>
    하나(`INSERT INTO explore_goal (service_id, source, angle, map_key, title, how, watch, state, created_by) VALUES ($1, 'AI', $2, $3, $4, '방법', '볼 것', 'READY', '검사') RETURNING id`, [덮어.서비스 ?? 앱.내것, 덮어.angle ?? 'RULE', 덮어.mapKey ?? null, title]);

  return {
    app, pool, 앱, 프로젝트, 계정이름, 쿠키, 부르기, 답, 하나, 목표넣기,
    토큰: async (): Promise<string> => ((await 에이전트토큰만들기(계정이름('agent'))) as { 토큰: string }).토큰,
    작성넣기: (덮어: { kind?: string; status?: string; params?: object; 서비스?: number; sourceId?: number } = {}) =>
      하나(
        `INSERT INTO authoring_request (service_id, kind, params, requested_by, requested_by_name, status, source_id, started_at, stage_at, claimed_by) VALUES ($1, $2, $3, $4, '검사', $5, $6, now(), now(), $7) RETURNING id`,
        [덮어.서비스 ?? 앱.내것, 덮어.kind ?? 'AUTHOR', JSON.stringify(덮어.params ?? {}), 계정이름('writer'), 덮어.status ?? 'PENDING', 덮어.sourceId ?? null, 덮어.status === 'RUNNING' ? 계정이름('agent') : null],
      ),
    집기: async (funQa?: 'only' | 'none', service = 접두사): Promise<{ id: number; kind: string; mcpKey?: string } | null> => {
      const r = await 부르기('agent', 'POST', `/authoring/requests/claim?service=${service}${funQa === undefined ? '' : `&funQa=${funQa}`}`);
      if (r.statusCode === 204) return null;
      if (r.statusCode !== 200) throw new Error(`집기 ${String(r.statusCode)} ${r.body}`);
      return r.json();
    },
    시작: async (목표들: number[], service = 접두사): Promise<number> => {
      const r = await 부르기('writer', 'POST', `/explore/runs?service=${service}`, { goals: 목표들 });
      if (r.statusCode !== 201) throw new Error(`시작 ${String(r.statusCode)} ${r.body}`);
      return r.json<{ id: number }>().id;
    },
    보내기: (id: number, seq: number, 본문: object) => 답('agent', 'PUT', `/authoring/requests/${String(id)}/explore/goals/${String(seq)}`, 본문),
    상세: async (id: number): Promise<탐색상세> => (await 부르기('reader', 'GET', `/explore/runs/${String(id)}`)).json(),
    신호끊기: (id: number) => pool.query(`UPDATE authoring_request SET stage_at = now() - interval '4 minutes' WHERE id = $1`, [id]),
    비우기: async (): Promise<void> => {
      await pool.query('DELETE FROM explore_goal WHERE service_id = ANY($1::bigint[])', [앱들]);
      await pool.query('DELETE FROM perf_ai_job WHERE service_id = ANY($1::bigint[])', [앱들]);
      await pool.query('DELETE FROM bts_outbox WHERE service_id = ANY($1::bigint[])', [앱들]);
      await pool.query('DELETE FROM authoring_request WHERE service_id = ANY($1::bigint[]) AND source_id IS NOT NULL', [앱들]);
      await pool.query('DELETE FROM authoring_request WHERE service_id = ANY($1::bigint[])', [앱들]);
    },
    정리: async (): Promise<void> => {
      const 계정들 = (['agent', 'writer', 'reader', 'outsider'] as const).map(계정이름);
      await pool.query('DELETE FROM user_project WHERE username = ANY($1)', [계정들]);
      await pool.query('DELETE FROM app_user WHERE username = ANY($1)', [계정들]);
      await pool.query('DELETE FROM service WHERE id = ANY($1::bigint[])', [앱들]);
      await pool.query('DELETE FROM project WHERE id = ANY($1::bigint[])', [[프로젝트, 남의프로젝트]]);
      if (원래맥 === undefined) delete process.env.AUTHORING_AGENT_USER;
      else process.env.AUTHORING_AGENT_USER = 원래맥;
      await app.close();
    },
  };
}
export type 탐색차림 = Awaited<ReturnType<typeof 탐색차리기>>;
