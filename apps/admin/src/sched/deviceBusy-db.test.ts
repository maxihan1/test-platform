// 마법사 4단계의 디바이스 예약 충돌 읽기(GET /api/sched/device-busy)를 실제 DB 와 가짜 Device VISION 예약 목록으로 본다 (DRS-F2-05)
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { 예약차림 } from './reserveFixture.js';

const 연결 = process.env.DATABASE_URL;
const 시간 = 3_600_000;
const 하루 = 24 * 시간;

describe.skipIf(연결 === undefined)('정기 실행 디바이스 예약 충돌 읽기', { timeout: 60_000 }, () => {
  const { 차림, 팜상태, 부르기, 기본, 만들기, 준비, 비우기, 정리 } = 예약차림('XKU');
  const 예약 = (id: string, serial: string, start: number, end: number, 나머지: object = {}) => ({ id, serial, owner: 'kim', start, end, mine: false, state: 'waiting', ...나머지 });
  const 읽기 = (쿼리: string, 프로젝트 = 차림.프로젝트) => 부르기('GET', `/api/sched/device-busy?projectId=${프로젝트}&${쿼리}`);
  const 매일 = 'serials=XKU-D1,XKU-D2&at=03:00&tz=Asia%2FSeoul&minutes=60&days=0,1,2,3,4,5,6';
  /** 서울 기준 며칠 뒤 날짜 */
  const 서울날 = (며칠: number) => new Date(Date.now() + 며칠 * 하루 + 9 * 시간).toISOString().slice(0, 10);

  beforeAll(준비);
  beforeEach(비우기);
  afterAll(정리);

  it('다른 예약과 맞물리는 디바이스만 싣고, 끝난 예약 · 다른 디바이스 · 이미 지난 예약은 뺀다. 지금부터 14일을 읽는다', async () => {
    const 지금 = Date.now();
    팜상태.목록 = [
      예약('r1', 'XKU-D1', 지금 + 시간, 지금 + 5 * 하루, { owner: 'park' }),
      예약('r2', 'XKU-D2', 지금 + 시간, 지금 + 5 * 하루, { state: 'cancelled' }),
      예약('r3', 'XKU-D3', 지금 + 시간, 지금 + 5 * 하루),
      예약('r4', 'XKU-D2', 지금 - 3 * 시간, 지금 - 시간),
    ];
    const res = await 읽기(매일);
    expect(res.statusCode, res.body).toBe(200);
    expect(res.json()).toEqual({ conflicts: [{ serial: 'XKU-D1', from: new Date(지금 + 시간).toISOString(), to: new Date(지금 + 5 * 하루).toISOString(), owner: 'park' }] });
    const 조회 = new URL(팜상태.조회들[0]!, 'http://x').searchParams;
    expect(Number(조회.get('to')) - Number(조회.get('from'))).toBe(14 * 하루);
  });

  it('한 번만 세트는 그날 구간 하나만 본다 — 끝이 구간 시작과 같은 예약은 맞물리지 않는다', async () => {
    const 날 = 서울날(3);
    const 시작 = Date.parse(`${날}T12:00:00+09:00`);
    팜상태.목록 = [예약('r1', 'XKU-D1', 시작 + 30 * 60_000, 시작 + 90 * 60_000), 예약('r2', 'XKU-D2', 시작 - 시간, 시작), 예약('r3', 'XKU-D1', 시작 + 하루, 시작 + 하루 + 시간)];
    const res = await 읽기(`serials=XKU-D1,XKU-D2&at=12:00&tz=Asia%2FSeoul&minutes=60&onceOn=${날}`);
    expect((res.json() as { conflicts: { serial: string }[] }).conflicts.map((x) => x.serial)).toEqual(['XKU-D1']);
  });

  it('여러 회차와 맞물린 예약도 한 번만 싣고, setId 를 주면 그 세트가 이미 해 둔 예약은 뺀다', async () => {
    const id = await 만들기(기본({ devices: ['XKU-D1'] }));
    const 내예약 = [...팜상태.예약들.keys()][0]!;
    const 지금 = Date.now();
    팜상태.목록 = [예약('남', 'XKU-D1', 지금 + 시간, 지금 + 12 * 하루), 예약(내예약, 'XKU-D1', 지금 + 시간, 지금 + 2 * 하루)];
    expect(((await 읽기(매일)).json() as { conflicts: unknown[] }).conflicts).toHaveLength(2);
    const 뺀 = (await 읽기(`${매일}&setId=${id}`)).json() as { conflicts: { to: string }[] };
    expect(뺀.conflicts.map((x) => x.to)).toEqual([new Date(지금 + 12 * 하루).toISOString()]);
  });

  it('setId 를 주면 그 세트가 같은 시각 · 길이로 해 보다 거절된 날은 뺀다 — 저장이 그날을 다시 예약하지 않아 이름만 고쳐도 막히지 않게. owner 가 없는 예약도 읽는다', async () => {
    const id = await 만들기(기본({ devices: ['XKU-D1'] }));
    const 줄 = (await 차림.pool.query<{ id: string; starts_at: Date }>('SELECT id, starts_at FROM sched_reservation WHERE set_id = $1 ORDER BY starts_at LIMIT 1', [id])).rows[0]!;
    await 차림.pool.query("UPDATE sched_reservation SET state = 'FAILED', vision_id = NULL, reason = '다른 예약' WHERE id = $1", [줄.id]);
    const 시작 = 줄.starts_at.getTime();
    const { owner: _없음, ...주인없음 } = 예약('남', 'XKU-D1', 시작, 시작 + 시간);
    팜상태.목록 = [주인없음];
    const 그대로 = (await 읽기(`${매일}&setId=${id}`)).json() as { conflicts: unknown[] };
    expect(그대로.conflicts).toEqual([]);
    const 남의세트 = (await 읽기(매일)).json() as { conflicts: { owner: string }[] };
    expect(남의세트.conflicts.map((x) => x.owner)).toEqual(['']);
    // 길이를 바꾸면 그날도 다시 예약하므로 막는다
    const 길이바꿈 = (await 읽기(`${매일.replace('minutes=60', 'minutes=90')}&setId=${id}`)).json() as { conflicts: unknown[] };
    expect(길이바꿈.conflicts).toHaveLength(1);
  });

  it('쿼리가 틀리면 400, 시간대를 모르면 400, 다른 프로젝트면 403이다', async () => {
    for (const 쿼리 of [
      'serials=XKU-D1&at=03:00&tz=Asia%2FSeoul&minutes=60',
      `serials=XKU-D1&at=03:00&tz=Asia%2FSeoul&minutes=60&days=1&onceOn=${서울날(3)}`,
      'serials=XKU-D1&at=3:00&tz=Asia%2FSeoul&minutes=60&days=1',
      'serials=XKU-D1&at=03:00&tz=Asia%2FSeoul&minutes=45&days=1',
      'serials=XKU-D1&at=03:00&tz=Asia%2FSeoul&minutes=60&days=7',
      'serials=&at=03:00&tz=Asia%2FSeoul&minutes=60&days=1',
      'serials=XKU-D1&at=03:00&tz=Asia%2FSeoul&minutes=60&onceOn=2026-13-01',
    ]) expect((await 읽기(쿼리)).statusCode, 쿼리).toBe(400);
    expect((await 읽기('serials=XKU-D1&at=03:00&tz=Mars%2FBase&minutes=60&days=1')).statusCode).toBe(400);
    expect((await 부르기('GET', `/api/sched/device-busy?${매일}`)).statusCode).toBe(400);
    expect((await 읽기(매일, 차림.옮길프로젝트)).statusCode).toBe(403);
  });

  it('Device VISION 에 닿지 못하거나 주소가 없거나 응답 형태가 틀리면 502 FARM_UNREACHABLE 이다', async () => {
    팜상태.고장 = true;
    const 고장 = await 읽기(매일);
    expect([고장.statusCode, 고장.json()]).toEqual([502, { error: 'FARM_UNREACHABLE' }]);
    팜상태.고장 = false;
    팜상태.목록 = [{ id: 'r1', serial: 'XKU-D1' }];
    expect((await 읽기(매일)).statusCode).toBe(502);
    팜상태.목록 = [];
    expect((await 읽기(매일)).statusCode).toBe(200);
    const 주소 = process.env.DEVICE_FARM_URL;
    delete process.env.DEVICE_FARM_URL;
    try {
      expect((await 읽기(매일)).statusCode).toBe(502);
    } finally {
      process.env.DEVICE_FARM_URL = 주소;
    }
  });
});
