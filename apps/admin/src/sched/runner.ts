// 정기 실행 1분 점검 — 회차를 세우고 프로젝트마다 하나씩 줄 세워 줄 차례로 실행을 만든다 (도메인/정기실행 §3.16 「회차」)
// HTTP 를 거치지 않는다 — 로그인 없이 실행을 시키는 문을 내지 않으려고 admin 프로세스 안에서 만든다 (도메인/인증 §7 「인증 적용 범위」)

import type { FastifyInstance } from 'fastify';

import { pool } from '../db/index.js';
import { 빠른기간 } from '../reporting/qaProjectReportShape.js';
import { 안정화집계를맡긴다 } from '../stability/aggregate.js';
import { 줄앱 } from './check.js';
import { 줄돌리기 } from './make.js';
import { 예약점검 } from './reserve.js';
import { 예약없음, 예약없이실행하나, 회차예약늘리기, 회차예약반납 } from './reserveRun.js';
import { 세트들읽기, 재료읽기, type 세트 } from './store.js';

export interface 로그 {
  info: (말: string) => void;
  error: (말: string) => void;
}

const 글 = (err: unknown) => (err instanceof Error ? err.message : String(err));

/**
 * 그날 회차를 세운다. 켜짐 · 오늘(세트 시간대)이 반복에 듦 · 지금이 정한 시각부터 1시간 안(자정을 넘지 않는다) · 정한 시각이 마지막 저장 뒤.
 * 그날 하나는 UNIQUE 가 막는다. 지금은 DB 시계다 — 실행의 started_at 도 DB 가 적는다 (§3.16 「회차를 세운다」 · 공통/6-인프라 §9.2)
 */
export async function 회차세우기(지금: Date | null = null): Promise<number> {
  const r = await pool.query(
    `WITH 기준 AS (SELECT COALESCE($1::timestamptz, now()) AS t),
          세트 AS (SELECT s.id, s.at, s.tz, s.days, s.once_on, s.updated_at, (기준.t AT TIME ZONE s.tz) AS 현지 FROM sched_set s, 기준 WHERE s.is_on)
     INSERT INTO sched_occurrence (set_id, planned_on, planned_at)
     SELECT id, 현지::date, (현지::date + at) AT TIME ZONE tz FROM 세트
      WHERE 현지::time - at >= interval '0' AND 현지::time - at < interval '1 hour'
        AND (once_on = 현지::date OR extract(dow FROM 현지)::smallint = ANY(days))
        AND (현지::date + at) AT TIME ZONE tz > updated_at
     ON CONFLICT (set_id, planned_on) DO NOTHING`,
    [지금],
  );
  return r.rowCount ?? 0;
}

/**
 * 프로젝트마다 RUNNING 회차가 없으면 기다리는 회차 가운데 정한 시각이 가장 이른 것(같으면 세트 번호 차례)을 시작한다.
 * 프로젝트 줄을 잠그고 본다 — 회차에 프로젝트 칸이 없어 DB 가 「프로젝트마다 하나」를 못 건다 (공통/4-데이터모델 「정기 실행 표」)
 */
export async function 회차시작(): Promise<void> {
  const 프로젝트 = await pool.query<{ project_id: string }>(
    "SELECT DISTINCT s.project_id FROM sched_occurrence o JOIN sched_set s ON s.id = o.set_id WHERE o.state = 'QUEUED'",
  );
  for (const { project_id } of 프로젝트.rows) {
    const c = await pool.connect();
    try {
      await c.query('BEGIN');
      await c.query('SELECT 1 FROM project WHERE id = $1 FOR UPDATE', [project_id]);
      await c.query(
        `UPDATE sched_occurrence SET state = 'RUNNING', started_at = now()
          WHERE id = (SELECT o.id FROM sched_occurrence o JOIN sched_set s ON s.id = o.set_id
                       WHERE s.project_id = $1 AND o.state = 'QUEUED' ORDER BY o.planned_at, o.set_id LIMIT 1)
            AND NOT EXISTS (SELECT 1 FROM sched_occurrence o JOIN sched_set s ON s.id = o.set_id WHERE s.project_id = $1 AND o.state = 'RUNNING')`,
        [project_id],
      );
      await c.query('COMMIT');
    } catch (err) {
      await c.query('ROLLBACK');
      throw err;
    } finally {
      c.release();
    }
  }
}

