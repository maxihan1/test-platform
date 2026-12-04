// 정기 실행 회차가 예약한 디바이스를 쓴다 — 실행이 예약 번호표로 사용 시작하고, 회차가 줄 사이에 연장하고 회차가 닫힐 때 반납한다 (도메인/정기실행 §3.16 "디바이스 예약" "회차가 실행할 때")
// 실행 쪽(기능 · UI · E2E · 호환성)과 회차 쪽이 같이 쓴다. 예약을 맞추는 일은 reserve.ts 다

import type { Pool } from 'pg';

import { 새번호표, 잡기를늘린다, 팜주소, 폰을돌려준다 } from '../execution/farm.js';
import { 서버팜토큰 } from '../execution/farmToken.js';
import { 예약번호표, 예약번호표인가, type 회차예약 } from './reserveTicket.js';

// DATABASE_URL 이 없으면 db/index.ts 가 import 때 던진다. 디바이스를 할당하는 실행 코드가 불러 쓰므로 DB 없는 단위 테스트가 돌게 쓸 때 가져온다 (farmToken.ts 와 같다)
async function db(): Promise<Pool> {
  const { pool } = await import('../db/index.js');
  return pool;
}

/** 회차 notes 의 까닭 — 예약하지 못했거나 예약 구간이 지난 뒤 시작해 예약 없이 선택한 디바이스로 실행했다 (§7 달력 notes) */
export const 예약없음 = 'DEVICE_NOT_RESERVED';

// 회차가 그날 예약 구간 안에서 시작했고 예약이 된(OK) 디바이스만 예약 번호표를 쓴다. 구간 밖에서 시작한 회차는 예약하지 못한 날처럼 새 번호표다 (§3.16 "회차가 실행할 때")
const 쓰는예약 = `FROM sched_occurrence o JOIN sched_reservation r ON r.set_id = o.set_id AND r.planned_on = o.planned_on
  WHERE r.state = 'OK' AND r.vision_id IS NOT NULL
    AND r.starts_at <= o.started_at AND o.started_at < r.starts_at + r.minutes * interval '1 minute'`;

async function 예약들(조건: string, 값: number): Promise<{ id: number; serial: string; 끝: Date }[]> {
  const r = await (await db()).query<{ id: string; serial: string; 끝: Date }>(`SELECT r.id, r.serial, r.starts_at + r.minutes * interval '1 minute' AS 끝 ${쓰는예약} AND ${조건}`, [값]);
  return r.rows.map((x) => ({ id: Number(x.id), serial: x.serial, 끝: x.끝 }));
}

/** 실행이 쓸 예약 — 디바이스 번호마다 번호표와 예약 구간 끝. 정기 실행이 아니거나 예약이 없으면 빈 표다 */
export async function 회차예약들(runId: number): Promise<Map<string, 회차예약>> {
  const r = await 예약들('o.id = (SELECT sched_occurrence_id FROM test_run WHERE run_id = $1)', runId);
  return new Map(r.map((x) => [x.serial, { 번호표: 예약번호표(x.id), 끝: x.끝.getTime() }]));
}

/**
 * E2E 의 앱 · 게임 단계가 쓸 세트 디바이스 — 예약한 날은 그 예약 번호표, 아니면 새 번호표다. 예약 번호표의 할당은 회차가 반납한다
 * (시나리오 §3.7 결정 16 · 정기실행 §3.16 "디바이스 예약")
 */
export async function 회차디바이스(runId: number, serial: string): Promise<{ serial: string; 번호표: string; 예약?: 회차예약; 놓기: (토큰: string | undefined) => Promise<void> }> {
  const 예약 = (await 회차예약들(runId)).get(serial);
  const 번호표 = 예약?.번호표 ?? 새번호표();
  const 놓기 = async (토큰: string | undefined): Promise<void> => {
    const 팜 = 팜주소();
    if (팜 !== undefined) await 실행이놓는다(runId, 팜, serial, fetch, 토큰, 번호표);
  };
  return { serial, 번호표, ...(예약 !== undefined && { 예약 }), 놓기 };
}

