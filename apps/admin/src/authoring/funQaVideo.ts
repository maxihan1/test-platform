// fun QA 실제 플레이 칸 영상 — 리포트 칸에 실린 Device VISION PC 녹화 번호로 3분 조각(video-<n>.mp4)을 VISION 에서 받아 저장하지 않고 흘려보낸다 (도메인/작성-통로 §7 GET .../funqa-video)

import { Readable } from 'node:stream';
import type { ReadableStream as 웹스트림 } from 'node:stream/web';

import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';

import { 팜머리, 팜주소 } from '../execution/farm.js';
import { 서버팜토큰 } from '../execution/farmToken.js';
import { 측정리포트읽기 } from './funQaStore.js';
import { 서비스번호 } from './routes.js';

/** 머리가 올 때까지만 — PC 에서 꺼내 오는 VISION 이 느려도 화면이 끝없이 기다리지 않게 */
const 머리기다림ms = 20_000;

/** Range 한 구간(bytes=a- · bytes=a-b)만 받는다. 다른 형태는 무시하고 전체를 준다(HTTP 가 허락한다) */
export function 구간읽기(머리: string | undefined, 전체: number): { 시작: number; 끝: number } | '범위밖' | null {
  const m = /^bytes=(\d{1,15})-(\d{0,15})$/.exec(머리 ?? '');
  if (m === null) return null;
  const 시작 = Number(m[1]);
  if (시작 >= 전체) return '범위밖';
  const 끝 = m[2] === '' ? 전체 - 1 : Math.min(Number(m[2]), 전체 - 1);
  return 끝 < 시작 ? null : { 시작, 끝 };
}

async function* 잘라보내기(몸통: 웹스트림<Uint8Array>, 시작: number, 길이: number): AsyncGenerator<Uint8Array> {
  const 읽기 = 몸통.getReader();
  let 버릴 = 시작;
  let 남은 = 길이;
  try {
    while (남은 > 0) {
      const { done, value } = await 읽기.read();
      if (done) return;
      let 조각 = value;
      if (버릴 >= 조각.length) {
        버릴 -= 조각.length;
        continue;
      }
      조각 = 조각.subarray(버릴, 버릴 + 남은);
      버릴 = 0;
      남은 -= 조각.length;
      yield 조각;
    }
  } finally {
    await 읽기.cancel().catch(() => undefined);
  }
}

/**
 * Device VISION 녹화의 3분 조각 하나를 저장하지 않고 흘려보낸다. fun QA 실제 플레이와 탐색의 결함 의심(explore/runRoutes.ts)이 같이 쓴다.
 * `무엇` 은 서버 기록에 남길 이름이다. 녹화 번호는 부르는 쪽이 DB 에서 읽어 준다. 화면이 준 값을 넘기면 남의 녹화가 열린다
 */
export async function 녹화조각보내기(req: FastifyRequest, reply: FastifyReply, session: string, 조각: number, 무엇: string): Promise<FastifyReply> {
  const 팜 = 팜주소();
  if (팜 === undefined) return reply.code(503).send({ error: 'FARM_UNAVAILABLE', detail: 'Device VISION 주소가 설정되지 않았습니다' });
  // PC 는 작성 에이전트가 서버 계정 토큰으로 할당했다 — VISION 은 할당한 계정에게만 녹화를 준다
  const 토큰 = await 서버팜토큰();
  const 끊기 = new AbortController();
  const 타이머 = setTimeout(() => 끊기.abort(), 머리기다림ms);
  reply.raw.on('close', () => 끊기.abort());
  try {
    const 답 = await fetch(`${팜}/api/sessions/${encodeURIComponent(session)}/artifacts/video-${String(조각)}.mp4`, { headers: 팜머리(process.env, 토큰), signal: 끊기.signal });
    if (답.status === 404) return reply.code(404).send({ error: 'GONE', detail: 'Device VISION 에 이 녹화가 없습니다. 보관 기간(30일)이 지났을 수 있습니다' });
    if (!답.ok || 답.body === null) return reply.code(503).send({ error: 'FARM_UNAVAILABLE', detail: `Device VISION 이 녹화를 주지 않았습니다(${String(답.status)}). PC 가 꺼져 있을 수 있습니다` });
    const 몸통 = 답.body as unknown as 웹스트림<Uint8Array>;
    const 전체 = Number(답.headers.get('content-length') ?? Number.NaN);
    reply.header('content-type', 'video/mp4');
    // VISION 은 PC 녹화에 manifest 의 바이트 수를 실어 늘 길이가 온다. 안 오면 구간을 못 맞춰 전체를 준다
    if (!Number.isSafeInteger(전체)) return reply.send(Readable.fromWeb(몸통));
    // ponytail: VISION 이 Range 를 안 받아 앞부분을 읽고 버린다. 조각 하나(3분) 안이라 한 번 건너뛰는 데 최대 조각 하나만큼 PC 에서 읽는다. VISION 이 Range 를 받으면 그대로 넘긴다
    const 구간 = 구간읽기(req.headers.range, 전체);
    reply.header('accept-ranges', 'bytes');
    if (구간 === '범위밖') {
      await 몸통.cancel().catch(() => undefined);
      return reply.code(416).header('content-range', `bytes */${String(전체)}`).send();
    }
    if (구간 === null) return reply.header('content-length', String(전체)).send(Readable.fromWeb(몸통));
    const 길이 = 구간.끝 - 구간.시작 + 1;
    reply.code(206).header('content-range', `bytes ${String(구간.시작)}-${String(구간.끝)}/${String(전체)}`).header('content-length', String(길이));
    return reply.send(Readable.from(잘라보내기(몸통, 구간.시작, 길이)));
  } catch (err) {
    console.error(`[녹화 영상] ${무엇} 조각 ${String(조각)} 을 Device VISION 에서 받지 못했다: ${err instanceof Error ? err.message : String(err)}`);
    return reply.code(503).send({ error: 'FARM_UNAVAILABLE', detail: 'Device VISION 에 닿지 못했습니다' });
  } finally {
    clearTimeout(타이머);
  }
}

export async function 펀QA영상경로(app: FastifyInstance): Promise<void> {
  app.get<{ Params: { id: string }; Querystring: { service?: string; cell?: string; part?: string } }>('/authoring/requests/:id/funqa-video', async (req, reply) => {
    const 서비스 = await 서비스번호(req, reply);
    if (서비스 === null) return reply;
    const 번호 = /^\d{1,12}$/.test(req.params.id) ? Number(req.params.id) : null;
    const 조각 = /^[1-9]\d{0,3}$/.test(req.query.part ?? '') ? Number(req.query.part) : null;
    if (번호 === null || 조각 === null || (req.query.cell ?? '') === '') return reply.code(400).send({ error: 'INVALID_REQUEST', detail: req.url });
    // 녹화 번호는 리포트에서만 읽는다 — 화면이 주면 남의 VISION 녹화를 서버 토큰으로 꺼내 볼 수 있다
    const 녹화 = (await 측정리포트읽기(서비스, 번호, req.query.service ?? ''))?.report?.sim?.cells.find((c) => c.stage === req.query.cell)?.actual?.video;
    if (녹화 === undefined) return reply.code(404).send({ error: 'NOT_FOUND', detail: '이 칸에는 영상 위치가 없습니다' });
    return 녹화조각보내기(req, reply, 녹화.session, 조각, `fun QA 측정 ${String(번호)} ${req.query.cell ?? ''}`);
  });
}
