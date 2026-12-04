// 정기 실행 회차가 예약한 디바이스를 쓰는 규칙을 실제 DB 와 가짜 Device VISION 으로 본다 — 번호표 고르기 · 반납 시점 · 줄 사이 연장 · DEVICE_NOT_RESERVED (DRS-F2-04)
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { 예약차림 } from './reserveFixture.js';

const 연결 = process.env.DATABASE_URL;

describe.skipIf(연결 === undefined)('정기 실행 회차의 예약 디바이스', { timeout: 60_000 }, () => {
  const { 차림, 팜상태, 기본, 줄들, 만들기, 준비, 비우기, 정리 } = 예약차림('XKY');
  const 옛날 = new Date('2001-05-10T18:30:00Z');
  const 조용히 = { info: () => undefined, error: () => undefined };

  /** 세트를 만들고 첫 예약 줄을 10분 전에 시작한 것으로 바꾼 뒤 그날 RUNNING 회차와 그 회차의 실행 하나를 세운다 */
  async function 실행중회차(몸: object = {}, 실행상태 = 'RUNNING') {
    const setId = await 만들기(기본(몸));
    const 줄 = (await 줄들(setId))[0]!;
    await 차림.pool.query("UPDATE sched_reservation SET starts_at = now() - interval '10 minutes' WHERE id = $1", [줄.id]);
    const occ = Number(
      (await 차림.pool.query<{ id: string }>(
        "INSERT INTO sched_occurrence (set_id, planned_on, planned_at, state, started_at) VALUES ($1, $2, now() - interval '10 minutes', 'RUNNING', now()) RETURNING id",
        [setId, 줄.planned_on],
      )).rows[0]!.id,
    );
    const runId = Number(
      (await 차림.pool.query<{ run_id: string }>(
        `INSERT INTO test_run (title, service_name, tests_repo, triggered_by, env, base_url, status, service_id, kind, origin, sched_occurrence_id)
         VALUES ('XKY 정기', 'XKY', '', '스케줄러', 'qa', 'https://qa.a', $1, $2, 'FN', 'SCHEDULED', $3) RETURNING run_id`,
        [실행상태, 차림.앱, occ],
      )).rows[0]!.run_id,
    );
    return { setId, 줄, occ, runId, 번호표: `sched-${줄.id}` };
  }
  const 실행지우기 = () => 차림.pool.query('DELETE FROM test_run WHERE service_id = $1', [차림.앱]);
  const 회차줄 = async (id: number) =>
    (await 차림.pool.query<{ state: string; notes: unknown[] }>('SELECT state, notes FROM sched_occurrence WHERE id = $1', [id])).rows[0]!;

  beforeAll(준비);
  beforeEach(async () => {
    await 실행지우기();
    await 비우기();
  });
  afterAll(async () => {
    await 실행지우기();
    await 정리();
  });

  it('회차가 예약 구간 안에서 시작했으면 그 디바이스의 예약 번호표와 구간 끝을 주고, 구간이 지난 뒤 시작했으면 주지 않고 예약 없이 실행한다고 본다', async () => {
    const { 회차예약들, 예약없이실행하나 } = await import('./reserveRun.js');
    const { 줄, occ, runId, 번호표 } = await 실행중회차();
    const 예약 = await 회차예약들(runId);
    expect([...예약.keys()]).toEqual(['XKY-D1']);
    expect(예약.get('XKY-D1')!.번호표).toBe(번호표);
    expect(예약.get('XKY-D1')!.끝).toBe(await 구간끝(줄.id));
    expect(await 예약없이실행하나(occ)).toBe(false);

    await 차림.pool.query("UPDATE sched_occurrence SET started_at = now() + interval '2 hours' WHERE id = $1", [occ]);
    expect((await 회차예약들(runId)).size).toBe(0);
    expect(await 예약없이실행하나(occ)).toBe(true);
  });

  it('그날 예약하지 못한(FAILED) 디바이스는 새 번호표로 요청하고 예약 없이 실행한다고 본다', async () => {
    const { 회차예약들, 예약없이실행하나 } = await import('./reserveRun.js');
    const { 줄, occ, runId } = await 실행중회차();
    await 차림.pool.query("UPDATE sched_reservation SET state = 'FAILED', vision_id = NULL, reason = 'kim 의 예약 과 겹칩니다' WHERE id = $1", [줄.id]);
    expect((await 회차예약들(runId)).size).toBe(0);
    expect(await 예약없이실행하나(occ)).toBe(true);
  });

  it('실행이 예약 디바이스를 다 써도 회차가 실행 중이면 반납하지 않고, 회차가 이미 닫혔으면 예약 번호표로 반납한다. 다른 번호표는 바로 반납한다', async () => {
    const { 실행이놓는다 } = await import('./reserveRun.js');
    const { occ, runId, 번호표 } = await 실행중회차();
    const 팜 = process.env.DEVICE_FARM_URL!;
    await 실행이놓는다(runId, 팜, 'XKY-D1', fetch, undefined, 번호표);
    expect(팜상태.반납들).toEqual([]);
    await 실행이놓는다(runId, 팜, 'XKY-D2', fetch, undefined, 'uuid-1');
    expect(팜상태.반납들).toEqual([{ serial: 'XKY-D2', ticket: 'uuid-1' }]);

    await 차림.pool.query("UPDATE sched_occurrence SET state = 'DONE', finished_at = now() WHERE id = $1", [occ]);
    await 실행이놓는다(runId, 팜, 'XKY-D1', fetch, undefined, 번호표);
    expect(팜상태.반납들.at(-1)).toEqual({ serial: 'XKY-D1', ticket: 번호표 });
  });

  it('회차를 닫을 때 예약 디바이스를 예약 번호표로 반납한다 — 아직 실행 중인 실행이 있으면 그 실행이 끝날 때 반납하게 둔다', async () => {
    const { 회차예약반납 } = await import('./reserveRun.js');
    const { occ, runId, 번호표 } = await 실행중회차();
    await 회차예약반납(occ);
    expect(팜상태.반납들).toEqual([]);
    await 차림.pool.query("UPDATE test_run SET status = 'FINISHED' WHERE run_id = $1", [runId]);
    await 회차예약반납(occ);
    expect(팜상태.반납들).toEqual([{ serial: 'XKY-D1', ticket: 번호표 }]);
  });

  it('1분 점검은 실행 중인 회차의 예약 디바이스를 연장하고, 마지막 줄이 끝나 회차를 닫으면 반납한다', async () => {
    const { occ, setId, 번호표 } = await 실행중회차({}, 'FINISHED');
    // 줄은 대상 서버가 없어 빠지고 회차가 닫힌다 — 실행을 만들지 않고 연장 · 반납만 본다
    await 차림.pool.query("UPDATE sched_set_env SET env = '없는서버' WHERE set_id = $1", [setId]);
    await (await import('./runner.js')).정기실행점검(조용히, 옛날);
    expect(팜상태.연장들).toEqual([{ serial: 'XKY-D1', ticket: 번호표 }]);
    expect(팜상태.반납들).toEqual([{ serial: 'XKY-D1', ticket: 번호표 }]);
    expect(await 회차줄(occ)).toEqual({ state: 'DONE', notes: [{ kind: 'FN', service: 'XKY', reason: 'ENV_GONE' }] });
  });

  it('그날 예약하지 못했으면 회차 notes 에 DEVICE_NOT_RESERVED 를 첫 줄과 함께 남긴다', async () => {
    const { 줄, occ, setId } = await 실행중회차({}, 'FINISHED');
    await 차림.pool.query("UPDATE sched_reservation SET state = 'FAILED', vision_id = NULL, reason = 'kim 의 예약 과 겹칩니다' WHERE id = $1", [줄.id]);
    await 차림.pool.query("UPDATE sched_set_env SET env = '없는서버' WHERE set_id = $1", [setId]);
    await (await import('./runner.js')).정기실행점검(조용히, 옛날);
    expect(팜상태.반납들).toEqual([]);
    expect((await 회차줄(occ)).notes).toEqual([
      { kind: null, service: null, reason: 'DEVICE_NOT_RESERVED' },
      { kind: 'FN', service: 'XKY', reason: 'ENV_GONE' },
    ]);
  });

  async function 구간끝(id: string): Promise<number> {
    const r = (await 차림.pool.query<{ starts_at: Date; minutes: number }>('SELECT starts_at, minutes FROM sched_reservation WHERE id = $1', [id])).rows[0]!;
    return r.starts_at.getTime() + r.minutes * 60_000;
  }
});
