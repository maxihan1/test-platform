// 탐색 실행 통로. 사람용(시작 · 읽기 · 중단 · 실시간 화면 · 결함 의심의 그림과 영상 · 판정 · 이슈 등록)과 작성 에이전트용(목표 받기 · 기록 보내기) (도메인/탐색적테스트 §7)
// 배정과 권한은 문(auth/gate.ts)이, 요청을 가져간 계정인지는 도는집은요청이 본다

import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { join } from 'node:path';
import { z } from 'zod';

import { artifactsDir, 볼륨파일읽기 } from '../artifactFile.js';
import { 녹화조각보내기 } from '../authoring/funQaVideo.js';
import type { 앱요청 } from '../authoring/store.js';
import { 서버팜토큰 } from '../execution/farmToken.js';
import { PC화면을건넨다, PC화면을단다 } from '../execution/pcScreen.js';
import { 도는집은요청 } from '../prd/agentRoutes.js';
import { 정수 } from '../routeParams.js';
import { 탐색화면끊기, 탐색화면키 } from './close.js';
import { 기록모양, 기록본문상한, 기록저장, 탐색할것읽기 } from './record.js';
import { 거절, 애플리케이션, 잘못, type 번호, type 질의 } from './reply.js';
import { 그림이름, 결함의심하나, 탐색시작, 탐색인가, 탐색읽기, 탐색중단, 화면PC, type 결함의심 } from './runs.js';
import { 이슈등록, 판정하기 } from './verdict.js';

const 시작본문 = z.strictObject({ goals: z.array(z.number().int().positive().max(Number.MAX_SAFE_INTEGER)).min(1).max(10).refine((l) => new Set(l).size === l.length, '같은 목표가 두 번 있습니다') });

const 판정본문 = z.strictObject({ verdict: z.enum(['CONFIRMED', 'NOT_DEFECT', 'ASK']).nullable() });

/** 열려 있는 화면을 이 간격으로 다시 본다. 신호가 끊긴 것은 알려 주는 쪽이 없어 물어야 안다. 테스트가 줄인다 */
export const 화면살핌 = { 간격ms: 10_000 };

async function 실시간화면(id: number, reply: FastifyReply): Promise<FastifyReply> {
  const 없음 = () => 거절(reply, 'NOT_FOUND');
  // 기다리기 전에 건다. 닫힘은 한 번만 알려 줘서, 뒤에 걸면 여는 사이에 떠난 사람의 타이머와 연결이 남는다
  let 떠남 = false;
  let 타이머: NodeJS.Timeout | undefined;
  reply.raw.on('close', () => {
    떠남 = true;
    clearInterval(타이머);
  });
  const PC = await 화면PC(id);
  if (PC === null) return 없음();
  // PC 는 작성 에이전트가 서버 계정 토큰으로 할당했다. 같은 이름으로 붙어야 Device VISION 이 막지 않는다
  const 토큰 = await 서버팜토큰();
  if (떠남) return 없음();
  PC화면을단다(탐색화면키(id), { serial: PC, 토큰 });
  PC화면을건넨다(reply, 탐색화면키(id), 없음);
  const 살핀다 = async (): Promise<void> => {
    if ((await 화면PC(id).catch(() => null)) !== PC) 탐색화면끊기(id);
  };
  타이머 = setInterval(() => void 살핀다(), 화면살핌.간격ms);
  // 토큰을 받는 사이에 PC 를 반납했을 수 있다. 연 뒤에 한 번 더 본다
  void 살핀다();
  return reply;
}

type 어느것 = 'explore' | 'repro';
const 어느것읽기 = (v: unknown): 어느것 | null => (v === 'explore' || v === 'repro' ? v : null);

/** 결함 의심 번호와 which 를 읽는다. 못 쓰는 것이면 응답을 보내고 null */
async function 의심과어느것(req: FastifyRequest<번호 & { Querystring: { which?: unknown } }>, reply: FastifyReply): Promise<{ f: 결함의심; which: 어느것 } | null> {
  const id = 정수(req.params.id);
  const which = 어느것읽기(req.query.which);
  if (id === null || which === null) {
    await 잘못(reply, id === null ? '결함 의심 번호가 틀렸습니다' : 'which 는 explore 나 repro 입니다');
    return null;
  }
  const f = await 결함의심하나(id);
  if (f === null) await 거절(reply, 'NOT_FOUND');
  return f === null ? null : { f, which };
}

/** 요청을 가져간 에이전트가 부른 실행 중인 탐색. 아니면 응답을 보내고 null */
async function 에이전트의탐색(req: FastifyRequest, reply: FastifyReply): Promise<앱요청 | null> {
  const 행 = await 도는집은요청(req, reply);
  if (행 === null || 행.kind === 'EXPLORE') return 행;
  await reply.code(400).send({ error: 'BAD_KIND', detail: 행.kind });
  return null;
}

