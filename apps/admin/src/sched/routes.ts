// 정기 실행 세트 통로 — 목록 · 상세 · 만들기 · 고치기 · 켜고 끄기 · 달력 · 담을 후보 (도메인/정기실행 §7)
// 문(auth/gate.ts)은 「어딘가의 실행 칸」만 본다. 세트는 프로젝트에 속해서 그 프로젝트의 실행 칸은 여기서 본다 (인증 §7 정기 실행 두 줄)

import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';

import { 칸이되나 } from '../auth/permissions.js';
import { 시간대확인, 틀린시간대 } from '../reporting/dashboardResults.js';
import { MAX_ITEMS } from '../execution/store.js';
import { pool } from '../db/index.js';
import { 시리얼 } from '../perf/devices.js';
import { 정수 } from '../routeParams.js';
import { type 재료, type 줄, 기준앱, 빠진셈, 저장문제, 줄앱, 줄이름 } from './check.js';
import { 지난결과들, 회차들, 후보들 } from './calendar.js';
import { 충돌쿼리, 충돌읽기 } from './deviceBusy.js';
import { 예약맞추기, 예약실패들, type 예약이유 } from './reserve.js';
import { 예약칸문제, 예약하는세트인가 } from './reserveCheck.js';
import { 팜못닿음 } from './reserveFarm.js';
import { type 세트, type 세트몸, 세트들읽기, 세트바꾸기, 세트쓰기, 재료읽기, 지났나 } from './store.js';

// 2026-13-01 처럼 형태만 맞는 날짜는 Invalid Date 라 toISOString 이 던진다 — 먼저 걸러 400 으로 낸다
const 있는날짜 = (s: string) => { const d = new Date(`${s}T00:00:00Z`); return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(s); };
const 날짜 = z.string().refine((s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && 있는날짜(s), '날짜는 YYYY-MM-DD 입니다');
const 줄모양 = z.object({
  kind: z.enum(['FN', 'UI', 'E2E', 'COMPAT']),
  service: z.string().optional(),
  tcIds: z.array(z.string().min(1).max(100)).min(1).max(MAX_ITEMS).nullable().optional(),
  scenarioId: z.number().int().positive().optional(),
  compatSetId: z.number().int().positive().optional(),
});
const 본문칸 = z.object({
  name: z.string().trim().min(1).max(100),
  at: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, '시각은 HH:MM 입니다'),
  days: z.array(z.number().int().min(0).max(6)).min(1).max(7).nullable().optional(),
  onceOn: 날짜.nullable().optional(),
  items: z.array(줄모양).max(50),
  envs: z.array(z.object({ service: z.string(), env: z.string().min(1) })).max(50),
  report: z.enum(['WEEK', 'MONTH']).optional(),
  // 예약할 디바이스 번호 · 예약 길이 — 디바이스를 쓰는 줄이 있으면 둘 다, 없으면 둘 다 뺀다 (§7 POST · DRS-F2-01)
  devices: z.array(z.string().regex(시리얼, '디바이스 번호 형식이 아닙니다')).min(1).max(20).refine((x) => new Set(x).size === x.length, '같은 디바이스가 두 번 있습니다').optional(),
  reserveMinutes: z.number().int().min(30).max(240).multipleOf(30).optional(),
});
/** 리포트 일정은 담은 테스트 · 대상 서버가 없고, 세트는 담은 테스트가 하나 이상이다 (§3.16 「리포트 일정」 · §7 POST) */
const 담은것 = (b: z.infer<typeof 본문칸>, ctx: z.RefinementCtx) => {
  if (b.report === undefined && b.items.length === 0) ctx.addIssue({ code: 'custom', path: ['items'], message: '담은 테스트가 없습니다' });
  if (b.report !== undefined && (b.items.length > 0 || b.envs.length > 0)) ctx.addIssue({ code: 'custom', path: ['report'], message: '리포트 일정은 담은 테스트 · 대상 서버가 없습니다' });
};
const 고치기본문 = 본문칸.superRefine(담은것);
const 만들기본문 = 본문칸.extend({ projectId: z.number().int().positive(), tz: z.string().min(1) }).superRefine(담은것);
const 바꾸기본문 = z.object({ isOn: z.boolean().optional(), isBase: z.boolean().optional() }).refine((b) => b.isOn !== undefined || b.isBase !== undefined, 'isOn · isBase 중 하나는 보냅니다');

