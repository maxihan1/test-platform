// 알림 통로의 디바이스 예약 실패 줄 reserveFails — 세트 · 날짜마다 한 줄 · 켜진 세트만 · 시작이 안 지난 날만 · 실행 read 가 있는 프로젝트만 (DRS-F2-05)
import Fastify, { type FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { 서비스권한 } from '../auth/permissions.js';
import notificationRoutes from './routes.js';
import type { 예약실패줄 } from './schedReserve.js';

const 연결 = process.env.DATABASE_URL;

describe.skipIf(연결 === undefined)('알림 통로 reserveFails', { timeout: 60_000 }, () => {
  let app: FastifyInstance;
  let 프로젝트 = 0;
  let 다른프로젝트 = 0;
  let 배정: { projectId: number; permissions: 서비스권한 }[] = [];

  const q = async <T extends object>(sql: string, 값: unknown[] = []) => {
    const { pool } = await import('../db/index.js');
    return pool.query<T & Record<string, unknown>>(sql, 값);
  };
  const 세트 = async (project: number, 이름: string, at: string, isOn = true) =>
    Number(
      (await q<{ id: string }>(
        `INSERT INTO sched_set (project_id, name, at, tz, days, created_by, device_serials, reserve_minutes, is_on) VALUES ($1, $2, $3, 'Asia/Seoul', '{0,1,2,3,4,5,6}', 'xnq', '{XNQ-D1}', 60, $4) RETURNING id`,
        [project, 이름, at, isOn],
      )).rows[0]!.id,
    );
  /** 서울 기준 며칠 뒤 날짜 (음수면 지난 날) */
  const 서울날 = (며칠: number) => new Date(Date.now() + 며칠 * 86_400_000 + 9 * 3_600_000).toISOString().slice(0, 10);
  /** 시작은 그날 서울 12:00 이다. 시작 식을 주면 그 시각이다 */
  const 줄 = (setId: number, 날: string, serial: string, state: string, reason: string | null, 시작 = "($2::date + time '12:00') AT TIME ZONE 'Asia/Seoul'") =>
    q(`INSERT INTO sched_reservation (set_id, planned_on, serial, starts_at, minutes, state, reason) VALUES ($1, $2, $3, ${시작}, 60, $4, $5)`, [setId, 날, serial, state, reason]);
  const 알림 = async () => (await app.inject({ method: 'GET', url: '/api/notifications' })).json<{ reserveFails: 예약실패줄[] }>().reserveFails;
  const 읽기 = (projectId: number): { projectId: number; permissions: 서비스권한 } => ({ projectId, permissions: { cases: 'none', runs: 'read', authoring: 'none' } });

  beforeAll(async () => {
    프로젝트 = Number((await q<{ id: string }>("INSERT INTO project (name) VALUES ('XNQ 프로젝트') RETURNING id")).rows[0]!.id);
    다른프로젝트 = Number((await q<{ id: string }>("INSERT INTO project (name) VALUES ('XNQ 다른 프로젝트') RETURNING id")).rows[0]!.id);
    app = Fastify();
    app.decorateRequest('user', null);
    app.addHook('preHandler', async (req) => {
      req.user = {
        username: 'xnq',
        displayName: 'XNQ 검사',
        role: 'member' as const,
        dashboard: 'read' as const,
        mustChangePassword: false,
        services: 배정.map((b, i) => ({ id: -1 - i, prefix: `XNQ${i}`, name: 'XNQ', color: '#3A5FCD', envs: [], testsDir: 'xnq', ...b })) as never,
      };
    });
    await app.register(notificationRoutes, { prefix: '/api' });
    await app.ready();
  });

  afterAll(async () => {
    await q('DELETE FROM project WHERE id = ANY($1::bigint[])', [[프로젝트, 다른프로젝트]]);
    await app.close();
  });

  it('세트 · 날짜마다 한 줄로 묶고 날짜 빠른 것 먼저, 첫 줄의 거절 문장을 싣는다. 시작이 지난 날 · 꺼진 세트 · 다시 예약된 줄은 뺀다', async () => {
    const 아침 = await 세트(프로젝트, 'XNQ 아침', '03:00');
    const 낮 = await 세트(프로젝트, 'XNQ 낮', '12:30');
    const 꺼짐 = await 세트(프로젝트, 'XNQ 꺼짐', '05:00', false);
    await 줄(낮, 서울날(1), 'XNQ-B', 'FAILED', 'park 의 예약 과 겹칩니다');
    await 줄(낮, 서울날(1), 'XNQ-A', 'FAILED', 'kim 의 예약 과 겹칩니다');
    await 줄(아침, 서울날(3), 'XNQ-A', 'FAILED', 'lee 의 예약 과 겹칩니다');
    await 줄(아침, 서울날(2), 'XNQ-A', 'OK', null);
    await 줄(아침, 서울날(4), 'XNQ-A', 'CANCELLED', null);
    await 줄(아침, 서울날(-1), 'XNQ-A', 'FAILED', '어제 것');
    await 줄(아침, 서울날(0), 'XNQ-B', 'FAILED', '오늘 이미 시작', "now() - interval '1 hour'");
    await 줄(꺼짐, 서울날(1), 'XNQ-A', 'FAILED', '꺼진 세트');
    배정 = [읽기(프로젝트), 읽기(프로젝트)];
    expect(await 알림()).toEqual([
      { kind: 'sched_reserve', projectId: 프로젝트, projectName: 'XNQ 프로젝트', setId: 낮, setName: 'XNQ 낮', plannedOn: 서울날(1), at: '12:30', serials: ['XNQ-A', 'XNQ-B'], reason: 'kim 의 예약 과 겹칩니다' },
      { kind: 'sched_reserve', projectId: 프로젝트, projectName: 'XNQ 프로젝트', setId: 아침, setName: 'XNQ 아침', plannedOn: 서울날(3), at: '03:00', serials: ['XNQ-A'], reason: 'lee 의 예약 과 겹칩니다' },
    ]);
  });

  it('그 프로젝트에 실행 read 가 없으면 싣지 않는다', async () => {
    const 남의 = await 세트(다른프로젝트, 'XNQ 남의 세트', '04:00');
    await 줄(남의, 서울날(1), 'XNQ-A', 'FAILED', '남의 것');
    배정 = [{ projectId: 프로젝트, permissions: { cases: 'write', runs: 'none', authoring: 'write' } }];
    expect(await 알림()).toEqual([]);
    배정 = [읽기(프로젝트)];
    expect((await 알림()).map((x) => x.setName)).not.toContain('XNQ 남의 세트');
    배정 = [읽기(다른프로젝트)];
    expect((await 알림()).map((x) => x.setName)).toEqual(['XNQ 남의 세트']);
  });
});
