// 마법사 4단계가 저장 전에 부르는 디바이스 예약 충돌 읽기 (도메인/정기실행 §7 GET /api/sched/device-busy · §3.16 "디바이스 예약")
// Device VISION 예약 목록을 qahub-runner 토큰으로 읽어, 이 세트의 앞으로 14일 회차 구간과 맞물리는 다른 예약을 돌려준다

import { z } from 'zod';

import { pool } from '../db/index.js';
import { 팜머리, 팜_제한_ms, 팜주소 } from '../execution/farm.js';
import { 서버팜토큰 } from '../execution/farmToken.js';
import { 시리얼 } from '../perf/devices.js';
import { 팜못닿음 } from './reserveFarm.js';

const 목록 = (s: string) => s.split(',');
const 숫자 = z.string().regex(/^\d+$/).transform(Number);

/** 쿼리 중 projectId 를 뺀 나머지. 길이는 30분 단위 30 ~ 240분이다(Device VISION 예약 규칙 · reserveMinutes 와 같다) */
export const 충돌쿼리 = z
  .object({
    // 세트 디바이스 20대 + 호환성 세트 디바이스 20대까지다(저장 때 합쳐 20대로 막지만 마법사는 합치기 전 값을 보낼 수 있다)
    serials: z.string().transform(목록).pipe(z.array(z.string().regex(시리얼)).min(1).max(40)),
    at: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, '시각은 HH:MM 입니다'),
    tz: z.string().min(1),
    minutes: 숫자.pipe(z.number().int().min(30).max(240).multipleOf(30)),
    days: z.string().transform(목록).pipe(z.array(z.string().regex(/^[0-6]$/).transform(Number)).min(1).max(7)).optional(),
    onceOn: z.iso.date().optional(),
    setId: 숫자.optional(),
  })
  .refine((q) => (q.days === undefined) !== (q.onceOn === undefined), 'days · onceOn 중 하나만 보냅니다');
export type 충돌질의 = z.infer<typeof 충돌쿼리>;

export interface 구간 { start: number; end: number }
export interface 팜예약 { id: string; serial: string; owner?: string; start: number; end: number; state: string }
export interface 충돌 { serial: string; from: string; to: string; owner: string }

const 끝난상태 = new Set(['done', 'noShow', 'cancelled']);

/**
 * 구간과 맞물리는 예약 — 끝난 예약 · 다른 디바이스 · 뺄 예약(이 세트가 이미 해 둔 것)은 건너뛴다.
 * 넘길 구간(`<serial>|<시작 ms>`)은 이 세트가 같은 시각 · 길이로 해 보다 거절된 날이다. 저장은 그날을 다시 예약하지 않아(reserve.ts 할일인가) 막지 않는다.
 * 예약 하나가 여러 회차와 맞물려도 한 번만 싣는다(예약마다 한 번 본다). 시각이 이른 것부터 준다
 */
export function 충돌찾기(구간들: readonly 구간[], 예약들: readonly 팜예약[], serials: readonly string[], 뺄: ReadonlySet<string>, 넘길: ReadonlySet<string> = new Set()): 충돌[] {
  const 대상 = new Set(serials);
  return 예약들
    .filter((r) => !끝난상태.has(r.state) && 대상.has(r.serial) && !뺄.has(r.id) && 구간들.some((g) => r.start < g.end && g.start < r.end && !넘길.has(`${r.serial}|${String(g.start)}`)))
    .sort((a, b) => a.start - b.start || a.serial.localeCompare(b.serial))
    .map((r) => ({ serial: r.serial, from: new Date(r.start).toISOString(), to: new Date(r.end).toISOString(), owner: r.owner ?? '' }));
}

// owner 는 Device VISION 이 인증을 켰을 때만 싣는다
const 팜예약모양 = z.object({ id: z.string(), serial: z.string(), owner: z.string().optional(), start: z.number(), end: z.number(), state: z.string() });
const 팜답모양 = z.object({ reservations: z.array(팜예약모양) });

/**
 * 지금부터 14일 안 회차 구간. 날 · 시각 · 시간대 · 요일은 reserve.ts 원하는자리들 과 같은 규칙이다 —
 * 시작은 1분 뒤부터이고 끝은 14일에서 10분 모자란 때까지라 저장이 예약할 자리와 같다. 한 번만이면 그날 하나다
 */