type 남길말 = { kind: string | null; service: string | null; reason: string };

/**
 * 도는 회차가 시작할 때 읽은 세트와 실행을 만든 마지막 줄. 이미 시작한 회차는 고친 세트를 안 쓴다 (§3.16 「고친 내용」).
 * 만든 줄을 cur_seq 보다 먼저 여기 적어 두면 cur_seq 를 못 적은 점검(DB 순간 끊김) 뒤에도 같은 줄을 다시 만들지 않는다.
 * ponytail: 프로세스 메모리라 관리 서버가 다시 켜지면 비고 그때는 지금 세트를 읽는다 — 재기동과 회차 도중 고치기가 겹칠 때만 줄이 밀린다. 회차에 세트 사본 칸이 생기면 그리로 옮긴다
 */
const 회차기억 = new Map<number, { set: 세트; 만든: number }>();

async function 닫기(id: number, 말: 남길말 | null): Promise<void> {
  회차기억.delete(id);
  await pool.query(
    "UPDATE sched_occurrence SET state = 'DONE', finished_at = now(), notes = notes || $2::jsonb WHERE id = $1 AND state = 'RUNNING'",
    [id, JSON.stringify(말 === null ? [] : [말])],
  );
  // 예약 디바이스는 회차가 끝날 때 한 번 반납해 남은 예약 시간을 푼다. 못 해도 회차는 닫는다 — 예약 끝(연장했으면 그 끝)에 Device VISION 이 반납한다 (§3.16 "반납은 … 한 번이다")
  await 회차예약반납(id).catch((err: unknown) => console.error(`[sched] 회차 ${String(id)} 의 예약 디바이스를 반납하지 못했다: ${글(err)}`));
  // 기준 세트 회차를 닫으면 안정화 집계를 맡긴다 — 실행이 끝날 때마다 부르는 집계는 회차가 도는 동안 기다리기만 했다 (§3.16 「회차가 끝난다」)
  const r = await pool.query<{ run_id: string }>(
    `SELECT max(r.run_id) AS run_id FROM test_run r JOIN sched_occurrence o ON o.id = r.sched_occurrence_id JOIN sched_set s ON s.id = o.set_id
      WHERE o.id = $1 AND s.is_base AND r.kind IN ('UI', 'FN')`,
    [id],
  );
  if (r.rows[0]?.run_id != null) void 안정화집계를맡긴다(Number(r.rows[0].run_id));
}

/**
 * 리포트 일정 회차 — 프로젝트 QA 리포트 하나를 만들고 닫는다. 기간은 회차 날까지의 이번 주 · 이번 달, 시간대는 세트 것이다.
 * 만들고 닫기 전에 서버가 꺼졌으면 이미 있는 리포트를 두고 닫기만 한다 (§3.16 「리포트 일정」).
 * 실패하면 시작하고 10분까지는 회차를 열어 두고 다음 점검이 다시 만든다 — DB 가 잠깐 끊긴 것으로 그 주 리포트가 빠지지 않게. 그 뒤에는 닫아 뒤 세트를 막지 않는다.
 * ponytail: 숫자 모으기를 점검 안에서 기다린다 — 그동안 다른 프로젝트 회차가 밀린다. 리포트가 몇 초를 넘기면 회차 밖 일로 뺀다
 */
async function 리포트회차(occ: { id: number; planned_on: string; 오래: boolean }, set: 세트 & { report: 'WEEK' | 'MONTH' }, 로그: 로그): Promise<boolean> {
  const 있음 = await pool.query('SELECT 1 FROM qa_project_report WHERE sched_occurrence_id = $1', [occ.id]);
  let 말: 남길말 | null = null;
  if (있음.rowCount === 0) {
    try {
      // 리포팅 모듈은 성능 모듈과 고리가 있어 쓸 때 부른다
      const { 프로젝트리포트만들기 } = await import('../reporting/qaProjectReport.js');
      const 기간 = 빠른기간(occ.planned_on, set.report === 'MONTH' ? 'month' : 'week');
      const id = await 프로젝트리포트만들기(set.projectId, { ...기간, tz: set.tz }, 'SCHEDULED', '스케줄러', occ.id);
      로그.info(`[sched] 리포트 일정 ${set.name} 회차 ${String(occ.id)} → 프로젝트 리포트 ${String(id)}`);
    } catch (err) {
      로그.error(`[sched] 리포트 일정 ${set.name} 회차 ${String(occ.id)} 리포트를 만들지 못했다: ${글(err)}`);
      if (!occ.오래) return false;
      // 화면 칸 창에 보이는 글이다 — 오류 원문은 서버 로그에만 남긴다
      말 = { kind: null, service: null, reason: '리포트를 만들지 못했습니다' };
    }
  }
  await 닫기(occ.id, 말);
  return true;
}

