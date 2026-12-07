// 정기 실행 세트의 디바이스 예약을 세트와 맞춘다 — 저장 · 켜고 끄기 · 1분 점검 · 프로젝트 삭제가 부른다 (도메인/정기실행 §3.16 "디바이스 예약" · 공통/4-데이터모델 "정기 실행 표")
// 예약은 qahub-runner 토큰으로 한다. 정기 실행이 그 토큰으로 디바이스를 쓰므로 세트를 저장한 사람 토큰으로 예약하면 정기 실행이 그 디바이스를 못 쓴다

import type { PoolClient } from 'pg';

import { pool } from '../db/index.js';
import { 팜주소, 폰을돌려준다 } from '../execution/farm.js';
import { 서버팜토큰 } from '../execution/farmToken.js';
import { 예약취소, 예약하기, 팜못닿음 } from './reserveFarm.js';
import { 예약번호표 } from './reserveTicket.js';

type 질의 = Pick<PoolClient, 'query'>;
type 로그 = (말: string) => void;

export type 충돌 = { serial: string; from: string; to: string };
/** 저장을 막은 까닭 — 다른 예약(400 DEVICE_RESERVED) · 그 밖의 VISION 거절(모르는 디바이스 · 지난 시각 같은 것 · 400) · 닿지 못함(502) */
export type 예약까닭 = { conflicts: 충돌[] } | { 거절: { serial: string; 말: string } } | 'FARM_UNREACHABLE';
export interface 예약막힘 {
  까닭: 예약까닭;
  /** 저장을 되돌린(ROLLBACK) 뒤 부른다 — 먼저 취소한 옛 예약을 다시 예약한다. 던지지 않는다 */
  되돌리기: () => Promise<void>;
}

interface 자리 { on: string; serial: string; start: Date; minutes: number }
interface 예약줄 extends 자리 {
  id: number;
  visionId: string | null;
  state: 'OK' | 'FAILED' | 'CANCELLED';
  /** FAILED 를 마지막으로 해 본 지 10분이 지났다 */
  다시: boolean;
  /** 시작했거나 1분 안에 시작한다 — 건드리지 않는다. 원하는 자리도 1분 뒤부터라 맞춰 둔다 */
  시작함: boolean;
  끝남: boolean;
}

const 열쇠 = (on: string, serial: string) => `${on} ${serial}`;
const 끝시각 = (d: 자리) => new Date(d.start.getTime() + d.minutes * 60_000);
const 글 = (err: unknown) => (err instanceof Error ? err.message : String(err));

/**
 * 세트가 원하는 예약 — 켜졌고 디바이스가 있으면 지금부터 14일 안 회차 날마다 디바이스(세트 디바이스 + 호환성 줄의 호환성 세트 디바이스)마다 하나.
 * PC 게임(Windows) 호환성 세트의 PC 는 예약하지 않는다 — PC 게임 예약은 1차 밖이다(check.ts 디바이스줄인가 · 호환성 §3.13 "Windows(PC 게임)").
 * 시작이 1분 뒤부터이고 끝이 14일에서 10분 모자란 때까지다 — VISION 은 지난 시각과 14일 밖을 거절하고 시계가 조금 다를 수 있다
 */
async function 원하는자리들(c: 질의, setId: number): Promise<자리[]> {
  const r = await c.query<{ planned_on: string; serial: string; start: Date; minutes: number }>(
    `WITH s AS (SELECT at, tz, days, once_on, reserve_minutes AS m, device_serials, (now() AT TIME ZONE tz)::date AS 오늘
                  FROM sched_set WHERE id = $1 AND is_on AND device_serials IS NOT NULL),
          기기 AS (SELECT serial, min(n) AS n FROM (
                     SELECT unnest(device_serials) AS serial, 0 AS n FROM s
                     UNION ALL
                     SELECT d->>'serial', 1 FROM sched_set_item i JOIN compat_set cs ON cs.id = i.compat_set_id JOIN service sv ON sv.id = cs.service_id
                            CROSS JOIN jsonb_array_elements(cs.devices) d
                      WHERE i.set_id = $1 AND i.kind = 'COMPAT' AND d->>'serial' IS NOT NULL AND (sv.kind <> 'GAME' OR sv.game_platform IS DISTINCT FROM 'windows')) x
                   GROUP BY serial),
          날 AS (SELECT g::date AS planned_on, (g::date + s.at) AT TIME ZONE s.tz AS start, s.m
                  FROM s, generate_series(s.오늘::timestamp, (s.오늘 + 15)::timestamp, interval '1 day') g
                 WHERE s.once_on = g::date OR extract(dow FROM g)::smallint = ANY(s.days))
     SELECT to_char(날.planned_on, 'YYYY-MM-DD') AS planned_on, 기기.serial, 날.start, 날.m AS minutes FROM 날 CROSS JOIN 기기
      WHERE 날.start > now() + interval '1 minute' AND 날.start + 날.m * interval '1 minute' <= now() + interval '14 days' - interval '10 minutes'
      ORDER BY 날.planned_on, 기기.n, 기기.serial`,
    [setId],
  );
  return r.rows.map((x) => ({ on: x.planned_on, serial: x.serial, start: x.start, minutes: x.minutes }));
}