export async function 탐색실행통로(app: FastifyInstance): Promise<void> {
  app.post<질의>('/explore/runs', async (req, reply) => {
    const p = 시작본문.safeParse(req.body);
    if (!p.success) return 잘못(reply, p.error.message);
    const 서비스 = await 애플리케이션(req.query.service, reply);
    if (서비스 === null) return reply;
    const r = await 탐색시작(서비스, p.data.goals, { username: req.user?.username ?? '', displayName: req.user?.displayName ?? '' });
    if ('id' in r) return reply.code(201).send({ id: r.id });
    return r.error === 'GOAL_NOT_READY' ? reply.code(409).send(r) : 거절(reply, r.error);
  });

  app.get<번호>('/explore/runs/:id', async (req, reply) => {
    const id = 정수(req.params.id);
    if (id === null) return 잘못(reply, '탐색 번호가 틀렸습니다');
    return (await 탐색읽기(id)) ?? 거절(reply, 'NOT_FOUND');
  });

  app.post<번호>('/explore/runs/:id/stop', async (req, reply) => {
    const id = 정수(req.params.id);
    if (id === null) return 잘못(reply, '탐색 번호가 틀렸습니다');
    if (!(await 탐색인가(id))) return 거절(reply, 'NOT_FOUND');
    const status = await 탐색중단(id, req.user?.username ?? '');
    return status === null ? 거절(reply, 'NOT_RUNNING') : { status };
  });

  app.get<번호>('/explore/runs/:id/pc-screen', async (req, reply) => {
    const id = 정수(req.params.id);
    return id === null ? 잘못(reply, '탐색 번호가 틀렸습니다') : 실시간화면(id, reply);
  });

  app.get<번호 & { Querystring: { which?: unknown } }>('/explore/findings/:id/image', async (req, reply) => {
    const 것 = await 의심과어느것(req, reply);
    if (것 === null) return reply;
    if (것.f.screenshotDir === null) return 거절(reply, 'NOT_FOUND');
    let png: Buffer;
    try {
      png = await 볼륨파일읽기(join(artifactsDir(), 것.f.screenshotDir, 그림이름(것.f.goalSeq, 것.f.seq, 것.which)));
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'ENOENT') throw err;
      return 거절(reply, 'NOT_FOUND');
    }
    return reply.type('image/png').send(png);
  });

  app.get<번호 & { Querystring: { which?: unknown; part?: string } }>('/explore/findings/:id/video', async (req, reply) => {
    const 조각 = /^[1-9]\d{0,3}$/.test(req.query.part ?? '') ? Number(req.query.part) : null;
    if (조각 === null) return 잘못(reply, 'part 가 틀렸습니다');
    const 것 = await 의심과어느것(req, reply);
    if (것 === null) return reply;
    const 녹화 = (것.which === 'explore' ? 것.f.detail : 것.f.reproDetail).video;
    if (녹화 == null) return 거절(reply, 'NOT_FOUND');
    return 녹화조각보내기(req, reply, 녹화.session, 조각, `결함 의심 ${String(것.f.id)} ${것.which}`);
  });

  app.put<번호>('/explore/findings/:id/verdict', async (req, reply) => {
    const id = 정수(req.params.id);
    const p = 판정본문.safeParse(req.body);
    if (id === null || !p.success) return 잘못(reply, p.success ? '결함 의심 번호가 틀렸습니다' : p.error.message);
    const r = await 판정하기(id, p.data.verdict, req.user?.username ?? '');
    return typeof r === 'string' ? 거절(reply, r) : r;
  });

  app.post<번호>('/explore/findings/:id/issue', async (req, reply) => {
    const id = 정수(req.params.id);
    if (id === null) return 잘못(reply, '결함 의심 번호가 틀렸습니다');
    const r = await 이슈등록(id);
    return r === 'PENDING' ? reply.code(202).send({ state: r }) : 거절(reply, r);
  });

  app.get<번호>('/authoring/requests/:id/explore', async (req, reply) => {
    const 행 = await 에이전트의탐색(req, reply);
    return 행 === null ? reply : 탐색할것읽기(행.id, 행.serviceId);
  });

  app.put<{ Params: { id: string; seq: string } }>('/authoring/requests/:id/explore/goals/:seq', { bodyLimit: 기록본문상한 }, async (req, reply) => {
    const 행 = await 에이전트의탐색(req, reply);
    if (행 === null) return reply;
    const seq = 정수(req.params.seq);
    const p = 기록모양.safeParse(req.body);
    if (seq === null || seq > 10) return 거절(reply, 'NOT_FOUND');
    if (!p.success) return reply.code(400).send({ error: 'BAD_EXPLORE', detail: p.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(' · ').slice(0, 1000) });
    const r = await 기록저장(행.id, seq, p.data);
    if (r === 'OK') return reply.code(204).send();
    return r === 'NOT_MAP' ? reply.code(400).send({ error: 'BAD_EXPLORE', detail: 'map: 맵 점검 목표가 아닙니다' }) : 거절(reply, r);
  });
}
