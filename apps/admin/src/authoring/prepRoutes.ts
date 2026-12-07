// 작성 실행 명령이 케이스 실행 직전에 준비와 잠금을 요청하는 통로 — 작성 에이전트가 중계한다 (도메인/작성-환경.md "작성 중 실행 전 준비" · ARL-F5-01)

import type { FastifyInstance } from 'fastify';

import { 준비를부른다, 준비열쇠 } from '../execution/prep.js';
import { 도는집은요청 } from '../prd/agentRoutes.js';
import { 준비읽기 } from '../settings/prep.js';

import { 집은쪽인가 } from './agentRoutes.js';
import { type 작성준비, 쥐기, 이어기다리기, 풀기 } from './prepHold.js';
import { db } from './store.js';

/**
 * 실행 명령이 갈 서버 주소와 같은 대상 서버 줄의 준비 주소들. 실행 명령은 줄 이름을 모르고 주소(PLATFORM_BASE_URL)만 알아서 주소로 찾는다.
 * 실서비스 서버 줄은 준비 주소를 못 넣지만(PREP_ON_PROD) 손으로 고친 DB 도 있어 한 번 더 뺀다
 */
export async function 작성준비들(서비스: number, 주소: string): Promise<작성준비[]> {
  const r = await (await db()).query<{ prefix: string; env: string; base_url: string | null; prep: unknown }>(
    `SELECT s.prefix, e.env, e.base_url, e.prep FROM service s JOIN service_env e ON e.service_id = s.id
      WHERE s.id = $1 AND NOT e.is_prod AND e.prep IS NOT NULL ORDER BY e.env`,
    [서비스],
  );
  const 모음 = new Map<string, 작성준비>();
  for (const x of r.rows) {
    const 준비 = 준비읽기(x.prep);
    if (준비 === null || x.base_url === null || 준비열쇠(x.base_url) !== 준비열쇠(주소)) continue;
    const 열쇠 = 준비열쇠(준비.url);
    // 정식 실행과 같은 네 필드 — 실행 번호가 없어 runId 는 null, 시작 방식은 AUTHORING (도메인/실행 §3.2 "요청")
    if (!모음.has(열쇠)) 모음.set(열쇠, { 열쇠, 부르기: (끊김) => 준비를부른다(준비, { runId: null, service: x.prefix, env: x.env, origin: 'AUTHORING' }, 끊김) });
  }
  return [...모음.values()];
}

export default async function authoringPrepRoutes(app: FastifyInstance): Promise<void> {
  // hold 가 없으면 새로 줄을 서고, 있으면 이어 기다리거나(WAITING) 유지 신호(READY)다. 준비 주소가 없는 줄이면 NONE — 명령은 바로 실행한다
  app.post<{ Params: { id: string }; Body: { baseUrl?: unknown; hold?: unknown } | null }>('/authoring/requests/:id/prep', async (req, reply) => {
    const 행 = await 도는집은요청(req, reply);
    if (행 === null) return reply;
    const hold = req.body?.hold;
    if (hold !== undefined) {
      if (typeof hold !== 'string') return reply.code(400).send({ error: 'BAD_HOLD' });
      return (await 이어기다리기(행.id, hold)) ?? reply.code(404).send({ error: 'NO_HOLD' });
    }
    const 주소 = req.body?.baseUrl;
    if (typeof 주소 !== 'string' || 주소.trim() === '') return reply.code(400).send({ error: 'BAD_BASE_URL' });
    const 준비들 = await 작성준비들(행.serviceId, 주소);
    if (준비들.length === 0) return { state: 'NONE' };
    return 쥐기(행.id, 준비들);
  });

  // 실행이 끝났다. 작성이 이미 끝난 뒤에 와도 받는다 — 끝내기가 먼저 풀었으면 아무 일도 없다
  app.delete<{ Params: { id: string; hold: string } }>('/authoring/requests/:id/prep/:hold', async (req, reply) => {
    const 행 = await 집은쪽인가(req, reply);
    if (행 === null) return reply;
    풀기(행.id, req.params.hold);
    return reply.code(204).send();
  });
}