/** 어제부터의 예약 표 줄 — 같은 날 · 디바이스 줄은 다시 쓴다(UNIQUE) */
async function 예약줄들(c: 질의, setId: number): Promise<예약줄[]> {
  const r = await c.query<{ id: string; planned_on: string; serial: string; starts_at: Date; minutes: number; vision_id: string | null; state: 예약줄['state']; 다시: boolean; 시작함: boolean; 끝남: boolean }>(
    `SELECT id, to_char(planned_on, 'YYYY-MM-DD') AS planned_on, serial, starts_at, minutes, vision_id, state,
            tried_at <= now() - interval '10 minutes' AS 다시, starts_at <= now() + interval '1 minute' AS 시작함,
            starts_at + minutes * interval '1 minute' <= now() AS 끝남
       FROM sched_reservation WHERE set_id = $1 AND planned_on >= current_date - 1`,
    [setId],
  );
  return r.rows.map((x) => ({ id: Number(x.id), on: x.planned_on, serial: x.serial, start: x.starts_at, minutes: x.minutes, visionId: x.vision_id, state: x.state, 다시: x.다시, 시작함: x.시작함, 끝남: x.끝남 }));
}

/** 원하는 자리를 지금 예약해야 하나. 저장은 시각 · 길이가 같은 FAILED 를 다시 해 보지 않는다 — 이름만 고쳐도 그날 때문에 저장이 막히지 않게 */
function 할일인가(d: 자리, r: 예약줄 | undefined, 방식: '저장' | '점검'): boolean {
  if (r === undefined || r.끝남) return true;
  if (r.시작함) return false;
  const 같다 = r.start.getTime() === d.start.getTime() && r.minutes === d.minutes;
  if (같다 && r.state === 'OK') return false;
  if (같다 && r.state === 'FAILED') return 방식 === '점검' && r.다시;
  return true;
}

async function 줄쓰기(c: 질의, id: number, d: 자리, visionId: string | null, 거절: string | null): Promise<void> {
  await c.query('UPDATE sched_reservation SET starts_at = $2, minutes = $3, vision_id = $4, state = $5, reason = $6, tried_at = now() WHERE id = $1', [
    id, d.start, d.minutes, visionId, 거절 === null ? 'OK' : 'FAILED', 거절,
  ]);
}

const 없는디바이스말 = 'Device VISION 에 없는 디바이스입니다';
const 못닿음말 = 'Device VISION 에 닿지 못했습니다';

/**
 * 세트의 앞으로의 예약을 세트 값과 맞춘다. 원하는 자리는 예약하고, 원하지 않는 앞으로의 예약은 취소한다.
 * 같은 날 · 디바이스 줄의 시각 · 길이를 바꾸면 번호표가 같아 옛 예약을 먼저 취소한다. 시작한 예약은 세트가 꺼졌을 때만 번호표로 반납한다 — 실행 중인 회차 것은 두고.
 * 저장은 트랜잭션 안에서 부른다. 다른 예약 · 없는 디바이스 · 닿지 못함이면 이번에 만든 예약을 취소하고 막힘을 돌려준다 — 부르는 쪽이 되돌린 뒤 되돌리기를 부른다.
 * 점검은 막히지 않는다 — 다른 예약이면 그날 줄을 FAILED 로 두고 10분 뒤 다시 해 보며, 닿지 못하면 여기까지 해 둔 것을 두고 다음 점검에 이어 간다
 */
