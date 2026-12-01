// 실행 창의 멀티 디바이스 대수 범위 — 선택한 케이스의 계획 칸으로 묶음만 센다. 실행을 만들지 않는다 (도메인/실행 §7 POST /api/runs/device-range · §3.2 "멀티 디바이스 실행")
// 권한은 문(auth/routeTable.ts · gate.ts 본문 갈래)이 POST /api/runs 와 같게 본다. routes.ts 가 300줄에 닿아 여기 둔다

import type { FastifyInstance } from 'fastify';
import { z } from 'zod';

import { 호환성디바이스목록 } from '../compat/devices.js';

import { 계정목록들, 나누기, 줄정보들, 최대대수 } from './multiDevice.js';
import { 케이스를읽는다, 프로시저로펼친다 } from './runExec.js';
import { 대상서버계정 } from './savedInput.js';
import { prefixOf } from './store.js';

const 본문 = z.object({ env: z.string().min(1), items: z.array(z.object({ tcId: z.string().min(1) })).min(1) });

export interface 대수범위 {
  min: number;
  max: number;
  groups: number;
  multiDevice: boolean;
}

/** max 는 Device VISION 디바이스 수와 묶음 수 가운데 작은 수이되 min 보다 작지 않다. 목록을 못 읽으면(null) 묶음 수로 정한다 */
export const 범위로 = (묶음수: number, 멀티: boolean, 디바이스수: number | null): 대수범위 => {
  const min = 멀티 ? 2 : 1;
  return { min, max: Math.min(최대대수, Math.max(min, Math.min(디바이스수 ?? 묶음수, 묶음수))), groups: 묶음수, multiDevice: 멀티 };
};

export function 디바이스범위통로(app: FastifyInstance, 디바이스수: () => Promise<number | null> = async () => (await 호환성디바이스목록())?.length ?? null): void {
  app.post('/runs/device-range', async (req, reply) => {
    const parsed = 본문.safeParse(req.body);
    if (!parsed.success) return reply.code(400).send({ error: 'INVALID_REQUEST', detail: parsed.error.message });
    const { env, items } = parsed.data;
    // 한 실행은 한 애플리케이션이다 — POST /api/runs 와 같은 거절 (SPEC §7)
    const 접두사들 = [...new Set(items.map((i) => prefixOf(i.tcId)))];
    if (접두사들.length > 1) return reply.code(400).send({ error: 'MIXED_SERVICE', detail: 접두사들.join(', ') });

    const { pool } = await import('../db/index.js');
    const 서비스 = (await pool.query<{ id: string }>('SELECT id FROM service WHERE prefix = $1 AND is_active', [접두사들[0]])).rows[0];
    if (서비스 === undefined) return reply.code(403).send({ error: 'SERVICE_FORBIDDEN', detail: 접두사들[0] });
    // 대상 서버 줄이 없으면 계정 0개로 묶음을 세게 된다 — POST /api/runs 와 같은 400 이다
    const 줄 = await pool.query('SELECT 1 FROM service_env WHERE service_id = $1 AND env = $2 AND base_url IS NOT NULL', [서비스.id, env]);
    if (줄.rowCount === 0) return reply.code(400).send({ error: 'ENV_NOT_FOUND', detail: `${접두사들[0]!} 애플리케이션에 ${env} 대상 서버가 없다` });
    const cases = await 케이스를읽는다(pool, items.map((i) => i.tcId));
    const 없는 = items.filter((i) => !cases.has(i.tcId)).map((i) => i.tcId);
    if (없는.length > 0) return reply.code(404).send({ error: 'CASE_NOT_FOUND', detail: 없는.join(', ') });

    // 프로시저 안 케이스는 그 프로시저의 케이스 전부로 센다 — 실행도 그렇게 펼친다. android 를 선언한 케이스만 디바이스에서 돈다
    const 폰 = items.filter((i) => cases.get(i.tcId)!.platforms.includes('android')).map((i) => ({ tcId: i.tcId, platforms: ['android' as const], params: {}, expected: {} }));
    if (폰.length === 0) return 범위로(0, false, 1);
    const 펼친 = await 프로시저로펼친다(pool, 폰, cases);
    const 줄들 = 줄정보들(펼친.map((i) => cases.get(i.tcId)!));
    const 나눈 = 나누기(줄들, 계정목록들(await 대상서버계정(pool, Number(서비스.id), env)).length);
    return 범위로(나눈.묶음수, 줄들.some((z) => z.멀티), await 디바이스수());
  });
}