const 잘못 = (reply: FastifyReply, detail: string) => reply.code(400).send({ error: 'INVALID_REQUEST', detail });
const 막힘 = (reply: FastifyReply, 필요: 'read' | 'write') => reply.code(403).send({ error: 'FORBIDDEN', need: `runs:${필요}` });
/** 모양 검사 오류도 `items.<seq>.<칸>: 문구` 형태로 — 줄 번호는 1부터다 (§7 「400 detail」) */
const 모양오류 = (e: z.ZodError) =>
  e.issues.map((i) => `${i.path.map((p, n) => (n === 1 && i.path[0] === 'items' && typeof p === 'number' ? p + 1 : String(p))).join('.')}: ${i.message}`).join(' · ');
const 없음 = (reply: FastifyReply) => reply.code(404).send({ error: 'NOT_FOUND' });
/** 디바이스 예약이 저장을 막았다 — 다른 예약 400 DEVICE_RESERVED(conflicts) · 닿지 못함 502 (§7 POST) */
const 예약막힘답 = (reply: FastifyReply, 이유: 예약이유) => {
  if (이유 === 'FARM_UNREACHABLE') return reply.code(502).send({ error: 'FARM_UNREACHABLE' });
  if ('conflicts' in 이유) return reply.code(400).send({ error: 'INVALID_REQUEST', detail: 'DEVICE_RESERVED', conflicts: 이유.conflicts });
  return 잘못(reply, `devices: ${이유.거절.serial} 를 Device VISION 이 예약하지 않았습니다 (${이유.거절.말})`);
};
/** 저장 트랜잭션 안에서 부른다 — 앞으로의 예약을 저장한 세트 값과 맞춘다 */
const 저장예약 = (c: Parameters<typeof 예약맞추기>[0], id: number) => 예약맞추기(c, id, '저장');

/** 그 프로젝트의 실행 칸이 되나 — 권한은 프로젝트에 붙어 그 프로젝트 애플리케이션 줄마다 같은 값이다 (인증 §3.5) */
const 프로젝트칸 = (req: FastifyRequest, projectId: number, 필요: 'read' | 'write') =>
  req.user?.services.some((s) => s.projectId === projectId && 칸이되나(s.permissions.runs, 필요)) ?? false;

/** 세트줄 (§7) — 재료는 같은 프로젝트 세트들을 한 번에 읽은 것이다 */
function 세트줄(s: 세트, 재: 재료, 지난: Awaited<ReturnType<typeof 지난결과들>>, 기준있는앱: Map<number, number>, 실패: { on: string; reason: string }[]) {
  const 앱이름 = (id: number) => 재.앱들.get(id)?.prefix ?? '';
  const 기준 = 기준앱(s.줄들, s.days, 재.앱들);
  const 다른기준 = 기준 === null ? undefined : 기준있는앱.get(기준);
  return {
    id: s.id,
    name: s.name,
    at: s.at,
    tz: s.tz,
    days: s.days,
    onceOn: s.onceOn,
    isOn: s.isOn,
    isBase: s.isBase,
    report: s.report,
    items: s.줄들.map((x) => ({
      kind: x.kind,
      service: 줄앱(x, 재)?.prefix ?? 앱이름(x.serviceId),
      tcIds: x.tcIds,
      ...(x.scenarioId !== null && { scenarioId: x.scenarioId }),
      ...(x.compatSetId !== null && { compatSetId: x.compatSetId }),
      label: 줄이름(x, 재),
    })),
    envs: [...s.고름].map(([id, env]) => ({ service: 앱이름(id), env })),
    ...빠진셈(s.줄들, s.고름, 재),
    avgMinutes: 지난.get(s.id)?.avgMinutes ?? null,
    last: 지난.get(s.id)?.last ?? null,
    baseable: 기준 !== null && (다른기준 === undefined || 다른기준 === s.id),
    devices: s.devices,
    reserveMinutes: s.reserveMinutes,
    // 디바이스를 쓰는 줄이 없으면 null · 쓰는 줄이 있는데 디바이스가 비면 NONE(이 기능 전 세트) · 앞으로 예약하지 못한 날이 있으면 FAILED (§7 세트줄 reserve)
    reserve: !예약하는세트인가(s.줄들, 재) ? null : s.devices === null ? { state: 'NONE' as const, failed: [] } : { state: 실패.length > 0 ? ('FAILED' as const) : ('OK' as const), failed: 실패 },
  };
}