export async function 예약맞추기(c: 질의, setId: number, 방식: '저장' | '점검', 로그: 로그 = console.error): Promise<예약막힘 | null> {
  const 팜 = 팜주소();
  if (팜 === undefined) return null;
  const 세트 = (await c.query<{ name: string; is_on: boolean }>('SELECT name, is_on FROM sched_set WHERE id = $1', [setId])).rows[0];
  if (세트 === undefined) return null;
  const 토큰 = await 서버팜토큰();
  const 원함 = await 원하는자리들(c, setId);
  const 줄들 = await 예약줄들(c, setId);
  const 있는 = new Map(줄들.map((r) => [열쇠(r.on, r.serial), r]));
  const 만든: string[] = [];
  const 먼저취소한: 예약줄[] = [];
  const conflicts: 충돌[] = [];
  let 까닭: 예약까닭 | null = null;
  try {
    for (const d of 원함) {
      const r = 있는.get(열쇠(d.on, d.serial));
      if (!할일인가(d, r, 방식)) continue;
      if (r?.state === 'OK' && r.visionId !== null && !r.끝남) {
        await 예약취소(팜, 토큰, r.visionId);
        먼저취소한.push(r);
      }
      const id =
        r?.id ??
        Number((await c.query<{ id: string }>(
          // 답을 받기 전에 닿지 못하면 점검은 이 줄을 커밋한다 — 사유 없는 실패로 보이지 않게 미리 적는다
          "INSERT INTO sched_reservation (set_id, planned_on, serial, starts_at, minutes, state, reason) VALUES ($1, $2, $3, $4, $5, 'FAILED', $6) RETURNING id",
          [setId, d.on, d.serial, d.start, d.minutes, 못닿음말],
        )).rows[0]!.id);
      const 답 = await 예약하기(팜, 토큰, { serial: d.serial, start: d.start, minutes: d.minutes, 번호표: 예약번호표(id), 세트이름: 세트.name });
      if ('id' in 답) {
        만든.push(답.id);
        await 줄쓰기(c, id, d, 답.id, null);
        continue;
      }
      await 줄쓰기(c, id, d, null, '거절' in 답 ? 답.거절 : 없는디바이스말);
      if (방식 === '점검') continue;
      // 다른 예약과 맞물린 것만 DEVICE_RESERVED 다(VISION 거절 문장 "… 과 겹칩니다"). 모르는 디바이스 · 지난 시각 같은 거절은 그 문장으로 막는다
      if (!('거절' in 답 && 답.거절.includes('겹칩니다'))) {
        까닭 = { 거절: { serial: d.serial, 말: '거절' in 답 ? 답.거절 : 없는디바이스말 } };
        break;
      }
      conflicts.push({ serial: d.serial, from: d.start.toISOString(), to: 끝시각(d).toISOString() });
    }
  } catch (err) {
    if (!(err instanceof 팜못닿음)) {
      // DB 오류면 줄이 되돌아가니 이번에 만든 예약은 번호표를 아는 줄이 없다 — 저장 · 점검 모두 취소한다.
      // ponytail: 먼저 취소한 옛 예약은 줄이 OK 로 남아 그날은 예약 없이 실행될 수 있다 — 잦으면 취소 전에 줄을 FAILED 로 먼저 적는다
      await 만든것취소(팜, 토큰, 만든, 로그);
      throw err;
    }
    로그(`[sched] 세트 ${String(setId)} 디바이스 예약 중 ${err.message}`);
    if (방식 === '점검') return null;
    까닭 = 'FARM_UNREACHABLE';
  }
  if (까닭 === null && conflicts.length > 0) 까닭 = { conflicts };
  if (까닭 !== null) {
    await 만든것취소(팜, 토큰, 만든, 로그);
    return { 까닭, 되돌리기: () => 옛예약다시(팜, 토큰, 세트.name, 먼저취소한, 로그) };
  }
  await 남은예약풀기(c, setId, 세트.is_on, 줄들.filter((r) => !원함.some((d) => 열쇠(d.on, d.serial) === 열쇠(r.on, r.serial))), 팜, 토큰, 로그);
  return null;
}

