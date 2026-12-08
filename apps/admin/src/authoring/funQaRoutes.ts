// fun QA 리포트 읽기 통로 — 화면이 「고를 수 있나」와 가장 늦은 리포트를 한 번에 읽는다 (도메인/작성 §7 GET /api/authoring/funqa · 게임 §3.10 결정 42)

import type { FastifyInstance } from 'fastify';

import { 게임인가, 시작할수있나, 선택지읽기, 저장된리포트, 최신펀QA읽기 } from './funQaStore.js';
import { 서비스번호 } from './routes.js';

export default async function funQaRoutes(app: FastifyInstance): Promise<void> {
  app.get<{ Querystring: { service?: string } }>('/authoring/funqa', async (req, reply) => {
    const 서비스 = await 서비스번호(req, reply);
    if (서비스 === null) return reply;
    if (!(await 게임인가(서비스))) return reply.code(400).send({ error: 'NOT_GAME_SERVICE' });
    const [canStart, 최신, options] = await Promise.all([시작할수있나(서비스), 최신펀QA읽기(서비스), 선택지읽기(서비스)]);
    return {
      canStart,
      options,
      request: 최신 === null ? null : { id: 최신.id, finishedAt: 최신.finishedAt, requestedByName: 최신.requestedByName },
      report: 최신 === null ? null : 저장된리포트(최신.result, req.query.service ?? ''),
    };
  });
}