async function 세트줄들(projectId: number, 고를번호?: number) {
  const 세트들 = await 세트들읽기({ projectId });
  // 기준 세트는 프로젝트 전체에서 찾고, 무거운 재료 · 지난 결과는 돌려줄 세트만 읽는다
  const 고른 = 세트들.filter((s) => 고를번호 === undefined || s.id === 고를번호);
  // 기준 형태는 애플리케이션의 「프로시저 작성」 스위치를 본다 — 앱 표는 프로젝트 애플리케이션을 다 담아 기준 세트의 앱도 든다
  const [재, 지난, 실패] = await Promise.all([재료읽기(projectId, 고른.flatMap((s) => s.줄들)), 지난결과들(고른.map((s) => s.id)), 예약실패들(고른.map((s) => s.id))]);
  const 기준있는앱 = new Map(세트들.flatMap((s) => { const a = s.isBase ? 기준앱(s.줄들, s.days, 재.앱들) : null; return a === null ? [] : [[a, s.id] as const]; }));
  return 고른.map((s) => 세트줄(s, 재, 지난, 기준있는앱, 실패.get(s.id) ?? []));
}

type 본문 = z.infer<typeof 고치기본문>;

/** 본문 줄을 표 줄로 — E2E · 호환성은 시나리오 · 세트의 지금 애플리케이션을 적는다. 모르는 접두사 · 번호면 판정이 다른 프로젝트로 거절한다 */
function 본문줄들(b: 본문, 재: 재료): 줄[] | string {
  const 접두사 = new Map([...재.앱들.values()].map((a) => [a.prefix, a.id]));
  const 줄들: 줄[] = [];
  for (const [i, x] of b.items.entries()) {
    if (x.kind === 'E2E' && x.scenarioId === undefined) return `items.${i + 1}: scenarioId 가 필요합니다`;
    if (x.kind === 'COMPAT' && x.compatSetId === undefined) return `items.${i + 1}: compatSetId 가 필요합니다`;
    if ((x.kind === 'FN' || x.kind === 'UI') && x.service === undefined) return `items.${i + 1}: service 가 필요합니다`;
    const serviceId =
      x.kind === 'E2E' ? 재.시나리오.get(x.scenarioId!)?.serviceId : x.kind === 'COMPAT' ? 재.호환성.get(x.compatSetId!)?.serviceId : 접두사.get(x.service!);
    줄들.push({
      kind: x.kind,
      serviceId: serviceId ?? 0,
      tcIds: x.kind === 'FN' || x.kind === 'UI' ? (x.tcIds == null ? null : [...new Set(x.tcIds)]) : null,
      scenarioId: x.kind === 'E2E' ? x.scenarioId! : null,
      compatSetId: x.kind === 'COMPAT' ? x.compatSetId! : null,
    });
  }
  return 줄들;
}