async function 만든것취소(팜: string, 토큰: string | undefined, 만든: readonly string[], 로그: 로그): Promise<void> {
  for (const id of 만든) await 예약취소(팜, 토큰, id).catch((err: unknown) => 로그(`[sched] 저장하지 못해 취소하려던 예약 ${id} 를 취소하지 못했다: ${글(err)}`));
}

/** 저장을 되돌린 뒤 — 먼저 취소한 옛 예약을 그 값 그대로 다시 예약한다. 못 하면 그날 줄이 FAILED 로 남아 1분 점검이 다시 해 본다 */
async function 옛예약다시(팜: string, 토큰: string | undefined, 이름: string, 옛: readonly 예약줄[], 로그: 로그): Promise<void> {
  for (const r of 옛) {
    try {
      const 답 = await 예약하기(팜, 토큰, { serial: r.serial, start: r.start, minutes: r.minutes, 번호표: 예약번호표(r.id), 세트이름: 이름 });
      await 줄쓰기(pool, r.id, r, 'id' in 답 ? 답.id : null, 'id' in 답 ? null : '거절' in 답 ? 답.거절 : 없는디바이스말);
    } catch (err) {
      로그(`[sched] 옛 예약 ${String(r.id)} 을 다시 예약하지 못했다: ${글(err)}`);
      await 줄쓰기(pool, r.id, r, null, 못닿음말).catch(() => undefined);
    }
  }
}

/**
 * 원하지 않게 된 예약을 푼다. 시작 전이면 취소하고, FAILED 줄은 CANCELLED 로 바꿔 카드 · 알림에서 뺀다.
 * 켜진 세트는 시작했거나 1분 안에 시작할 줄(OK · FAILED 모두)을 두고 그날 회차가 쓴다 — 예약하지 못한 날의 FAILED 는 회차가 예약 없이 실행한 근거다.
 * 꺼진 세트는 취소부터 해 보고, VISION 이 이미 시작했다고 하면 번호표로 반납한다. 실행 중인 회차의 예약은 둔다
 */
async function 남은예약풀기(c: 질의, setId: number, 켜짐: boolean, 남은: readonly 예약줄[], 팜: string, 토큰: string | undefined, 로그: 로그): Promise<void> {
  for (const r of 남은) {
    if (r.state === 'CANCELLED' || r.끝남 || (켜짐 && r.시작함)) continue;
    try {
      if (r.state === 'OK' && r.visionId !== null) {
        if (r.시작함) {
          const 실행중 = await c.query("SELECT 1 FROM sched_occurrence WHERE set_id = $1 AND planned_on = $2 AND state = 'RUNNING'", [setId, r.on]);
          if (실행중.rowCount !== 0) continue;
        }
        // ponytail: 반납 실패는 폰을돌려준다가 로그만 남긴다 — 못 풀면 예약 종료(최대 4시간)까지 묶인다
        if ((await 예약취소(팜, 토큰, r.visionId)) === 'started') await 폰을돌려준다(팜, r.serial, fetch, 토큰, 예약번호표(r.id));
      }
      await c.query("UPDATE sched_reservation SET state = 'CANCELLED', reason = NULL, tried_at = now() WHERE id = $1", [r.id]);
    } catch (err) {
      if (!(err instanceof 팜못닿음)) throw err;
      // 다음 1분 점검이 이 세트의 남은 줄을 다시 본다
      로그(`[sched] 세트 ${String(setId)} 예약 ${String(r.id)} 을 취소하지 못했다: ${err.message}`);
      return;
    }
  }
}

/**
 * 1분 점검 — 켜진 예약 세트와 아직 풀지 않은 예약이 남은 세트를 맞춘다. 14일 끝 날을 이어서 예약하고, 호환성 세트 디바이스가 바뀐 것을 따라가고,
 * FAILED 날을 10분마다 다시 해 본다. 세트마다 줄을 잠그고 본다 — 저장이 잡고 있으면 이번에는 건너뛴다
 */