async function 회차구간들(q: 충돌질의): Promise<구간[]> {
  const r = await pool.query<{ start: Date }>(
    `WITH s AS (SELECT $1::time AS at, $2::text AS tz, $3::smallint[] AS days, $4::date AS once_on, $5::int AS m, (now() AT TIME ZONE $2::text)::date AS 오늘)
     SELECT (g::date + s.at) AT TIME ZONE s.tz AS start
       FROM s, generate_series(s.오늘::timestamp, (s.오늘 + 15)::timestamp, interval '1 day') g
      WHERE (s.once_on = g::date OR extract(dow FROM g)::smallint = ANY(s.days))
        AND (g::date + s.at) AT TIME ZONE s.tz > now() + interval '1 minute'
        AND (g::date + s.at) AT TIME ZONE s.tz + s.m * interval '1 minute' <= now() + interval '14 days' - interval '10 minutes'
      ORDER BY 1`,
    [q.at, q.tz, q.days ?? null, q.onceOn ?? null, q.minutes],
  );
  return r.rows.map((x) => ({ start: x.start.getTime(), end: x.start.getTime() + q.minutes * 60_000 }));
}

/** Device VISION 예약 목록. 이 통로는 답을 { value } 로 감싸지 않는다. 닿지 못하거나 형태가 틀리면 팜못닿음 */
async function 팜예약읽기(지금: number, 부르기: typeof fetch): Promise<팜예약[]> {
  const 팜 = 팜주소();
  if (팜 === undefined) throw new 팜못닿음('Device VISION 주소(DEVICE_FARM_URL)가 없습니다');
  const 토큰 = await 서버팜토큰();
  let res: Response;
  try {
    res = await 부르기(`${팜}/api/reservations?from=${String(지금)}&to=${String(지금 + 14 * 86_400_000)}`, { headers: 팜머리(process.env, 토큰), signal: AbortSignal.timeout(팜_제한_ms) });
  } catch (err) {
    throw new 팜못닿음(`Device VISION 예약 목록: ${err instanceof Error ? err.message : String(err)}`);
  }
  if (res.status !== 200) throw new 팜못닿음(`Device VISION 예약 목록: HTTP ${res.status}`);
  const 답 = 팜답모양.safeParse(await res.json().catch(() => null));
  if (!답.success) throw new 팜못닿음('Device VISION 예약 목록: 모르는 응답 형태입니다');
  return 답.data.reservations;
}

/** 이 세트가 이미 해 둔 Device VISION 예약 id(뺄)와 같은 시각 · 길이로 거절된 날(넘길) — 수정 때 자기 예약 · 그대로 둘 날 때문에 막히지 않게 */
async function 세트예약들(setId: number | undefined, minutes: number): Promise<{ 뺄: Set<string>; 넘길: Set<string> }> {
  if (setId === undefined) return { 뺄: new Set(), 넘길: new Set() };
  const r = await pool.query<{ vision_id: string | null; serial: string; starts_at: Date; minutes: number; state: string }>(
    "SELECT vision_id, serial, starts_at, minutes, state FROM sched_reservation WHERE set_id = $1 AND (vision_id IS NOT NULL OR state = 'FAILED')",
    [setId],
  );
  return {
    뺄: new Set(r.rows.flatMap((x) => (x.vision_id === null ? [] : [x.vision_id]))),
    넘길: new Set(r.rows.filter((x) => x.state === 'FAILED' && x.minutes === minutes).map((x) => `${x.serial}|${String(x.starts_at.getTime())}`)),
  };
}

/** 닿지 못하면 팜못닿음을 던진다 — 부르는 쪽이 502 FARM_UNREACHABLE 로 낸다 */
export async function 충돌읽기(q: 충돌질의, 부르기: typeof fetch = fetch): Promise<{ conflicts: 충돌[] }> {
  const 구간들 = await 회차구간들(q);
  const [예약들, { 뺄, 넘길 }] = await Promise.all([팜예약읽기(Date.now(), 부르기), 세트예약들(q.setId, q.minutes)]);
  return { conflicts: 충돌찾기(구간들, 예약들, q.serials, 뺄, 넘길) };
}
