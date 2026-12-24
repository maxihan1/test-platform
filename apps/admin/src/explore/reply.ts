// 탐색 통로 두 파일(routes.ts · runRoutes.ts)이 같이 쓰는 거절 응답과 `?service=` 읽기 (도메인/탐색적테스트 §7 "공통 오류")

import type { FastifyReply } from 'fastify';

import { 풀 } from '../perf/store.js';

export const 잘못 = (reply: FastifyReply, detail: string) => reply.code(400).send({ error: 'INVALID_REQUEST', detail });
export const 거절 = (reply: FastifyReply, error: string) => reply.code(error === 'NOT_FOUND' ? 404 : 409).send({ error });

export type 질의 = { Querystring: { service?: unknown } };
export type 번호 = { Params: { id: string } };

/** `?service=` 의 애플리케이션 번호. 못 쓰는 것이면 응답을 보내고 null */
export async function 애플리케이션(값: unknown, reply: FastifyReply): Promise<number | null> {
  if (typeof 값 !== 'string' || 값 === '') {
    await 잘못(reply, 'service 가 없습니다');
    return null;
  }
  const r = await (await 풀()).query<{ id: string; ok: boolean }>(`SELECT id, kind = 'GAME' AND game_platform = 'windows' AS ok FROM service WHERE prefix = $1`, [값]);
  const 줄 = r.rows[0];
  if (줄?.ok === true) return Number(줄.id);
  await (줄 === undefined ? 거절(reply, 'NOT_FOUND') : reply.code(400).send({ error: 'NOT_SUPPORTED' }));
  return null;
}