/**
 * 실행이 예약 디바이스를 다 썼을 때. 회차가 아직 실행 중이면 다음 줄이 쓰도록 두고, 회차가 이미 닫혔으면(6시간 상한) 반납한다 (§3.16 "반납은 … 한 번이다").
 * 예약 번호표가 아니면 바로 반납한다
 */
export async function 실행이놓는다(runId: number, 팜: string, serial: string, 부르기: typeof fetch, 토큰: string | undefined, 번호표: string): Promise<void> {
  if (예약번호표인가(번호표)) {
    const 닫힘 = await (await db()).query(
      "SELECT 1 FROM test_run t JOIN sched_occurrence o ON o.id = t.sched_occurrence_id WHERE t.run_id = $1 AND o.state = 'DONE'",
      [runId],
    );
    if (닫힘.rowCount === 0) return;
  }
  await 폰을돌려준다(팜, serial, 부르기, 토큰, 번호표);
}

/** 1분 점검 — 실행 중인 회차의 예약 디바이스를 연장한다. 줄 사이에는 쥔 실행이 없어 안 늘리면 예약 끝에 Device VISION 이 반납한다. 끝나기 10분 전이 아니면 VISION 이 거절하고 그대로다 */
export async function 회차예약늘리기(occurrenceId: number, 부르기: typeof fetch = fetch): Promise<void> {
  const 팜 = 팜주소();
  if (팜 === undefined) return;
  const 목록 = await 예약들('o.id = $1', occurrenceId);
  if (목록.length === 0) return;
  const 토큰 = await 서버팜토큰();
  for (const x of 목록) await 잡기를늘린다(팜, x.serial, 부르기, 토큰, 예약번호표(x.id));
}

/**
 * 회차를 닫을 때 — 예약 디바이스를 반납해 남은 예약 시간을 푼다. 아직 실행 중인 실행(6시간 상한으로 먼저 닫음)이 있으면 그 실행이 끝날 때 반납한다(실행이놓는다).
 * ponytail: 실행이 끝나는 순간과 회차가 닫히는 순간이 겹치면 둘 다 반납하지 않을 수 있다 — 그때는 마지막 연장(30분) 끝에 Device VISION 이 반납한다
 */
export async function 회차예약반납(occurrenceId: number, 부르기: typeof fetch = fetch): Promise<void> {
  const 팜 = 팜주소();
  if (팜 === undefined) return;
  const 도는 = await (await db()).query("SELECT 1 FROM test_run WHERE sched_occurrence_id = $1 AND status = 'RUNNING' LIMIT 1", [occurrenceId]);
  if (도는.rowCount !== 0) return;
  const 목록 = await 예약들('o.id = $1', occurrenceId);
  if (목록.length === 0) return;
  const 토큰 = await 서버팜토큰();
  for (const x of 목록) await 폰을돌려준다(팜, x.serial, 부르기, 토큰, 예약번호표(x.id));
}

/**
 * 회차 notes 에 DEVICE_NOT_RESERVED 를 남길까. 디바이스를 예약하는 세트인데 그날 쓸 수 있는 예약이 없는 세트 디바이스가 있다 —
 * 예약하지 못한 날(FAILED)이거나 예약 구간이 지난 뒤 시작했다 (§3.16 "예약하지 못한 날")
 */
export async function 예약없이실행하나(occurrenceId: number): Promise<boolean> {
  const r = await (await db()).query<{ 없음: boolean }>(
    `SELECT EXISTS (
       SELECT 1 FROM sched_occurrence o JOIN sched_set s ON s.id = o.set_id CROSS JOIN unnest(s.device_serials) AS d(serial)
        WHERE o.id = $1 AND NOT EXISTS (SELECT 1 ${쓰는예약} AND o.id = $1 AND r.serial = d.serial)
     ) AS 없음`,
    [occurrenceId],
  );
  return r.rows[0]?.없음 ?? false;
}
