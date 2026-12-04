// 알림의 디바이스 예약 실패 줄 — 정기 실행 예약 표(sched_reservation)의 FAILED 를 세트 · 날짜마다 한 줄로 묶는다 (도메인/정기실행 §3.16 "디바이스 예약" · 공통/3-공유계약 §7.1 reserveFails)
// 따로 저장하는 알림 표가 없다. 다시 예약되거나 날짜가 지나거나 세트가 꺼지면 예약 표가 바뀌어 줄이 저절로 사라진다

export interface 예약실패줄 {
  kind: 'sched_reserve';
  projectId: number;
  projectName: string;
  setId: number;
  setName: string;
  plannedOn: string;
  at: string;
  serials: string[];
  /** 그 묶음 첫 줄의 Device VISION 거절 문장 */
  reason: string;
}

/** 프로젝트들은 이 사람이 실행 read 이상인 프로젝트다. 기준 날은 reserve.ts 예약실패들 과 같이 세트 시간대의 오늘이다 */
export async function 예약실패알림(프로젝트번호들: readonly number[]): Promise<예약실패줄[]> {
  if (프로젝트번호들.length === 0) return [];
  const { pool } = await import('../db/index.js');
  const r = await pool.query<{ project_id: string; project_name: string; set_id: string; set_name: string; planned_on: string; at: string; serials: string[]; reasons: (string | null)[] }>(
    `SELECT p.id AS project_id, p.name AS project_name, s.id AS set_id, s.name AS set_name, to_char(r.planned_on, 'YYYY-MM-DD') AS planned_on,
            to_char(s.at, 'HH24:MI') AS at, array_agg(r.serial ORDER BY r.serial) AS serials, array_agg(r.reason ORDER BY r.serial) AS reasons
       FROM sched_reservation r JOIN sched_set s ON s.id = r.set_id JOIN project p ON p.id = s.project_id
      WHERE s.project_id = ANY($1::bigint[]) AND s.is_on AND r.state = 'FAILED' AND r.planned_on >= (now() AT TIME ZONE s.tz)::date
      GROUP BY p.id, p.name, s.id, s.name, s.at, r.planned_on
      ORDER BY r.planned_on, s.at, s.id`,
    [프로젝트번호들],
  );
  return r.rows.map((x) => ({
    kind: 'sched_reserve',
    projectId: Number(x.project_id),
    projectName: x.project_name,
    setId: Number(x.set_id),
    setName: x.set_name,
    plannedOn: x.planned_on,
    at: x.at,
    serials: x.serials,
    reason: x.reasons[0] ?? '',
  }));
}
