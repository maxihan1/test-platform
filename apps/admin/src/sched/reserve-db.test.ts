// 정기 실행 디바이스 예약을 실제 DB 와 가짜 Device VISION 으로 본다 — 저장 때 14일 예약 · 다른 예약이면 저장 안 함 · 수정 · 끄고 켜기 · 1분 점검 · 프로젝트 삭제 (DRS-F2-03)
import http from 'node:http';

import Fastify, { type FastifyInstance } from 'fastify';
import type { Pool } from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { 인증등록 } from '../auth/gate.js';
import { 해시 } from '../auth/password.js';
import authRoutes from '../auth/routes.js';
import { 세션등록 } from '../auth/session.js';

const 연결 = process.env.DATABASE_URL;

interface 받은예약 { id: string; serial: string; start: number; minutes: number; ticket: string; requestedBy?: string; purpose?: string }

describe.skipIf(연결 === undefined)('정기 실행 디바이스 예약', { timeout: 60_000 }, () => {
  let app: FastifyInstance;
  let pool: Pool;
  let 팜: http.Server;
  let 프로젝트 = 0;
  let 옮길프로젝트 = 0;
  let 앱 = 0;
  let 웹앱 = 0;
  let 호환성세트 = 0;
  let 쿠키 = '';
  const 옛팜 = process.env.DEVICE_FARM_URL;
  const 계정 = 'xkv-writer';

  // 가짜 Device VISION — 예약 · 취소 · 반납을 기억한다. 거절은 본문을 보고 정한다
  const 예약들 = new Map<string, 받은예약>();
  const 취소들: string[] = [];
  const 반납들: { serial: string; ticket: unknown }[] = [];
  let 거절: (b: 받은예약) => string | null = () => null;
  let 고장 = false;
  let 번호 = 0;

  const 부르기 = (method: 'GET' | 'POST' | 'PUT' | 'PATCH', url: string, payload?: object) =>
    app.inject({ method, url, headers: { cookie: 쿠키 }, ...(payload === undefined ? {} : { payload }) });
  const 기본 = (덧붙임: object = {}) => ({
    projectId: 프로젝트,
    name: 'XKV 매일',
    at: '03:00',
    tz: 'Asia/Seoul',
    days: [0, 1, 2, 3, 4, 5, 6],
    items: [{ kind: 'FN', service: 'XKV', tcIds: null }],
    envs: [{ service: 'XKV', env: 'qa' }],
    devices: ['XKV-D1'],
    reserveMinutes: 60,
    ...덧붙임,
  });
  const 줄들 = async (setId: number) =>
    (await pool.query<{ id: string; serial: string; state: string; vision_id: string | null; reason: string | null; starts_at: Date }>(
      'SELECT id, serial, state, vision_id, reason, starts_at FROM sched_reservation WHERE set_id = $1 ORDER BY planned_on, serial',
      [setId],
    )).rows;
  const 만들기 = async (몸: object) => {
    const res = await 부르기('POST', '/api/sched/sets', 몸);
    expect(res.statusCode, res.body).toBe(201);
    return (res.json() as { id: number }).id;
  };

  beforeAll(async () => {
    ({ pool } = await import('../db/index.js'));
    팜 = http.createServer((req, res) => {
      const 조각: Buffer[] = [];
      req.on('data', (c: Buffer) => 조각.push(c));
      req.on('end', () => {
        const 답 = (status: number, 몸?: unknown) => res.writeHead(status, { 'content-type': 'application/json' }).end(몸 === undefined ? '' : JSON.stringify(몸));
        if (고장) return 답(500, { error: 'x' });
        const body = (조각.length === 0 ? {} : JSON.parse(Buffer.concat(조각).toString('utf8'))) as Record<string, unknown>;
        const url = req.url ?? '';
        if (req.method === 'POST' && url === '/api/reservations') {
          번호 += 1;
          const r = { ...(body as unknown as 받은예약), id: `rsv-${번호}` };
          const 까닭 = 거절(r);
          if (까닭 !== null) return 답(409, { refused: 까닭 });
          예약들.set(r.id, r);
          const { ticket: _, ...밖 } = r;
          return 답(201, { reservation: 밖 });
        }
        const 취소 = /^\/api\/reservations\/(.+)$/.exec(url);
        if (req.method === 'DELETE' && 취소 !== null) {
          const id = decodeURIComponent(취소[1]!);
          취소들.push(id);
          return 예약들.delete(id) ? 답(204) : 답(404, { error: 'no such reservation' });
        }
        const 반납 = /^\/api\/devices\/([^/]+)\/hold$/.exec(url);
        if (req.method === 'DELETE' && 반납 !== null) {
          반납들.push({ serial: decodeURIComponent(반납[1]!), ticket: body.ticket });
          return 답(200, { value: { released: true } });
        }
        return 답(404, { error: 'x' });
      });
    });
    await new Promise<void>((r) => 팜.listen(0, '127.0.0.1', r));
    process.env.DEVICE_FARM_URL = `http://127.0.0.1:${(팜.address() as { port: number }).port}`;

    app = Fastify();
    세션등록(app, 'xkv-검사용-세션-열쇠-32글자를-넘긴다-넉넉히');
    인증등록(app);
    await app.register(authRoutes, { prefix: '/api' });
    await app.register((await import('./routes.js')).default, { prefix: '/api' });
    await app.ready();

    프로젝트 = Number((await pool.query<{ id: string }>("INSERT INTO project (name) VALUES ('XKV 프로젝트') RETURNING id")).rows[0]!.id);
    옮길프로젝트 = Number((await pool.query<{ id: string }>("INSERT INTO project (name) VALUES ('XKV 옮길 프로젝트') RETURNING id")).rows[0]!.id);
    const 서비스 = async (prefix: string, kind: string) =>
      Number(
        (await pool.query<{ id: string }>(
          `INSERT INTO service (prefix, name, color, tests_repo, tests_dir, project_id, kind) VALUES ($1, $1 || ' 앱', '#445566', '', $1, $2, $3) RETURNING id`,
          [prefix, 프로젝트, kind],
        )).rows[0]!.id,
      );
    앱 = await 서비스('XKV', 'APP');
    웹앱 = await 서비스('XKVW', 'SCREEN');
    await pool.query(`INSERT INTO service_env (service_id, env, base_url, is_prod) VALUES ($1, 'qa', 'https://qa.xkv', false), ($2, 'qa', 'https://qa.xkvw', false)`, [앱, 웹앱]);
    호환성세트 = Number(
      (await pool.query<{ id: string }>(
        `INSERT INTO compat_set (service_id, name, devices, created_by) VALUES ($1, 'XKV 폰', '[{"serial":"XKV-C1","model":"m","name":"n"}]', 'xkv') RETURNING id`,
        [앱],
      )).rows[0]!.id,
    );
    await pool.query(`INSERT INTO app_user (username, display_name, password_hash, role, is_approved, must_change_password) VALUES ($1, $1, $2, 'member', true, false)`, [
      계정, await 해시('열려라참깨'),
    ]);
    await pool.query(`INSERT INTO user_project (username, project_id, perm_cases, perm_runs, perm_authoring) VALUES ($1, $2, 'read', 'write', 'none')`, [계정, 프로젝트]);
    const res = await app.inject({ method: 'POST', url: '/api/auth/login', payload: { username: 계정, password: '열려라참깨' } });
    쿠키 = (res.headers['set-cookie'] as string).split(';')[0] ?? '';
  });

  beforeEach(async () => {
    await pool.query('DELETE FROM sched_set WHERE project_id = $1', [프로젝트]);
    예약들.clear();
    취소들.length = 0;
    반납들.length = 0;
    거절 = () => null;
    고장 = false;
  });

  afterAll(async () => {
    await pool.query('DELETE FROM sched_set WHERE project_id = ANY($1::bigint[])', [[프로젝트, 옮길프로젝트]]);
    await pool.query('DELETE FROM compat_set WHERE service_id = $1', [앱]);
    await pool.query('DELETE FROM service_env WHERE service_id = ANY($1::bigint[])', [[앱, 웹앱]]);
    await pool.query('DELETE FROM user_project WHERE username = $1', [계정]);
    await pool.query('DELETE FROM app_user WHERE username = $1', [계정]);
    await pool.query('DELETE FROM service WHERE id = ANY($1::bigint[])', [[앱, 웹앱]]); // 빈 프로젝트는 트리거가 지운다
    await pool.query('DELETE FROM project WHERE id = ANY($1::bigint[])', [[프로젝트, 옮길프로젝트]]);
    await app.close();
    await new Promise<void>((r) => 팜.close(() => r()));
    if (옛팜 === undefined) delete process.env.DEVICE_FARM_URL;
    else process.env.DEVICE_FARM_URL = 옛팜;
  });

  it('저장하면 14일 안의 날마다 디바이스마다 번호표 · 세트 이름 · 정기 실행 표시로 예약하고 세트줄에 OK 로 보인다', async () => {
    const id = await 만들기(기본());
    const 표 = await 줄들(id);
    expect(표.length).toBeGreaterThanOrEqual(13);
    expect(표.every((r) => r.state === 'OK' && r.serial === 'XKV-D1')).toBe(true);
    expect(예약들.size).toBe(표.length);
    const 첫 = [...예약들.values()].find((r) => r.id === 표[0]!.vision_id)!;
    expect(첫).toMatchObject({ serial: 'XKV-D1', minutes: 60, ticket: `sched-${표[0]!.id}`, requestedBy: 'XKV 매일', purpose: 'scheduled' });
    expect(첫.start).toBe(표[0]!.starts_at.getTime());
    expect(첫.start).toBeGreaterThan(Date.now());
    const 세트 = (await 부르기('GET', `/api/sched/sets/${id}`)).json() as Record<string, unknown>;
    expect(세트).toMatchObject({ devices: ['XKV-D1'], reserveMinutes: 60, reserve: { state: 'OK', failed: [] } });
  });

  it('디바이스를 쓰는 줄이 있는데 디바이스 · 완료 시각이 없거나, 웹만 담았는데 보내거나, 시각이 정시 · 30분이 아니면 400 이다', async () => {
    const 거절말 = async (몸: object) => {
      const res = await 부르기('POST', '/api/sched/sets', 몸);
      expect(res.statusCode, res.body).toBe(400);
      return (res.json() as { detail: string }).detail;
    };
    expect(await 거절말({ ...기본(), devices: undefined, reserveMinutes: undefined })).toMatch(/^devices: 디바이스를 쓰는 테스트가 있어/);
    expect(await 거절말(기본({ items: [{ kind: 'FN', service: 'XKVW', tcIds: null }], envs: [{ service: 'XKVW', env: 'qa' }] }))).toMatch(/^devices: 디바이스를 쓰는 테스트가 없어/);
    expect(await 거절말(기본({ at: '03:10' }))).toMatch(/^at: /);
    expect(await 거절말(기본({ reserveMinutes: 45 }))).toMatch(/^reserveMinutes: /);
    const 많은 = Array.from({ length: 20 }, (_, i) => `XKV-M${i}`);
    expect(await 거절말(기본({ devices: 많은, items: [{ kind: 'FN', service: 'XKV', tcIds: null }, { kind: 'COMPAT', compatSetId: 호환성세트 }] }))).toMatch(/20대까지/);
    expect(예약들.size).toBe(0);
  });

  it('웹 줄만 담은 세트는 예약하지 않고 세트줄 reserve 가 null 이다', async () => {
    const id = await 만들기(기본({ items: [{ kind: 'FN', service: 'XKVW', tcIds: null }], envs: [{ service: 'XKVW', env: 'qa' }], devices: undefined, reserveMinutes: undefined }));
    expect(예약들.size).toBe(0);
    expect(((await 부르기('GET', `/api/sched/sets/${id}`)).json() as { reserve: unknown }).reserve).toBeNull();
  });

  it('하루라도 다른 예약과 맞물리면 아무것도 저장 · 예약하지 않고 400 DEVICE_RESERVED 와 그 구간을 준다', async () => {
    let 몇째 = 0;
    거절 = () => ((몇째 += 1) === 3 ? 'kim 의 예약 12/07 03:00~04:00 과 겹칩니다' : null);
    const res = await 부르기('POST', '/api/sched/sets', 기본());
    expect(res.statusCode, res.body).toBe(400);
    const 몸 = res.json() as { detail: string; conflicts: { serial: string; from: string; to: string }[] };
    expect(몸.detail).toBe('DEVICE_RESERVED');
    expect(몸.conflicts).toHaveLength(1);
    expect(몸.conflicts[0]!.serial).toBe('XKV-D1');
    expect(Date.parse(몸.conflicts[0]!.to) - Date.parse(몸.conflicts[0]!.from)).toBe(60 * 60_000);
    expect(예약들.size).toBe(0);
    expect((await pool.query('SELECT 1 FROM sched_set WHERE project_id = $1', [프로젝트])).rowCount).toBe(0);
  });

  it('Device VISION 에 닿지 못하면 저장하지 않고 502 FARM_UNREACHABLE 이다', async () => {
    고장 = true;
    const res = await 부르기('POST', '/api/sched/sets', 기본());
    expect(res.statusCode).toBe(502);
    expect(res.json()).toEqual({ error: 'FARM_UNREACHABLE' });
    expect((await pool.query('SELECT 1 FROM sched_set WHERE project_id = $1', [프로젝트])).rowCount).toBe(0);
  });

  it('시각을 수정하면 옛 예약을 취소하고 같은 번호표로 새 시각을 예약한다. 이름만 수정하면 예약은 그대로다', async () => {
    const id = await 만들기(기본());
    const 옛 = await 줄들(id);
    const { projectId: _p, tz: _t, ...몸 } = 기본();
    expect((await 부르기('PUT', `/api/sched/sets/${id}`, { ...몸, name: 'XKV 매일 이름만' })).statusCode).toBe(200);
    expect(취소들).toHaveLength(0);
    expect((await 부르기('PUT', `/api/sched/sets/${id}`, { ...몸, name: 'XKV 매일 이름만', at: '05:30' })).statusCode).toBe(200);
    const 새 = await 줄들(id);
    expect(취소들.sort()).toEqual(옛.map((r) => r.vision_id!).sort());
    expect(새.filter((r) => r.state === 'OK').every((r) => 예약들.get(r.vision_id!)?.ticket === `sched-${r.id}`)).toBe(true);
    expect(새.filter((r) => r.state === 'OK').every((r) => 예약들.get(r.vision_id!)?.requestedBy === 'XKV 매일 이름만')).toBe(true);
    expect([...예약들.values()].every((r) => new Date(r.start).toISOString().endsWith('20:30:00.000Z'))).toBe(true);
  });

  it('디바이스를 바꿨다가 새 디바이스가 하루 막히면 세트는 그대로이고 먼저 취소한 옛 예약을 다시 예약한다', async () => {
    const id = await 만들기(기본({ devices: ['XKV-D1', 'XKV-D2'] }));
    const { projectId: _p, tz: _t, ...몸 } = 기본();
    거절 = (b) => (b.serial === 'XKV-D3' ? 'lee 의 예약 과 겹칩니다' : null);
    const res = await 부르기('PUT', `/api/sched/sets/${id}`, { ...몸, devices: ['XKV-D1', 'XKV-D3'] });
    expect(res.statusCode).toBe(400);
    expect((res.json() as { detail: string }).detail).toBe('DEVICE_RESERVED');
    const 세트 = (await 부르기('GET', `/api/sched/sets/${id}`)).json() as { devices: string[] };
    expect(세트.devices).toEqual(['XKV-D1', 'XKV-D2']);
    const 표 = await 줄들(id);
    expect(표.every((r) => r.state === 'OK' && 예약들.has(r.vision_id!))).toBe(true);
    expect([...예약들.values()].some((r) => r.serial === 'XKV-D3')).toBe(false);
  });

  it('끄면 앞으로의 예약을 모두 취소하고, 켜면 다시 예약한다. 켤 때 다른 예약이 있으면 켜지 않는다', async () => {
    const id = await 만들기(기본());
    expect((await 부르기('PATCH', `/api/sched/sets/${id}`, { isOn: false })).statusCode).toBe(200);
    expect(예약들.size).toBe(0);
    expect((await 줄들(id)).every((r) => r.state === 'CANCELLED')).toBe(true);
    거절 = () => 'kim 의 예약 과 겹칩니다';
    const 막힘 = await 부르기('PATCH', `/api/sched/sets/${id}`, { isOn: true });
    expect(막힘.statusCode).toBe(400);
    expect((막힘.json() as { detail: string }).detail).toBe('DEVICE_RESERVED');
    expect(((await 부르기('GET', `/api/sched/sets/${id}`)).json() as { isOn: boolean }).isOn).toBe(false);
    거절 = () => null;
    expect((await 부르기('PATCH', `/api/sched/sets/${id}`, { isOn: true })).statusCode).toBe(200);
    const 표 = await 줄들(id);
    expect(표.every((r) => r.state === 'OK')).toBe(true);
    expect(예약들.size).toBe(표.length);
  });

  it('1분 점검은 비어 있는 날을 이어서 예약하고, 거절되면 FAILED 로 남겨 세트줄에 보이고, 10분 뒤 다시 해 본다', async () => {
    const { 예약점검 } = await import('./reserve.js');
    const id = await 만들기(기본());
    const 끝날 = (await 줄들(id)).at(-1)!;
    await pool.query('DELETE FROM sched_reservation WHERE id = $1', [끝날.id]);
    거절 = () => 'park 의 예약 과 겹칩니다';
    await 예약점검(() => undefined);
    const 실패 = (await 줄들(id)).filter((r) => r.state === 'FAILED');
    expect(실패).toHaveLength(1);
    expect(실패[0]!.reason).toBe('park 의 예약 과 겹칩니다');
    const 세트 = (await 부르기('GET', `/api/sched/sets/${id}`)).json() as { reserve: { state: string; failed: { on: string; reason: string }[] } };
    expect(세트.reserve.state).toBe('FAILED');
    expect(세트.reserve.failed).toEqual([{ on: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/) as string, reason: 'park 의 예약 과 겹칩니다' }]);

    거절 = () => null;
    await 예약점검(() => undefined);
    expect((await 줄들(id)).filter((r) => r.state === 'FAILED')).toHaveLength(1);
    await pool.query("UPDATE sched_reservation SET tried_at = now() - interval '11 minutes' WHERE set_id = $1", [id]);
    await 예약점검(() => undefined);
    expect((await 줄들(id)).every((r) => r.state === 'OK')).toBe(true);
  });

  it('호환성 줄의 호환성 세트 디바이스도 같이 예약하고, 호환성 세트 디바이스를 바꾸면 1분 점검이 따라간다', async () => {
    const { 예약점검 } = await import('./reserve.js');
    const id = await 만들기(기본({ items: [{ kind: 'FN', service: 'XKV', tcIds: null }, { kind: 'COMPAT', compatSetId: 호환성세트 }] }));
    expect(new Set((await 줄들(id)).map((r) => r.serial))).toEqual(new Set(['XKV-D1', 'XKV-C1']));
    await pool.query(`UPDATE compat_set SET devices = '[{"serial":"XKV-C2","model":"m","name":"n"}]' WHERE id = $1`, [호환성세트]);
    try {
      await 예약점검(() => undefined);
      const 표 = await 줄들(id);
      expect(new Set(표.filter((r) => r.state === 'OK').map((r) => r.serial))).toEqual(new Set(['XKV-D1', 'XKV-C2']));
      expect(표.filter((r) => r.serial === 'XKV-C1').every((r) => r.state === 'CANCELLED')).toBe(true);
    } finally {
      await pool.query(`UPDATE compat_set SET devices = '[{"serial":"XKV-C1","model":"m","name":"n"}]' WHERE id = $1`, [호환성세트]);
    }
  });

  it('빈 프로젝트를 지우기 전에 그 프로젝트 세트의 앞으로의 예약을 취소하고 시작한 예약은 번호표로 반납한다', async () => {
    const { 프로젝트예약풀기 } = await import('./reserve.js');
    const id = await 만들기(기본());
    const 표 = await 줄들(id);
    // 첫날 예약이 이미 시작한 것으로 친다
    await pool.query("UPDATE sched_reservation SET starts_at = now() - interval '10 minutes' WHERE id = $1", [표[0]!.id]);
    await pool.query('UPDATE service SET project_id = $2 WHERE project_id = $1', [프로젝트, 옮길프로젝트]);
    try {
      await 프로젝트예약풀기(pool, 프로젝트, () => undefined);
    } finally {
      await pool.query('UPDATE service SET project_id = $1 WHERE project_id = $2', [프로젝트, 옮길프로젝트]);
    }
    expect(반납들).toEqual([{ serial: 'XKV-D1', ticket: `sched-${표[0]!.id}` }]);
    expect(취소들.sort()).toEqual(표.slice(1).map((r) => r.vision_id!).sort());
  });
});