/** 본문을 검사해 저장할 몸을 만든다. 틀리면 400 detail 글 */
async function 검사(b: 본문, projectId: number, tz: string, 옛: 세트 | null): Promise<세트몸 | string> {
  const days = b.days ?? null;
  const onceOn = b.onceOn ?? null;
  if ((days === null) === (onceOn === null)) return 'days · onceOn 중 하나만 보냅니다';
  // 이미 돈 「한 번만」 세트의 이름 · 담은 테스트만 고치는 것은 받는다 — 날짜 · 시각을 바꿀 때만 본다
  const 그대로 = 옛 !== null && 옛.onceOn === onceOn && 옛.at === b.at;
  if (onceOn !== null && !그대로 && (await 지났나(onceOn, b.at, tz))) return 'PAST_ONCE';
  const report = b.report ?? null;
  // 세트 ↔ 리포트 일정을 바꾸면 지난 회차의 실행 · 리포트가 다른 형태의 줄을 가리킨다
  if (옛 !== null && (옛.report === null) !== (report === null)) return report === null ? 'report: 리포트 일정을 세트로 변경하지 못합니다' : 'report: 세트를 리포트 일정으로 변경하지 못합니다';
  const 정리days = days === null ? null : [...new Set(days)].sort((x, y) => x - y);
  if (report !== null) {
    if (b.devices !== undefined || b.reserveMinutes !== undefined) return 'devices: 리포트 일정은 디바이스를 예약하지 않습니다';
    return { name: b.name, at: b.at, days: 정리days, onceOn, report, 줄들: [], 고름: new Map(), devices: null, reserveMinutes: null };
  }
  // 줄이 가리키는 번호를 먼저 읽어야 E2E · 호환성의 애플리케이션을 안다 — 애플리케이션 칸은 판정 재료를 읽은 뒤 채운다
  const 미리 = b.items.map((x): 줄 => ({ kind: x.kind, serviceId: 0, tcIds: x.tcIds ?? null, scenarioId: x.scenarioId ?? null, compatSetId: x.compatSetId ?? null }));
  const 재 = await 재료읽기(projectId, [...미리, ...(옛?.줄들 ?? [])]);
  const 줄들 = 본문줄들(b, 재);
  if (typeof 줄들 === 'string') return 줄들;
  const 접두사 = new Map([...재.앱들.values()].map((a) => [a.prefix, a.id]));
  const 고름 = new Map(b.envs.flatMap((e) => { const id = 접두사.get(e.service); return id === undefined ? [] : [[id, e.env] as const]; }));
  // 실행을 만드는 애플리케이션 것만 남긴다 — 줄을 뺀 뒤 남은 서버 고름은 화면이 안 지워도 된다
  const 쓰는 = new Set(줄들.flatMap((x) => { const a = 줄앱(x, 재); return a === undefined ? [] : [a.id]; }));
  for (const id of 고름.keys()) if (!쓰는.has(id)) 고름.delete(id);
  const 문제 = 저장문제(줄들, 고름, 옛 === null ? null : { 줄들: 옛.줄들, 고름: 옛.고름 }, 재);
  if (문제 !== null) return 문제;
  if (옛?.isBase === true && 기준앱(줄들, days, 재.앱들) !== 기준앱(옛.줄들, 옛.days, 재.앱들)) return 'BASE_SET_SHAPE';
  const 예약문제 = await 예약칸문제(b, 줄들, 재, tz);
  if (예약문제 !== null) return 예약문제;
  return { name: b.name, at: b.at, days: 정리days, onceOn, report: null, 줄들, 고름, devices: b.devices ?? null, reserveMinutes: b.reserveMinutes ?? null };
}

async function 세트하나(id: number): Promise<세트 | null> {
  return (await 세트들읽기({ id }))[0] ?? null;
}

