// 정기 실행 디바이스 예약의 1분 점검 · 끄기의 시작한 예약 · 프로젝트 삭제를 실제 DB 와 가짜 Device VISION 으로 본다 (DRS-F2-03)
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { 예약차림 } from './reserveFixture.js';

const 연결 = process.env.DATABASE_URL;

describe.skipIf(연결 === undefined)('정기 실행 디바이스 예약 점검 · 풀기', { timeout: 60_000 }, () => {
  const { 차림, 팜상태, 부르기, 기본, 줄들, 만들기, 준비, 비우기, 정리 } = 예약차림('XKW');
  const 점검 = async () => (await import('./reserve.js')).예약점검(() => undefined);
  const 시각바꾸기 = (id: string, 식: string) => 차림.pool.query(`UPDATE sched_reservation SET starts_at = ${식} WHERE id = $1`, [id]);
  const 회차실행중 = (setId: number, 날: string) =>
    차림.pool.query("INSERT INTO sched_occurrence (set_id, planned_on, planned_at, state, started_at) VALUES ($1, $2, now(), 'RUNNING', now())", [setId, 날]);

  beforeAll(준비);
  beforeEach(비우기);
  afterAll(정리);

  it('비어 있는 날을 이어서 예약하고, 거절되면 FAILED 로 남겨 세트줄에 보이고, 10분 뒤 다시 해 본다', async () => {
    const id = await 만들기(기본());
    await 차림.pool.query('DELETE FROM sched_reservation WHERE id = $1', [(await 줄들(id)).at(-1)!.id]);
    팜상태.거절 = () => 'park 의 예약 과 겹칩니다';
    await 점검();
    const 실패 = (await 줄들(id)).filter((r) => r.state === 'FAILED');
    expect(실패.map((r) => r.reason)).toEqual(['park 의 예약 과 겹칩니다']);
    const 세트 = (await 부르기('GET', `/api/sched/sets/${id}`)).json() as { reserve: { state: string; failed: unknown[] } };
    expect(세트.reserve).toEqual({ state: 'FAILED', failed: [{ on: 실패[0]!.planned_on, reason: 'park 의 예약 과 겹칩니다' }] });

    팜상태.거절 = () => null;
    await 점검();
    expect((await 줄들(id)).filter((r) => r.state === 'FAILED')).toHaveLength(1);
    await 차림.pool.query("UPDATE sched_reservation SET tried_at = now() - interval '11 minutes' WHERE set_id = $1", [id]);
    await 점검();
    expect((await 줄들(id)).every((r) => r.state === 'OK')).toBe(true);
  });

  it('닿지 못하면 새로 추가한 날을 사유와 함께 FAILED 로 남기고 다음 점검에 이어 간다', async () => {
    const id = await 만들기(기본());
    await 차림.pool.query('DELETE FROM sched_reservation WHERE id = $1', [(await 줄들(id)).at(-1)!.id]);
    팜상태.고장 = true;
    await 점검();
    expect((await 줄들(id)).filter((r) => r.state === 'FAILED').map((r) => r.reason)).toEqual(['Device VISION 에 닿지 못했습니다']);
  });

  it('켜진 세트에서 곧 시작할 FAILED 날은 그대로 둔다 — 회차가 예약 없이 실행한 근거다', async () => {
    const id = await 만들기(기본());
    const 첫 = (await 줄들(id))[0]!;
    // 회차 시각이 30초 남은 줄로 만든다. 날짜는 원하는 자리에 없는 어제로 둬 1분 점검이 남은 줄로 본다
    await 차림.pool.query(
      `UPDATE sched_reservation SET state = 'FAILED', reason = 'kim 의 예약 과 겹칩니다', vision_id = NULL,
              planned_on = (now() AT TIME ZONE 'Asia/Seoul')::date - 1, starts_at = now() + interval '30 seconds' WHERE id = $1`,
      [첫.id],
    );
    await 점검();
    expect((await 줄들(id)).find((r) => r.id === 첫.id)).toMatchObject({ state: 'FAILED', reason: 'kim 의 예약 과 겹칩니다' });
  });

  it('호환성 줄의 호환성 세트 디바이스도 같이 예약하고, 호환성 세트 디바이스를 바꾸면 점검이 따라간다', async () => {
    const id = await 만들기(기본({ items: [{ kind: 'FN', service: 'XKW', tcIds: null }, { kind: 'COMPAT', compatSetId: 차림.호환성세트 }] }));
    expect(new Set((await 줄들(id)).map((r) => r.serial))).toEqual(new Set(['XKW-D1', 'XKW-C1']));
    await 차림.pool.query(`UPDATE compat_set SET devices = '[{"serial":"XKW-C2","model":"m","name":"n"}]' WHERE id = $1`, [차림.호환성세트]);
    try {
      await 점검();
      const 표 = await 줄들(id);
      expect(new Set(표.filter((r) => r.state === 'OK').map((r) => r.serial))).toEqual(new Set(['XKW-D1', 'XKW-C2']));
      expect(표.filter((r) => r.serial === 'XKW-C1').every((r) => r.state === 'CANCELLED')).toBe(true);
    } finally {
      await 차림.pool.query(`UPDATE compat_set SET devices = '[{"serial":"XKW-C1","model":"m","name":"n"}]' WHERE id = $1`, [차림.호환성세트]);
    }
  });

  it('다른 디바이스 줄과 같이 담아도 PC 게임(Windows) 호환성 세트의 PC 는 예약하지 않는다', async () => {
    const { pool } = 차림;
    await pool.query(`UPDATE service SET kind = 'GAME', game_platform = 'windows' WHERE id = $1`, [차림.웹앱]);
    await pool.query(`UPDATE compat_set SET service_id = $2 WHERE id = $1`, [차림.호환성세트, 차림.웹앱]);
    try {
      const id = await 만들기(기본({
        envs: [{ service: 'XKW', env: 'qa' }, { service: 'XKWW', env: 'qa' }],
        items: [{ kind: 'FN', service: 'XKW', tcIds: null }, { kind: 'COMPAT', compatSetId: 차림.호환성세트 }],
      }));
      expect(new Set((await 줄들(id)).map((r) => r.serial))).toEqual(new Set(['XKW-D1']));
    } finally {
      await pool.query(`UPDATE compat_set SET service_id = $2 WHERE id = $1`, [차림.호환성세트, 차림.앱]);
      await pool.query(`UPDATE service SET kind = 'SCREEN', game_platform = NULL WHERE id = $1`, [차림.웹앱]);
    }
  });

  it('끄면 곧 시작할 예약은 취소하고, 이미 시작한 예약은 번호표로 반납하고, 실행 중인 회차의 예약은 둔다', async () => {
    const id = await 만들기(기본());
    const [곧, 시작, 실행중] = await 줄들(id);
    await 시각바꾸기(곧!.id, "now() + interval '30 seconds'");
    await 시각바꾸기(시작!.id, "now() - interval '10 minutes'");
    await 시각바꾸기(실행중!.id, "now() - interval '10 minutes'");
    팜상태.시작한.add(시작!.vision_id!);
    await 회차실행중(id, 실행중!.planned_on);
    expect((await 부르기('PATCH', `/api/sched/sets/${id}`, { isOn: false })).statusCode).toBe(200);
    expect(팜상태.취소들).toContain(곧!.vision_id);
    expect(팜상태.반납들).toEqual([{ serial: 'XKW-D1', ticket: `sched-${시작!.id}` }]);
    const 표 = await 줄들(id);
    expect(표.find((r) => r.id === 실행중!.id)!.state).toBe('OK');
    expect(표.filter((r) => r.id !== 실행중!.id).every((r) => r.state === 'CANCELLED')).toBe(true);
  });

  it('빈 프로젝트를 삭제한 뒤 그 프로젝트 세트의 앞으로의 예약을 취소하고 시작한 예약은 번호표로 반납한다 — 실행 중인 회차 것은 둔다', async () => {
    const { 프로젝트예약들, 프로젝트예약풀기 } = await import('./reserve.js');
    const id = await 만들기(기본());
    const 표 = await 줄들(id);
    await 시각바꾸기(표[0]!.id, "now() - interval '10 minutes'");
    팜상태.시작한.add(표[0]!.vision_id!);
    await 시각바꾸기(표[1]!.id, "now() - interval '10 minutes'");
    await 회차실행중(id, 표[1]!.planned_on);
    await 차림.pool.query('UPDATE service SET project_id = $2 WHERE project_id = $1', [차림.프로젝트, 차림.옮길프로젝트]);
    let 풀예약: Awaited<ReturnType<typeof 프로젝트예약들>> = [];
    try {
      풀예약 = await 프로젝트예약들(차림.pool, 차림.프로젝트);
    } finally {
      await 차림.pool.query('UPDATE service SET project_id = $1 WHERE project_id = $2', [차림.프로젝트, 차림.옮길프로젝트]);
    }
    await 프로젝트예약풀기(풀예약, () => undefined);
    expect(팜상태.반납들).toEqual([{ serial: 'XKW-D1', ticket: `sched-${표[0]!.id}` }]);
    expect(팜상태.취소들.sort()).toEqual(표.slice(2).map((r) => r.vision_id!).sort());
  });
});