/**
 * 도는 회차 하나를 한 걸음 민다. cur_seq 는 실행을 만들었거나 건너뛴 마지막 줄이다 — 그 줄의 실행은 회차의 가장 최근 실행이다.
 * 실행이 아직 돌면 기다리고, 끝났으면 다음 줄을 만든다. 빠지거나 못 만든 줄은 까닭을 남기고 바로 다음 줄로 간다 (§3.16 「줄 차례로」)
 */
async function 회차밀기(occ: { id: number; set_id: number; planned_on: string; cur_seq: number | null; 넘김: boolean; 오래: boolean }, 로그: 로그): Promise<boolean> {
  const 기억 = 회차기억.get(occ.id) ?? { set: (await 세트들읽기({ id: occ.set_id }))[0]!, 만든: 0 };
  회차기억.set(occ.id, 기억);
  // 리포트 일정은 실행이 없어 6시간 상한 대상이 아니다 — 서버가 오래 꺼졌다 켜져도 리포트부터 본다
  const { report } = 기억.set;
  if (report !== null) return 리포트회차(occ, { ...기억.set, report }, 로그);
  // 도는 실행은 멈추지 않는다. 실행 하나가 끝나지 않아 프로젝트의 정기 실행이 다 멈추는 것을 막는다 (§3.16 「회차 상한」)
  if (occ.넘김) {
    await 닫기(occ.id, { kind: null, service: null, reason: '6시간이 지나 다음 세트를 이어서 실행했습니다' });
    return true;
  }
  // 줄 사이에는 디바이스를 쥔 실행이 없다 — 예약 디바이스를 회차가 연장한다. 완료 시각을 넘기면 뒤에 다른 예약이 없을 때 30분씩 늘어난다 (§3.16 "완료 시각을 넘기면")
  await 회차예약늘리기(occ.id).catch((err: unknown) => 로그.error(`[sched] 회차 ${String(occ.id)} 의 예약 디바이스를 연장하지 못했다: ${글(err)}`));
  const 지난줄 = Math.max(occ.cur_seq ?? 0, 기억.만든);
  if (지난줄 > 0) {
    const 최근 = await pool.query<{ status: string }>('SELECT status FROM test_run WHERE sched_occurrence_id = $1 ORDER BY run_id DESC LIMIT 1', [occ.id]);
    if (최근.rows[0]?.status === 'RUNNING') return false;
  }
  // 줄에 서서 기다리던 회차도 시작할 때의 세트로 만든다. 빠지는 줄 판정 재료(시나리오 · 대상 서버 …)는 늘 지금 것이다
  const { set } = 기억;
  const 재 = await 재료읽기(set.projectId, set.줄들);
  // 그날 예약 없이 선택한 디바이스로 실행하면 첫 줄과 함께 남긴다 — 예약하지 못한 날이거나 예약 구간이 지난 뒤 시작했다 (§3.16 "예약하지 못한 날")
  let 첫말: 남길말[] = 지난줄 === 0 && (await 예약없이실행하나(occ.id)) ? [{ kind: null, service: null, reason: 예약없음 }] : [];
  for (let seq = 지난줄 + 1; seq <= set.줄들.length; seq += 1) {
    const x = set.줄들[seq - 1]!;
    const 결과 = await 줄돌리기(x, set.고름, 재, { occurrenceId: occ.id, setName: set.name, base: set.isBase, devices: set.devices }, (말) => 로그.error(말));
    // ponytail: 실행을 만든 뒤 cur_seq 를 적기 전에 서버가 꺼지면 다시 켰을 때 그 줄을 한 번 더 만든다 — 줄 번호를 실행에 박는 칸이 생기면 그것으로 짝짓는다
    기억.만든 = seq;
    const 까닭들 = [...(결과.앞말 ?? []), ...('reason' in 결과 ? [결과.reason] : [])];
    const 남김 = [...첫말, ...까닭들.map((reason) => ({ kind: x.kind, service: 줄앱(x, 재)?.prefix ?? null, reason }))];
    첫말 = [];
    await pool.query('UPDATE sched_occurrence SET cur_seq = $2, notes = notes || $3::jsonb WHERE id = $1', [occ.id, seq, JSON.stringify(남김)]);
    if ('runId' in 결과) {
      로그.info(`[sched] 세트 ${set.name} 회차 ${String(occ.id)} 줄 ${String(seq)} → 실행 ${String(결과.runId)}`);
      return false;
    }
    로그.info(`[sched] 세트 ${set.name} 회차 ${String(occ.id)} 줄 ${String(seq)} 건너뜀 — ${결과.reason}`);
  }
  await 닫기(occ.id, null);
  return true;
}