export async function 예약점검(로그: 로그): Promise<void> {
  if (팜주소() === undefined) return;
  const 세트들 = await pool.query<{ id: string }>(
    `SELECT s.id FROM sched_set s
      WHERE (s.is_on AND s.device_serials IS NOT NULL)
         OR EXISTS (SELECT 1 FROM sched_reservation r WHERE r.set_id = s.id AND r.state <> 'CANCELLED' AND r.starts_at + r.minutes * interval '1 minute' > now())
      ORDER BY s.id`,
  );
  for (const { id } of 세트들.rows) {
    const c = await pool.connect();
    try {
      await c.query('BEGIN');
      const 잠금 = await c.query('SELECT 1 FROM sched_set WHERE id = $1 FOR UPDATE SKIP LOCKED', [id]);
      if (잠금.rowCount !== 0) await 예약맞추기(c, Number(id), '점검', 로그);
      await c.query('COMMIT');
    } catch (err) {
      await c.query('ROLLBACK');
      로그(`[sched] 세트 ${id} 디바이스 예약을 맞추지 못했다: ${글(err)}`);
    } finally {
      c.release();
    }
  }
}

/** 세트줄 reserve.failed — 오늘(세트 시간대)부터 예약하지 못한 날과 VISION 거절 문장 */
export async function 예약실패들(setIds: readonly number[]): Promise<Map<number, { on: string; reason: string }[]>> {
  const r = await pool.query<{ set_id: string; planned_on: string; reason: string | null }>(
    `SELECT r.set_id, to_char(r.planned_on, 'YYYY-MM-DD') AS planned_on, r.reason FROM sched_reservation r JOIN sched_set s ON s.id = r.set_id
      WHERE r.set_id = ANY($1::bigint[]) AND r.state = 'FAILED' AND r.planned_on >= (now() AT TIME ZONE s.tz)::date
      ORDER BY r.planned_on, r.serial`,
    [setIds],
  );
  const 표 = new Map<number, { on: string; reason: string }[]>();
  for (const x of r.rows) 표.set(Number(x.set_id), [...(표.get(Number(x.set_id)) ?? []), { on: x.planned_on, reason: x.reason ?? '' }]);
  return 표;
}

export interface 풀예약 { id: number; serial: string; visionId: string }

/**
 * 지울 빈 프로젝트의 정기 실행 세트가 해 둔 앞으로의 예약. 세트를 지우는 트랜잭션 안에서 읽고, 커밋한 뒤 프로젝트예약풀기에 넘긴다 —
 * 커밋 전에 취소하면 트랜잭션이 되돌아갈 때 세트는 남고 예약만 사라진다
 */
export async function 프로젝트예약들(c: 질의, projectId: number): Promise<풀예약[]> {
  if (팜주소() === undefined) return [];
  const r = await c.query<{ id: string; serial: string; vision_id: string }>(
    `SELECT r.id, r.serial, r.vision_id FROM sched_reservation r JOIN sched_set s ON s.id = r.set_id
      WHERE s.project_id = $1 AND r.state = 'OK' AND r.vision_id IS NOT NULL AND r.starts_at + r.minutes * interval '1 minute' > now()
        AND NOT EXISTS (SELECT 1 FROM service WHERE project_id = $1)
        -- 실행 중인 회차의 예약은 두고 예약 종료에 풀리게 한다 — 반납하면 그 디바이스로 실행 중인 케이스가 끊긴다
        AND NOT EXISTS (SELECT 1 FROM sched_occurrence o WHERE o.set_id = r.set_id AND o.planned_on = r.planned_on AND o.state = 'RUNNING')`,
    [projectId],
  );
  return r.rows.map((x) => ({ id: Number(x.id), serial: x.serial, visionId: x.vision_id }));
}

/**
 * 지운 프로젝트의 예약을 푼다 — 남겨 두면 15분 미사용 해제가 없어 14일까지 디바이스가 묶인다. 시작한 예약은 번호표로 반납한다.
 * 닿지 못해도 옮기기는 막지 않고 풀지 못한 예약 id 를 로그에 남긴다 (인증 §7 PATCH /api/settings/services/:id)
 */
export async function 프로젝트예약풀기(예약들: readonly 풀예약[], 로그: 로그 = console.error): Promise<void> {
  const 팜 = 팜주소();
  if (팜 === undefined || 예약들.length === 0) return;
  const 토큰 = await 서버팜토큰();
  for (const x of 예약들) {
    try {
      if ((await 예약취소(팜, 토큰, x.visionId)) === 'started') await 폰을돌려준다(팜, x.serial, fetch, 토큰, 예약번호표(x.id));
    } catch (err) {
      로그(`[sched] 지운 프로젝트의 Device VISION 예약 ${x.visionId} 를 취소하지 못했다: ${글(err)}`);
    }
  }
}
