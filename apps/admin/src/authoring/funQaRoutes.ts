// fun QA 읽기 통로 — 화면이 「고를 수 있나」와 리포트(가장 늦은 것 또는 번호로)를 읽고, [측정] 기록을 읽는다. 에이전트는 실제 플레이만 하는 측정의 자료와 정답지를 받는다 (도메인/작성-통로 §7 GET /api/authoring/funqa · 게임-플레이 "fun QA 작성")

import type { FastifyInstance } from 'fastify';

import { 도는집은요청 } from '../prd/agentRoutes.js';
import { 펀QA인가 } from './funQa.js';
import { 다시플레이인원, 원래측정 } from './funQaPlan.js';
import { 정답지읽기 } from './funQaReference.js';
import { 펀QA영상경로 } from './funQaVideo.js';
import { 게임인가, 다시플레이자료, 시작할수있나, 선택지읽기, 저장된리포트, 최신펀QA읽기, 측정리포트읽기, 측정목록 } from './funQaStore.js';
import { 서비스번호 } from './routes.js';
import { 버릴수있나 } from './stop.js';
import { 한건 } from './store.js';

export default async function funQaRoutes(app: FastifyInstance): Promise<void> {
  // id 를 주면 그 측정의 리포트(실제 플레이만 한 측정의 결과를 덧붙인 것)와 작전이 저장된 맵, 없으면 가장 늦게 끝난 리포트다
  app.get<{ Querystring: { service?: string; id?: string } }>('/authoring/funqa', async (req, reply) => {
    const 서비스 = await 서비스번호(req, reply);
    if (서비스 === null) return reply;
    if (!(await 게임인가(서비스))) return reply.code(400).send({ error: 'NOT_GAME_SERVICE' });
    const 접두사 = req.query.service ?? '';
    const 번호 = req.query.id === undefined ? undefined : /^\d{1,12}$/.test(req.query.id) ? Number(req.query.id) : null;
    if (번호 === null) return reply.code(400).send({ error: 'BAD_ID' });
    const [canStart, options] = await Promise.all([시작할수있나(서비스), 선택지읽기(서비스)]);
    if (번호 !== undefined) {
      const 측정 = await 측정리포트읽기(서비스, 번호, 접두사);
      if (측정 === null) return reply.code(404).send({ error: 'NOT_FOUND' });
      return { canStart, options, request: { id: 측정.id, finishedAt: 측정.finishedAt, requestedByName: 측정.requestedByName, buildNo: 측정.buildNo }, report: 측정.report, plans: 측정.plans };
    }
    const 최신 = await 최신펀QA읽기(서비스);
    return {
      canStart,
      options,
      request: 최신 === null ? null : { id: 최신.id, finishedAt: 최신.finishedAt, requestedByName: 최신.requestedByName, buildNo: 최신.buildNo },
      report: 최신 === null ? null : 저장된리포트(최신.result, 접두사),
    };
  });

  // reports=1 이면 끝난 원래 측정만 — [리포트] 목록
  app.get<{ Querystring: { service?: string; reports?: string } }>('/authoring/funqa/runs', async (req, reply) => {
    const 서비스 = await 서비스번호(req, reply);
    if (서비스 === null) return reply;
    if (!(await 게임인가(서비스))) return reply.code(400).send({ error: 'NOT_GAME_SERVICE' });
    // canDiscard 는 [측정 기록]의 [삭제] — FAILED · STOPPED 만 묻는다(DONE 리포트는 이 화면에서 삭제하지 않는다 · 2026-12-14 사용자)
    const 줄들 = await 측정목록(서비스, req.query.reports === '1');
    const runs = await Promise.all(
      줄들.map(async (줄) => {
        const 행 = 줄.status === 'FAILED' || 줄.status === 'STOPPED' ? await 한건(줄.id) : null;
        return { ...줄, canDiscard: 행 !== null && (await 버릴수있나(req, 행)) };
      }),
    );
    return { runs };
  });

  // 실제 플레이만 하는 측정 — 원래 측정의 지금 리포트와 고른 맵 × 인원 칸의 최선 작전. 에이전트가 플레이한 결과를 그 리포트에 덧붙여 끝낸다
  app.get<{ Params: { id: string }; Querystring: { service?: string } }>('/authoring/requests/:id/funqa-replay', async (req, reply) => {
    const 행 = await 도는집은요청(req, reply);
    if (행 === null) return reply;
    const 원래 = 원래측정(행.params);
    if (원래 === null) return reply.code(400).send({ error: 'NOT_REPLAY' });
    const 맵들 = Array.isArray(행.params.maps) ? 행.params.maps.filter((m): m is string => typeof m === 'string') : [];
    const 자료 = await 다시플레이자료(행.serviceId, 원래, 맵들, 다시플레이인원(행.params) ?? 1, req.query.service ?? '');
    return 자료 ?? reply.code(404).send({ error: 'NOT_FOUND' });
  });

  // 정답지 — 시뮬레이션 뒤 에이전트 스크립트만 읽어 비교한다. AI 세션에는 넘기지 않는다 (게임-결정 48)
  app.get<{ Params: { id: string } }>('/authoring/requests/:id/funqa-reference', async (req, reply) => {
    const 행 = await 도는집은요청(req, reply);
    if (행 === null) return reply;
    if (!펀QA인가(행.params)) return reply.code(400).send({ error: 'NOT_FUNQA' });
    return 정답지읽기(행.serviceId, 행.id);
  });

  // 실제 플레이 칸 영상 — [리포트] 칸 카드의 [영상 보기]가 부른다
  await 펀QA영상경로(app);
}
