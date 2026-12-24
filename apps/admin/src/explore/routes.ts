// 탐색적 테스트 통로. 목표 목록 · 후보 제안 · 직접 추가 · 확정 · 삭제. 탐색 실행은 runRoutes.ts 다 (도메인/탐색적테스트 §7)
// 배정과 권한은 문(auth/gate.ts)이 이미 봤다. 여기서는 모양과 Windows PC 게임인가만 본다

import type { FastifyInstance } from 'fastify';
import { z } from 'zod';

import { jsonb에맞춘다 } from '../jsonbText.js';
import { 정수 } from '../routeParams.js';
import { 거절, 애플리케이션, 잘못, type 번호, type 질의 } from './reply.js';
import { 탐색실행통로 } from './runRoutes.js';
import { 목표다시검토, 목표삭제, 목표추가, 목표확정, 탐색목록읽기, 후보제안 } from './store.js';

const 목표글 = z.string().trim().min(1).max(300).transform((s) => jsonb에맞춘다(s));
const 추가본문 = z.strictObject({ text: 목표글 });
const 수정본문 = z.union([추가본문, z.strictObject({ confirm: z.literal(true) })]);

export default async function exploreRoutes(app: FastifyInstance): Promise<void> {
  app.get<질의>('/explore', async (req, reply) => {
    const 서비스 = await 애플리케이션(req.query.service, reply);
    return 서비스 === null ? reply : 탐색목록읽기(서비스);
  });

  app.post<질의>('/explore/suggest', async (req, reply) => {
    const 서비스 = await 애플리케이션(req.query.service, reply);
    if (서비스 === null) return reply;
    const r = await 후보제안(서비스, req.user?.username ?? '');
    return r === 'OK' ? reply.code(202).send({}) : 거절(reply, r);
  });

  app.post<질의>('/explore/goals', async (req, reply) => {
    const p = 추가본문.safeParse(req.body);
    if (!p.success) return 잘못(reply, p.error.message);
    const 서비스 = await 애플리케이션(req.query.service, reply);
    if (서비스 === null) return reply;
    const r = await 목표추가(서비스, p.data.text, req.user?.username ?? '');
    return typeof r === 'number' ? reply.code(201).send({ id: r }) : 거절(reply, r);
  });

  app.patch<번호>('/explore/goals/:id', async (req, reply) => {
    const id = 정수(req.params.id);
    const p = 수정본문.safeParse(req.body);
    if (id === null || !p.success) return 잘못(reply, p.success ? '목표 번호가 틀렸습니다' : p.error.message);
    const who = req.user?.username ?? '';
    const r = await ('text' in p.data ? 목표다시검토(id, p.data.text, who) : 목표확정(id, who));
    return r === 'OK' ? reply.code(204).send() : 거절(reply, r);
  });

  app.delete<번호>('/explore/goals/:id', async (req, reply) => {
    const id = 정수(req.params.id);
    if (id === null) return 잘못(reply, '목표 번호가 틀렸습니다');
    const r = await 목표삭제(id);
    return r === 'OK' ? reply.code(204).send() : 거절(reply, r);
  });

  await 탐색실행통로(app);
}