/** 1분마다 부른다. 관리 서버가 다시 켜져도 같은 함수가 RUNNING · QUEUED 회차를 이어 간다 — 지난 시각의 회차는 1시간 창 밖이라 안 선다 */
export async function 정기실행점검(로그: 로그, 지금: Date | null = null): Promise<void> {
  await 회차세우기(지금);
  // 회차가 닫히면 같은 점검에서 다음 회차를 바로 시작한다 — 실행 없이 닫힌 회차 뒤에 1분씩 쉬지 않게. 닫힌 것이 없으면 더 돌 까닭이 없다
  for (let 바퀴 = 0; 바퀴 < 3; 바퀴 += 1) {
    let 닫힘 = false;
    await 회차시작();
    const 도는 = await pool.query<{ id: string; set_id: string; planned_on: string; cur_seq: number | null; 넘김: boolean; 오래: boolean }>(
      `SELECT id, set_id, to_char(planned_on, 'YYYY-MM-DD') AS planned_on, cur_seq, started_at < now() - interval '6 hours' AS 넘김,
              started_at < now() - interval '10 minutes' AS 오래
         FROM sched_occurrence WHERE state = 'RUNNING' ORDER BY planned_at, set_id`,
    );
    for (const o of 도는.rows) {
      try {
        닫힘 = (await 회차밀기({ id: Number(o.id), set_id: Number(o.set_id), planned_on: o.planned_on, cur_seq: o.cur_seq, 넘김: o.넘김, 오래: o.오래 }, 로그)) || 닫힘;
      } catch (err) {
        // 한 회차가 깨져도 다른 프로젝트 회차는 돈다. 다음 점검이 같은 줄을 다시 본다
        로그.error(`[sched] 회차 ${o.id} 를 밀지 못했다: ${글(err)}`);
      }
    }
    if (!닫힘) return;
    const 남음 = await pool.query("SELECT 1 FROM sched_occurrence WHERE state = 'QUEUED' LIMIT 1");
    if (남음.rowCount === 0) return;
  }
}

/** admin 이 뜰 때 건다(app.ts 기동 경로 — 라우트를 띄우는 검사가 진짜 실행을 만들지 않게). 앞 점검이 안 끝났으면 이번 점검은 건너뛴다 */
export function 정기실행켜기(app: FastifyInstance): void {
  const 로그: 로그 = { info: (말) => app.log.info(말), error: (말) => app.log.error(말) };
  let 도는중 = false;
  const 점검 = setInterval(() => {
    if (도는중) return;
    도는중 = true;
    void 정기실행점검(로그)
      .catch((err: unknown) => 로그.error(`[sched] 점검이 깨졌다: ${글(err)}`))
      .finally(() => {
        도는중 = false;
      });
  }, 60_000);
  // 디바이스 예약은 따로 돈다 — Device VISION 이 느려도 회차 시작이 밀리지 않게. 예약하지 못한 날은 예약 없이 선택한 디바이스로 실행한다 (§3.16 "디바이스 예약")
  let 예약중 = false;
  const 예약 = setInterval(() => {
    if (예약중) return;
    예약중 = true;
    void 예약점검((말) => 로그.error(말))
      .catch((err: unknown) => 로그.error(`[sched] 디바이스 예약 점검이 깨졌다: ${글(err)}`))
      .finally(() => {
        예약중 = false;
      });
  }, 60_000);
  app.addHook('onClose', async () => {
    clearInterval(점검);
    clearInterval(예약);
  });
}
