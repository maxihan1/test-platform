// 세트 본문의 디바이스 예약 칸(devices · reserveMinutes) 검사 — 틀리면 400 detail 글 (도메인/정기실행 §7 POST "디바이스 예약" · §3.16 "디바이스 예약")

import { tcId종류 } from '../catalog/rules.js';
import { pool } from '../db/index.js';
import { 팜주소 } from '../execution/farm.js';
import { 최대대수 } from '../execution/multiDevice.js';
import { 디바이스줄인가, 줄앱, type 재료, type 줄 } from './check.js';

/** 이 세트가 디바이스를 예약하나 — Device VISION 이 없는 서버는 예약하지 않고 마법사에 칸이 없다 */
export const 예약하는세트인가 = (줄들: readonly 줄[], 재: 재료): boolean => 팜주소() !== undefined && 줄들.some((x) => 디바이스줄인가(x, 재));

/** 세트 시간대가 UTC 와 30분 단위로 차이 나나 — VISION 예약 시작이 정시 · 30분이라서다 */
async function 시간대맞나(tz: string): Promise<boolean> {
  const r = await pool.query<{ 분: number }>("SELECT round(extract(epoch FROM (now() AT TIME ZONE $1) - (now() AT TIME ZONE 'UTC')) / 60)::int AS 분", [tz]);
  return r.rows[0]!.분 % 30 === 0;
}

// PC 게임(Windows) 호환성 줄은 예약하지 않으니 그 PC 도 대수에 안 센다 (디바이스줄인가)
async function 호환성디바이스들(줄들: readonly 줄[], 재: 재료): Promise<string[]> {
  const 번호들 = 줄들.flatMap((x) => (x.kind === 'COMPAT' && x.compatSetId !== null && 디바이스줄인가(x, 재) ? [x.compatSetId] : []));
  if (번호들.length === 0) return [];
  const r = await pool.query<{ serial: string }>(
    "SELECT DISTINCT d->>'serial' AS serial FROM compat_set cs CROSS JOIN jsonb_array_elements(cs.devices) d WHERE cs.id = ANY($1::bigint[]) AND d->>'serial' IS NOT NULL",
    [번호들],
  );
  return r.rows.map((x) => x.serial);
}

/**
 * 디바이스를 쓰는 기능 · UI 줄이 멀티 디바이스 케이스(devices 2)를 담았나 — 실행 창과 같이 디바이스가 2대 이상이어야 한다.
 * 선택한 케이스가 든 프로시저의 다른 활성 케이스도 본다. 실행이 그 프로시저를 통째로 펼쳐 실행한다(execution/runExec.ts 프로시저로펼친다)
 */
async function 멀티케이스있나(줄들: readonly 줄[], 재: 재료): Promise<boolean> {
  const 앱줄들 = 줄들.flatMap((x) => {
    const a = x.kind === 'FN' || x.kind === 'UI' ? 줄앱(x, 재) : undefined;
    return a !== undefined && 디바이스줄인가(x, 재) ? [{ x, a }] : [];
  });
  if (앱줄들.length === 0) return false;
  const r = await pool.query<{ tc_id: string; same: string[] }>(
    `SELECT m.tc_id, CASE WHEN m.proc_id IS NULL THEN ARRAY[m.tc_id] ELSE ARRAY(SELECT s.tc_id FROM test_case s WHERE s.proc_id = m.proc_id AND s.is_active) END AS same
       FROM test_case m WHERE m.is_active AND m.devices = 2 AND m.tc_id LIKE ANY($1::text[])`,
    [앱줄들.map(({ a }) => `${a.prefix}-%`)],
  );
  return 앱줄들.some(({ x, a }) =>
    r.rows.some(
      ({ tc_id, same }) =>
        tc_id.startsWith(`${a.prefix}-`) && (tcId종류(tc_id) === x.kind || (x.kind === 'FN' && a.procedureMode)) && (x.tcIds === null || same.some((t) => x.tcIds!.includes(t))),
    ),
  );
}

/** 디바이스 예약 칸이 틀린 까닭. 맞으면 null — 예약하는 세트면 둘 다 있고, 아니면 둘 다 없다 */
export async function 예약칸문제(b: { at: string; devices?: string[]; reserveMinutes?: number }, 줄들: readonly 줄[], 재: 재료, tz: string): Promise<string | null> {
  const 보냄 = b.devices !== undefined || b.reserveMinutes !== undefined;
  if (!예약하는세트인가(줄들, 재)) return 보냄 ? 'devices: 디바이스를 쓰는 테스트가 없어 디바이스를 예약하지 않습니다' : null;
  if (b.devices === undefined || b.reserveMinutes === undefined) return 'devices: 디바이스를 쓰는 테스트가 있어 디바이스와 완료 시각을 선택해야 합니다';
  if (!/:(00|30)$/.test(b.at)) return 'at: 디바이스를 예약하는 세트는 시각을 정시나 30분으로 정합니다';
  if (!(await 시간대맞나(tz))) return `tz: ${tz} 는 UTC 와 30분 단위로 맞지 않아 디바이스를 예약하지 못합니다`;
  if (new Set([...b.devices, ...(await 호환성디바이스들(줄들, 재))]).size > 최대대수) return `devices: 디바이스 예약은 호환성 세트 디바이스와 합쳐 ${최대대수}대까지입니다`;
  if (b.devices.length < 2 && (await 멀티케이스있나(줄들, 재))) return 'devices: 멀티 디바이스 케이스가 있어 디바이스를 2대 이상 선택해야 합니다';
  return null;
}