export default async function schedRoutes(app: FastifyInstance): Promise<void> {
  const 프로젝트번호 = (raw: unknown) => (typeof raw === 'string' ? 정수(raw) : null);

  app.get<{ Querystring: { projectId?: unknown } }>('/sched/sets', async (req, reply) => {
    const projectId = 프로젝트번호(req.query.projectId);
    if (projectId === null) return 잘못(reply, 'projectId 가 필요합니다');
    if (!프로젝트칸(req, projectId, 'read')) return 막힘(reply, 'read');
    return { items: await 세트줄들(projectId) };
  });

  app.get<{ Params: { id: string } }>('/sched/sets/:id', async (req, reply) => {
    const id = 정수(req.params.id);
    const s = id === null ? null : await 세트하나(id);
    if (s === null) return 없음(reply);
    if (!프로젝트칸(req, s.projectId, 'read')) return 막힘(reply, 'read');
    return (await 세트줄들(s.projectId, s.id))[0];
  });

  app.post('/sched/sets', async (req, reply) => {
    const parsed = 만들기본문.safeParse(req.body);
    if (!parsed.success) return 잘못(reply, 모양오류(parsed.error));
    const b = parsed.data;
    if (!프로젝트칸(req, b.projectId, 'write')) return 막힘(reply, 'write');
    try {
      await 시간대확인(pool, b.tz);
    } catch (err) {
      if (err instanceof 틀린시간대) return 잘못(reply, `tz: ${b.tz}`);
      throw err;
    }
    const 몸 = await 검사(b, b.projectId, b.tz, null);
    if (typeof 몸 === 'string') return 잘못(reply, 몸);
    const id = await 세트쓰기({ projectId: b.projectId, tz: b.tz }, 몸, req.user?.username ?? '알 수 없음', 저장예약);
    if (typeof id === 'object') return 예약막힘답(reply, id.막힘);
    return id === 'NAME_TAKEN' ? 잘못(reply, id) : reply.code(201).send({ id });
  });

  app.put<{ Params: { id: string } }>('/sched/sets/:id', async (req, reply) => {
    const id = 정수(req.params.id);
    const 옛 = id === null ? null : await 세트하나(id);
    if (옛 === null) return 없음(reply);
    if (!프로젝트칸(req, 옛.projectId, 'write')) return 막힘(reply, 'write');
    const parsed = 고치기본문.safeParse(req.body);
    if (!parsed.success) return 잘못(reply, 모양오류(parsed.error));
    const 몸 = await 검사(parsed.data, 옛.projectId, 옛.tz, 옛);
    if (typeof 몸 === 'string') return 잘못(reply, 몸);
    const 결과 = await 세트쓰기({ id: 옛.id }, 몸, req.user?.username ?? '알 수 없음', 저장예약);
    if (typeof 결과 === 'object') return 예약막힘답(reply, 결과.막힘);
    return 결과 === 'NAME_TAKEN' ? 잘못(reply, 결과) : { id: 옛.id };
  });

  app.patch<{ Params: { id: string } }>('/sched/sets/:id', async (req, reply) => {
    const id = 정수(req.params.id);
    const s = id === null ? null : await 세트하나(id);
    if (s === null) return 없음(reply);
    if (!프로젝트칸(req, s.projectId, 'write')) return 막힘(reply, 'write');
    const parsed = 바꾸기본문.safeParse(req.body);
    if (!parsed.success) return 잘못(reply, 모양오류(parsed.error));
    // 형태가 맞고 그 애플리케이션에 다른 기준 세트가 없어야 한다 (§3.16 「기준 정하기 · 풀기」).
    // 검사는 프로젝트 잠금 안에서 한다 — 두 사람이 같은 애플리케이션의 다른 세트를 동시에 기준으로 정해도 하나만 된다
    const 기준검사 = async () => {
      const { 앱들 } = await 재료읽기(s.projectId, s.줄들);
      const 앱 = 기준앱(s.줄들, s.days, 앱들);
      return 앱 !== null && !(await 세트들읽기({ projectId: s.projectId })).some((x) => x.isBase && x.id !== s.id && 기준앱(x.줄들, x.days, 앱들) === 앱);
    };
    const 됨 = await 세트바꾸기(s.id, s.projectId, parsed.data, req.user?.username ?? '알 수 없음', parsed.data.isBase === true && !s.isBase ? 기준검사 : undefined, 저장예약);
    if (typeof 됨 === 'object') return 예약막힘답(reply, 됨.막힘);
    return 됨 ? { id: s.id } : 잘못(reply, 'BASE_SET_SHAPE');
  });

  app.get<{ Querystring: { projectId?: unknown; from?: unknown; to?: unknown } }>('/sched/calendar', async (req, reply) => {
    const projectId = 프로젝트번호(req.query.projectId);
    const from = 날짜.safeParse(req.query.from);
    const to = 날짜.safeParse(req.query.to);
    if (projectId === null || !from.success || !to.success) return 잘못(reply, 'projectId · from · to 가 필요합니다');
    const 일수 = (Date.parse(to.data) - Date.parse(from.data)) / 86_400_000;
    if (일수 < 0 || 일수 > 61) return 잘못(reply, '기간은 62일까지입니다');
    if (!프로젝트칸(req, projectId, 'read')) return 막힘(reply, 'read');
    return { occurrences: await 회차들(projectId, from.data, to.data) };
  });

  app.get<{ Querystring: { projectId?: unknown } }>('/sched/candidates', async (req, reply) => {
    const projectId = 프로젝트번호(req.query.projectId);
    if (projectId === null) return 잘못(reply, 'projectId 가 필요합니다');
    if (!프로젝트칸(req, projectId, 'read')) return 막힘(reply, 'read');
    return 후보들(projectId);
  });

  // 마법사 4단계가 저장 전에 부른다 — 세트 값으로 지금부터 14일 회차 구간을 만들어 Device VISION 예약과 맞물리는 것을 알려 준다
  app.get<{ Querystring: Record<string, unknown> }>('/sched/device-busy', async (req, reply) => {
    const projectId = 프로젝트번호(req.query.projectId);
    const q = 충돌쿼리.safeParse(req.query);
    if (projectId === null) return 잘못(reply, 'projectId 가 필요합니다');
    if (!q.success) return 잘못(reply, 모양오류(q.error));
    if (!프로젝트칸(req, projectId, 'read')) return 막힘(reply, 'read');
    try {
      await 시간대확인(pool, q.data.tz);
      return await 충돌읽기(q.data);
    } catch (err) {
      if (err instanceof 틀린시간대) return 잘못(reply, `tz: ${q.data.tz}`);
      if (!(err instanceof 팜못닿음)) throw err;
      console.error(`[sched] device-busy: ${err.message}`);
      return reply.code(502).send({ error: 'FARM_UNREACHABLE' });
    }
  });
}
