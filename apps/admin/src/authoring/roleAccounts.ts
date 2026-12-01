// 작성 AI 가 대상 서비스에 가입해 만든 계정을 그 대상 서버 줄의 역할 계정 "일반 회원 N" 으로 더하는 통로 (도메인/작성 §7 role-accounts · §3.6 "AI 가 계정을 만들고 등록한다")

import { 기본역할, type 역할계정 } from '@platform/kit/accounts';
import type { FastifyInstance } from 'fastify';

import { 문서설정읽기 } from '../apidoc/store.js';
import { 도는집은요청 } from '../prd/agentRoutes.js';
import { 역할계정읽기 } from '../settings/envs.js';
import { 역할최대개수 } from '../settings/roles.js';

import { 폰앱인가 } from './reverse.js';
import { db } from './store.js';

type 보낸계정 = { loginId: string; password: string };
type 더한것 = { role: string; loginId: string };
type 건너뛴것 = { loginId: string; reason: 'SAME_ID' | 'LIMIT' };

/** scripts/authoring-roles.ts 동시계정번호 와 같은 규칙이다. 에이전트가 이 규칙으로 나눠 돌릴 계정을 찾으므로 어긋나면 등록한 계정을 못 쓴다 */
function 회원번호(역할: string): number | null {
  const 번호 = Number(/^\s*일반\s*회원\s*(\d{1,2})\s*$/.exec(역할)?.[1] ?? NaN);
  return 번호 >= 2 ? 번호 : null;
}

function 계정들검사(값: unknown): 보낸계정[] | null {
  if (!Array.isArray(값) || 값.length === 0 || 값.length > 역할최대개수) return null;
  const 목록: 보낸계정[] = [];
  for (const a of 값) {
    if (typeof a !== 'object' || a === null) return null;
    const { loginId, password } = a as Record<string, unknown>;
    if (typeof loginId !== 'string' || typeof password !== 'string' || loginId.trim() === '' || password.trim() === '') return null;
    목록.push({ loginId, password });
  }
  return 목록;
}

/**
 * 비어 있는 가장 작은 번호부터 하나씩 더한다. 띄어쓰기만 다른 이름도 같은 번호로 본다. 에이전트가 둘을 같은 자리로 읽는다.
 * 아이디가 겹치면 안 더한다. 같은 계정이 두 디바이스에서 접속하면 나눠 돌리기가 서로를 로그아웃시킨다
 */
function 회원더하기(
  줄계정: string | null,
  있던: 역할계정[],
  보낸: 보낸계정[],
): { 역할들: 역할계정[]; added: 더한것[]; skipped: 건너뛴것[] } {
  const 역할들 = [...있던];
  const 쓴번호 = new Set(있던.map((a) => 회원번호(a.role)));
  const 본아이디 = new Set([줄계정, ...있던.map((a) => a.loginId)]);
  const added: 더한것[] = [];
  const skipped: 건너뛴것[] = [];
  let 번호 = 2;
  for (const { loginId, password } of 보낸) {
    if (본아이디.has(loginId)) {
      skipped.push({ loginId, reason: 'SAME_ID' });
      continue;
    }
    본아이디.add(loginId);
    if (역할들.length >= 역할최대개수) {
      skipped.push({ loginId, reason: 'LIMIT' });
      continue;
    }
    while (쓴번호.has(번호)) 번호 += 1;
    쓴번호.add(번호);
    const role = `${기본역할} ${String(번호)}`;
    역할들.push({ role, loginId, loginPassword: password });
    added.push({ role, loginId });
  }
  return { 역할들, added, skipped };
}

/** 동시에 온 두 요청이 같은 번호를 쓰지 않게 줄을 잠그고 읽은 뒤 쓴다. 줄이 없거나 실서비스 줄이면 null */
async function 줄에더하기(서비스: number, env: string, 보낸: 보낸계정[]): Promise<{ added: 더한것[]; skipped: 건너뛴것[] } | null> {
  const 손 = await (await db()).connect();
  try {
    await 손.query('BEGIN');
    const r = await 손.query<{ login_id: string | null; is_prod: boolean; role_accounts: unknown }>(
      'SELECT login_id, is_prod, role_accounts FROM service_env WHERE service_id = $1 AND env = $2 FOR UPDATE',
      [서비스, env],
    );
    const 줄 = r.rows[0];
    if (줄 === undefined || 줄.is_prod) {
      await 손.query('ROLLBACK');
      return null;
    }
    const { 역할들, added, skipped } = 회원더하기(줄.login_id, 역할계정읽기(줄.role_accounts), 보낸);
    if (added.length > 0) {
      await 손.query('UPDATE service_env SET role_accounts = $3 WHERE service_id = $1 AND env = $2', [서비스, env, JSON.stringify(역할들)]);
    }
    await 손.query('COMMIT');
    return { added, skipped };
  } catch (e) {
    await 손.query('ROLLBACK');
    throw e;
  } finally {
    손.release();
  }
}

export default async function roleAccountRoutes(app: FastifyInstance): Promise<void> {
  app.post<{ Params: { id: string }; Body: { env?: unknown; accounts?: unknown } | null }>('/authoring/requests/:id/role-accounts', async (req, reply) => {
    const 행 = await 도는집은요청(req, reply);
    if (행 === null) return reply;
    // 웹 · API 는 디바이스를 나눠 돌리지 않는다. 만든 계정을 쓸 곳이 없다
    if (!폰앱인가((await 문서설정읽기(행.serviceId))?.kind)) return reply.code(400).send({ error: 'NOT_APP_SERVICE' });
    const 보낸 = 계정들검사(req.body?.accounts);
    if (보낸 === null) return reply.code(400).send({ error: 'BAD_ACCOUNTS' });
    const env = req.body?.env;
    const 결과 = typeof env === 'string' ? await 줄에더하기(행.serviceId, env, 보낸) : null;
    if (결과 === null) return reply.code(400).send({ error: 'BAD_ENV' });
    return 결과;
  });
}
