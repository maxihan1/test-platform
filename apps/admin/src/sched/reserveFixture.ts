// 정기 실행 디바이스 예약 DB 테스트의 공통 준비 — 가짜 Device VISION(예약 · 취소 · 연장 · 반납) · 프로젝트 · 앱 · 웹 애플리케이션 · 호환성 세트 · 계정 (reserve-db · reserve-check-db · reserve-run-db 테스트)
import http from 'node:http';

import Fastify, { type FastifyInstance } from 'fastify';
import type { Pool } from 'pg';

import { 인증등록 } from '../auth/gate.js';
import { 해시 } from '../auth/password.js';
import authRoutes from '../auth/routes.js';
import { 세션등록 } from '../auth/session.js';

export interface 받은예약 { id: string; serial: string; start: number; minutes: number; ticket: string; requestedBy?: string; purpose?: string }

/** 접두사 하나로 그 파일만의 fixture 를 만든다 — 앱은 <접두사>, 웹은 <접두사>W, 디바이스는 <접두사>-D1 형태다 */
export function 예약차림(접두사: string) {
  const 계정 = `${접두사.toLowerCase()}-writer`;
  const 팜상태 = {
    예약들: new Map<string, 받은예약>(),
    취소들: [] as string[],
    반납들: [] as { serial: string; ticket: unknown }[],
    연장들: [] as { serial: string; ticket: unknown }[],
    /** 예약 본문을 보고 거절 문장을 정한다. null 이면 받는다 */
    거절: (_b: 받은예약): string | null => null,
    /** 이 번호의 디바이스는 VISION 이 모른다(404) */
    없는: new Set<string>(),
    /** 이 예약은 이미 시작해 취소를 받지 않는다(409) */
    시작한: new Set<string>(),
    고장: false,
    /** GET /api/reservations 가 주는 예약 목록 — 형태를 틀리게 넣어 보는 시험도 있어 unknown 이다 */
    목록: [] as unknown[],
    조회들: [] as string[],
  };
  const 차림 = {
    계정,
    app: undefined as unknown as FastifyInstance,
    pool: undefined as unknown as Pool,
    팜: undefined as unknown as http.Server,
    프로젝트: 0,
    옮길프로젝트: 0,
    앱: 0,
    웹앱: 0,
    호환성세트: 0,
    쿠키: '',
    옛팜: process.env.DEVICE_FARM_URL,
  };
  let 번호 = 0;

  const 부르기 = (method: 'GET' | 'POST' | 'PUT' | 'PATCH', url: string, payload?: object) =>
    차림.app.inject({ method, url, headers: { cookie: 차림.쿠키 }, ...(payload === undefined ? {} : { payload }) });
  const 기본 = (덧붙임: object = {}) => ({
    projectId: 차림.프로젝트,
    name: `${접두사} 매일`,
    at: '03:00',
    tz: 'Asia/Seoul',
    days: [0, 1, 2, 3, 4, 5, 6],
    items: [{ kind: 'FN', service: 접두사, tcIds: null }],
    envs: [{ service: 접두사, env: 'qa' }],
    devices: [`${접두사}-D1`],
    reserveMinutes: 60,
    ...덧붙임,
  });
  const 줄들 = async (setId: number) =>
    (await 차림.pool.query<{ id: string; serial: string; state: string; vision_id: string | null; reason: string | null; starts_at: Date; planned_on: string }>(
      "SELECT id, serial, state, vision_id, reason, starts_at, to_char(planned_on, 'YYYY-MM-DD') AS planned_on FROM sched_reservation WHERE set_id = $1 ORDER BY planned_on, serial",
      [setId],
    )).rows;
  const 만들기 = async (몸: object) => {
    const res = await 부르기('POST', '/api/sched/sets', 몸);
    if (res.statusCode !== 201) throw new Error(`세트를 만들지 못했다: ${res.statusCode} ${res.body}`);
    return (res.json() as { id: number }).id;
  };

  function 가짜팜(req: http.IncomingMessage, res: http.ServerResponse, 글: string) {
    // 실제 Device VISION 은 JSON 응답을 모두 { value } 안에 담는다(Devicefarm integration-appium 의 reply)
    const 답 = (status: number, 몸?: unknown) => res.writeHead(status, { 'content-type': 'application/json' }).end(몸 === undefined ? '' : JSON.stringify({ value: 몸 }));
    if (팜상태.고장) return 답(500, { error: 'x' });
    if (req.method === 'GET' && (req.url ?? '').startsWith('/api/reservations')) {
      팜상태.조회들.push(req.url ?? '');
      return 답(200, { now: Date.now(), reservations: 팜상태.목록 });
    }
    const body = (글 === '' ? {} : JSON.parse(글)) as Record<string, unknown>;
    const url = req.url ?? '';
    if (req.method === 'POST' && url === '/api/reservations') {
      번호 += 1;
      const r = { ...(body as unknown as 받은예약), id: `rsv-${접두사}-${번호}` };
      if (팜상태.없는.has(r.serial)) return 답(404, { error: 'no such device' });
      const 이유 = 팜상태.거절(r);
      if (이유 !== null) return 답(409, { refused: 이유 });
      팜상태.예약들.set(r.id, r);
      const { ticket: _, ...밖 } = r;
      return 답(201, { reservation: 밖 });
    }
    const 취소 = /^\/api\/reservations\/(.+)$/.exec(url);
    if (req.method === 'DELETE' && 취소 !== null) {
      const id = decodeURIComponent(취소[1]!);
      if (팜상태.시작한.has(id)) return 답(409, { refused: '이미 시작한 예약입니다. [반납] 버튼으로 종료하세요' });
      팜상태.취소들.push(id);
      return 팜상태.예약들.delete(id) ? 답(204) : 답(404, { error: 'no such reservation' });
    }
    const 연장 = /^\/api\/devices\/([^/]+)\/hold\/extend$/.exec(url);
    if (req.method === 'POST' && 연장 !== null) {
      팜상태.연장들.push({ serial: decodeURIComponent(연장[1]!), ticket: body.ticket });
      return 답(409, { refused: '늘리기는 사용 종료 10분 전부터 할 수 있습니다. 그때 30분을 더합니다' });
    }
    const 반납 = /^\/api\/devices\/([^/]+)\/hold$/.exec(url);
    if (req.method === 'DELETE' && 반납 !== null) {
      팜상태.반납들.push({ serial: decodeURIComponent(반납[1]!), ticket: body.ticket });
      return 답(200, { released: true });
    }
    return 답(404, { error: 'x' });
  }

  async function 준비(): Promise<void> {
    ({ pool: 차림.pool } = await import('../db/index.js'));
    차림.팜 = http.createServer((req, res) => {
      const 조각: Buffer[] = [];
      req.on('data', (c: Buffer) => 조각.push(c));
      req.on('end', () => 가짜팜(req, res, Buffer.concat(조각).toString('utf8')));
    });
    await new Promise<void>((r) => 차림.팜.listen(0, '127.0.0.1', r));
    process.env.DEVICE_FARM_URL = `http://127.0.0.1:${(차림.팜.address() as { port: number }).port}`;

    const app = Fastify();
    세션등록(app, `${계정}-검사용-세션-열쇠-32글자를-넘긴다-넉넉히`);
    인증등록(app);
    await app.register(authRoutes, { prefix: '/api' });
    await app.register((await import('./routes.js')).default, { prefix: '/api' });
    await app.ready();
    차림.app = app;

    const { pool } = 차림;
    const 프로젝트만들기 = async (이름: string) => Number((await pool.query<{ id: string }>('INSERT INTO project (name) VALUES ($1) RETURNING id', [이름])).rows[0]!.id);
    차림.프로젝트 = await 프로젝트만들기(`${접두사} 프로젝트`);
    차림.옮길프로젝트 = await 프로젝트만들기(`${접두사} 옮길 프로젝트`);
    const 서비스 = async (prefix: string, kind: string) =>
      Number(
        (await pool.query<{ id: string }>(
          `INSERT INTO service (prefix, name, color, tests_repo, tests_dir, project_id, kind) VALUES ($1, $1 || ' 앱', '#445566', '', $1, $2, $3) RETURNING id`,
          [prefix, 차림.프로젝트, kind],
        )).rows[0]!.id,
      );
    차림.앱 = await 서비스(접두사, 'APP');
    차림.웹앱 = await 서비스(`${접두사}W`, 'SCREEN');
    await pool.query(`INSERT INTO service_env (service_id, env, base_url, is_prod) VALUES ($1, 'qa', 'https://qa.a', false), ($2, 'qa', 'https://qa.w', false)`, [차림.앱, 차림.웹앱]);
    차림.호환성세트 = Number(
      (await pool.query<{ id: string }>(`INSERT INTO compat_set (service_id, name, devices, created_by) VALUES ($1, $2, $3, $4) RETURNING id`, [
        차림.앱, `${접두사} 폰`, JSON.stringify([{ serial: `${접두사}-C1`, model: 'm', name: 'n' }]), 계정,
      ])).rows[0]!.id,
    );
    await pool.query(`INSERT INTO app_user (username, display_name, password_hash, role, is_approved, must_change_password) VALUES ($1, $1, $2, 'member', true, false)`, [
      계정, await 해시('열려라참깨'),
    ]);
    await pool.query(`INSERT INTO user_project (username, project_id, perm_cases, perm_runs, perm_authoring) VALUES ($1, $2, 'read', 'write', 'none')`, [계정, 차림.프로젝트]);
    const res = await app.inject({ method: 'POST', url: '/api/auth/login', payload: { username: 계정, password: '열려라참깨' } });
    차림.쿠키 = (res.headers['set-cookie'] as string).split(';')[0] ?? '';
  }

  /** 테스트마다 세트 · 가짜 VISION 기억을 비운다 */
  async function 비우기(): Promise<void> {
    await 차림.pool.query('DELETE FROM sched_set WHERE project_id = $1', [차림.프로젝트]);
    팜상태.예약들.clear();
    팜상태.취소들.length = 0;
    팜상태.반납들.length = 0;
    팜상태.연장들.length = 0;
    팜상태.없는.clear();
    팜상태.시작한.clear();
    팜상태.거절 = () => null;
    팜상태.고장 = false;
    팜상태.목록 = [];
    팜상태.조회들.length = 0;
  }

  async function 정리(): Promise<void> {
    const { pool } = 차림;
    await pool.query('DELETE FROM sched_set WHERE project_id = ANY($1::bigint[])', [[차림.프로젝트, 차림.옮길프로젝트]]);
    await pool.query('DELETE FROM compat_set WHERE service_id = $1', [차림.앱]);
    await pool.query('DELETE FROM service_env WHERE service_id = ANY($1::bigint[])', [[차림.앱, 차림.웹앱]]);
    await pool.query('DELETE FROM user_project WHERE username = $1', [계정]);
    await pool.query('DELETE FROM app_user WHERE username = $1', [계정]);
    await pool.query('DELETE FROM service WHERE id = ANY($1::bigint[])', [[차림.앱, 차림.웹앱]]);
    await pool.query('DELETE FROM project WHERE id = ANY($1::bigint[])', [[차림.프로젝트, 차림.옮길프로젝트]]);
    await 차림.app.close();
    await new Promise<void>((r) => 차림.팜.close(() => r()));
    if (차림.옛팜 === undefined) delete process.env.DEVICE_FARM_URL;
    else process.env.DEVICE_FARM_URL = 차림.옛팜;
  }

  return { 차림, 팜상태, 부르기, 기본, 줄들, 만들기, 준비, 비우기, 정리 };
}
