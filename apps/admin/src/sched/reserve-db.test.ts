// 정기 실행 세트를 저장 · 수정 · 켜고 끌 때의 디바이스 예약을 실제 DB 와 가짜 Device VISION 으로 본다 — 14일 예약 · 칸 검사 · 다른 예약이면 저장 안 함 (DRS-F2-03)
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { 예약차림 } from './reserveFixture.js';

const 연결 = process.env.DATABASE_URL;

describe.skipIf(연결 === undefined)('정기 실행 세트 저장 때 디바이스 예약', { timeout: 60_000 }, () => {
  const { 차림, 팜상태, 부르기, 기본, 줄들, 만들기, 준비, 비우기, 정리 } = 예약차림('XKV');
  const 멀티케이스 = 'XKV-FN-001';
  const 단일케이스 = 'XKV-FN-002';
  const 거절말 = async (몸: object) => {
    const res = await 부르기('POST', '/api/sched/sets', 몸);
    expect(res.statusCode, res.body).toBe(400);
    return (res.json() as { detail: string }).detail;
  };
  const 고칠몸 = (덧붙임: object = {}) => {
    const { projectId: _p, tz: _t, ...몸 } = 기본();
    return { ...몸, ...덧붙임 };
  };

  beforeAll(준비);
  beforeEach(비우기);
  afterAll(async () => {
    await 차림.pool.query('DELETE FROM test_case WHERE tc_id = ANY($1::text[])', [[멀티케이스, 단일케이스]]);
    await 정리();
  });

  it('저장하면 14일 안의 날마다 디바이스마다 번호표 · 세트 이름 · 정기 실행 표시로 예약하고 세트줄에 OK 로 보인다', async () => {
    const id = await 만들기(기본());
    const 표 = await 줄들(id);
    expect(표.length).toBeGreaterThanOrEqual(13);
    expect(표.every((r) => r.state === 'OK' && r.serial === 'XKV-D1')).toBe(true);
    expect(팜상태.예약들.size).toBe(표.length);
    const 첫 = 팜상태.예약들.get(표[0]!.vision_id!)!;
    expect(첫).toMatchObject({ serial: 'XKV-D1', minutes: 60, ticket: `sched-${표[0]!.id}`, requestedBy: 'XKV 매일', purpose: 'scheduled' });
    expect(첫.start).toBe(표[0]!.starts_at.getTime());
    expect(첫.start).toBeGreaterThan(Date.now());
    const 세트 = (await 부르기('GET', `/api/sched/sets/${id}`)).json() as Record<string, unknown>;
    expect(세트).toMatchObject({ devices: ['XKV-D1'], reserveMinutes: 60, reserve: { state: 'OK', failed: [] } });
  });

  it('디바이스 칸이 빠졌거나, 웹만 담았는데 보냈거나, 시각 · 길이 · 시간대 · 20대 규칙을 어기면 400 이고 예약하지 않는다', async () => {
    expect(await 거절말({ ...기본(), devices: undefined, reserveMinutes: undefined })).toMatch(/^devices: 디바이스를 쓰는 테스트가 있어/);
    expect(await 거절말(기본({ items: [{ kind: 'FN', service: 'XKVW', tcIds: null }], envs: [{ service: 'XKVW', env: 'qa' }] }))).toMatch(/^devices: 디바이스를 쓰는 테스트가 없어/);
    expect(await 거절말(기본({ at: '03:10' }))).toMatch(/^at: /);
    expect(await 거절말(기본({ reserveMinutes: 45 }))).toMatch(/^reserveMinutes: /);
    expect(await 거절말(기본({ tz: 'Asia/Kathmandu' }))).toMatch(/^tz: Asia\/Kathmandu /);
    const 많은 = Array.from({ length: 20 }, (_, i) => `XKV-M${i}`);
    expect(await 거절말(기본({ devices: 많은, items: [{ kind: 'FN', service: 'XKV', tcIds: null }, { kind: 'COMPAT', compatSetId: 차림.호환성세트 }] }))).toMatch(/20대까지/);
    expect(팜상태.예약들.size).toBe(0);
  });

  it('멀티 디바이스 케이스가 든 줄은 디바이스를 2대 이상 선택해야 한다', async () => {
    await 차림.pool.query(`INSERT INTO test_case (tc_id, name, file_path, param_schema, expected_schema, is_active, devices) VALUES ($1, $1, 'tests/xkv/a.spec.ts', '{}', '{}', true, 2)`, [멀티케이스]);
    try {
      expect(await 거절말(기본())).toBe('devices: 멀티 디바이스 케이스가 있어 디바이스를 2대 이상 선택해야 합니다');
      await 만들기(기본({ devices: ['XKV-D1', 'XKV-D2'] }));
    } finally {
      await 차림.pool.query('DELETE FROM test_case WHERE tc_id = $1', [멀티케이스]);
    }
  });

  it('후보는 디바이스를 쓰는 애플리케이션 · 시나리오와 호환성 세트의 디바이스 번호를 싣고, Device VISION 이 없는 서버는 모두 거짓이다', async () => {
    const 시나리오 = async (이름: string, parts: object[]) => {
      const id = Number((await 차림.pool.query<{ id: string }>('INSERT INTO scenario (service_id, name, created_by) VALUES ($1, $2, $3) RETURNING id', [차림.웹앱, 이름, 'xkv'])).rows[0]!.id);
      await 차림.pool.query(`INSERT INTO scenario_version (scenario_id, version, parts, saved_by, saved_by_name) VALUES ($1, 1, $2, 'xkv', '검사')`, [id, JSON.stringify(parts)]);
      return id;
    };
    const 앱단계 = await 시나리오('XKV 앱 흐름', [{ kind: 'case', tcId: 'XKV-FN-009' }]);
    const 웹단계 = await 시나리오('XKV 웹 흐름', [{ kind: 'wait', ms: 10 }]);
    const 후보 = async () => (await 부르기('GET', `/api/sched/candidates?projectId=${차림.프로젝트}`)).json() as {
      services: { prefix: string; device: boolean }[];
      scenarios: { id: number; device: boolean }[];
      compatSets: { id: number; devices: string[] }[];
    };
    try {
      const 있음 = await 후보();
      expect(있음.services.map((x) => [x.prefix, x.device])).toEqual([['XKV', true], ['XKVW', false]]);
      expect(있음.scenarios.map((x) => [x.id, x.device])).toEqual([[앱단계, true], [웹단계, false]]);
      expect(있음.compatSets).toEqual([expect.objectContaining({ id: 차림.호환성세트, devices: ['XKV-C1'] })]);

      delete process.env.DEVICE_FARM_URL;
      try {
        const 없음 = await 후보();
        expect(없음.services.every((x) => !x.device) && 없음.scenarios.every((x) => !x.device)).toBe(true);
      } finally {
        process.env.DEVICE_FARM_URL = `http://127.0.0.1:${(차림.팜.address() as { port: number }).port}`;
      }
    } finally {
      await 차림.pool.query('DELETE FROM scenario_version WHERE scenario_id = ANY($1::bigint[])', [[앱단계, 웹단계]]);
      await 차림.pool.query('DELETE FROM scenario WHERE id = ANY($1::bigint[])', [[앱단계, 웹단계]]);
    }
  });

  it('케이스를 골라 담은 기능 줄도 멀티 디바이스 케이스를 골랐을 때만 디바이스 2대 이상을 요구한다', async () => {
    const 넣기 = (tc: string, 디바이스: number | null) =>
      차림.pool.query(`INSERT INTO test_case (tc_id, name, file_path, param_schema, expected_schema, is_active, devices) VALUES ($1, $1, 'tests/xkv/a.spec.ts', '{}', '{}', true, $2)`, [tc, 디바이스]);
    await 넣기(멀티케이스, 2);
    await 넣기(단일케이스, null);
    try {
      const 줄 = (tcIds: string[]) => [{ kind: 'FN', service: 'XKV', tcIds }];
      expect(await 거절말(기본({ items: 줄([멀티케이스, 단일케이스]) }))).toBe('devices: 멀티 디바이스 케이스가 있어 디바이스를 2대 이상 선택해야 합니다');
      await 만들기(기본({ name: '단일만', items: 줄([단일케이스]) }));
      await 만들기(기본({ name: '멀티 2대', items: 줄([멀티케이스]), devices: ['XKV-D1', 'XKV-D2'] }));
    } finally {
      await 차림.pool.query('DELETE FROM test_case WHERE tc_id = ANY($1::text[])', [[멀티케이스, 단일케이스]]);
    }
  });

  it('선택한 케이스와 같은 프로시저에 멀티 디바이스 케이스가 있으면 디바이스 2대 이상을 요구하고, 프로시저에서 빠진 케이스는 보지 않는다', async () => {
    const 빠진케이스 = 'XKV-FN-003';
    const 넣기 = (tc: string, 디바이스: number | null, 순서: number, 활성: boolean) =>
      차림.pool.query(
        `INSERT INTO test_case (tc_id, name, file_path, param_schema, expected_schema, is_active, devices, proc_id, proc_seq, proc_name) VALUES ($1, $1, 'tests/xkv/p.spec.ts', '{}', '{}', $4, $2, 'XKV-TP-001', $3, 'XKV 흐름')`,
        [tc, 디바이스, 순서, 활성],
      );
    const 줄 = (tcIds: string[]) => [{ kind: 'FN', service: 'XKV', tcIds }];
    await 넣기(단일케이스, null, 1, true);
    await 넣기(빠진케이스, null, 3, true);
    try {
      const id = await 만들기(기본({ name: '빠질 케이스', items: 줄([빠진케이스]) }));
      await 차림.pool.query('UPDATE test_case SET is_active = false WHERE tc_id = $1', [빠진케이스]);
      await 넣기(멀티케이스, 2, 2, true);
      const 고침 = await 부르기('PUT', `/api/sched/sets/${id}`, 고칠몸({ name: '빠질 케이스', items: 줄([빠진케이스]) }));
      expect(고침.statusCode, 고침.body).toBe(200);
      expect(await 거절말(기본({ items: 줄([단일케이스]) }))).toBe('devices: 멀티 디바이스 케이스가 있어 디바이스를 2대 이상 선택해야 합니다');
      await 만들기(기본({ name: '프로시저 2대', items: 줄([단일케이스]), devices: ['XKV-D1', 'XKV-D2'] }));
    } finally {
      await 차림.pool.query('DELETE FROM test_case WHERE tc_id = ANY($1::text[])', [[멀티케이스, 단일케이스, 빠진케이스]]);
    }
  });

  it('웹 줄만 담은 세트는 예약하지 않고 세트줄 reserve 가 null 이다', async () => {
    const id = await 만들기(기본({ items: [{ kind: 'FN', service: 'XKVW', tcIds: null }], envs: [{ service: 'XKVW', env: 'qa' }], devices: undefined, reserveMinutes: undefined }));
    expect(팜상태.예약들.size).toBe(0);
    expect(((await 부르기('GET', `/api/sched/sets/${id}`)).json() as { reserve: unknown }).reserve).toBeNull();
  });

  it('하루라도 다른 예약과 맞물리면 아무것도 저장 · 예약하지 않고 400 DEVICE_RESERVED 와 그 구간을 준다', async () => {
    let 몇째 = 0;
    팜상태.거절 = () => ((몇째 += 1) === 3 ? 'kim 의 예약 12/07 03:00~04:00 과 겹칩니다' : null);
    const res = await 부르기('POST', '/api/sched/sets', 기본());
    expect(res.statusCode, res.body).toBe(400);
    const 몸 = res.json() as { detail: string; conflicts: { serial: string; from: string; to: string }[] };
    expect(몸.detail).toBe('DEVICE_RESERVED');
    expect(몸.conflicts).toHaveLength(1);
    expect(몸.conflicts[0]!.serial).toBe('XKV-D1');
    expect(Date.parse(몸.conflicts[0]!.to) - Date.parse(몸.conflicts[0]!.from)).toBe(60 * 60_000);
    expect(팜상태.예약들.size).toBe(0);
    expect((await 차림.pool.query('SELECT 1 FROM sched_set WHERE project_id = $1', [차림.프로젝트])).rowCount).toBe(0);
  });

  it('다른 예약이 아닌 거절(모르는 디바이스 · 지난 시각)은 DEVICE_RESERVED 가 아니라 그 문장으로 400 이고 저장하지 않는다', async () => {
    팜상태.없는.add('XKV-D9');
    expect(await 거절말(기본({ devices: ['XKV-D1', 'XKV-D9'] }))).toBe('devices: XKV-D9 를 Device VISION 이 예약하지 않았습니다 (Device VISION 에 없는 디바이스입니다)');
    팜상태.거절 = () => '지난 시각입니다';
    expect(await 거절말(기본())).toBe('devices: XKV-D1 를 Device VISION 이 예약하지 않았습니다 (지난 시각입니다)');
    expect(팜상태.예약들.size).toBe(0);
    expect((await 차림.pool.query('SELECT 1 FROM sched_set WHERE project_id = $1', [차림.프로젝트])).rowCount).toBe(0);
  });

  it('Device VISION 에 닿지 못하면 저장하지 않고 502 FARM_UNREACHABLE 이다', async () => {
    팜상태.고장 = true;
    const res = await 부르기('POST', '/api/sched/sets', 기본());
    expect(res.statusCode).toBe(502);
    expect(res.json()).toEqual({ error: 'FARM_UNREACHABLE' });
    expect((await 차림.pool.query('SELECT 1 FROM sched_set WHERE project_id = $1', [차림.프로젝트])).rowCount).toBe(0);
  });

  it('시각을 수정하면 옛 예약을 취소하고 같은 번호표로 새 시각을 예약한다. 이름만 수정하면 예약은 그대로다', async () => {
    const id = await 만들기(기본());
    const 옛 = await 줄들(id);
    expect((await 부르기('PUT', `/api/sched/sets/${id}`, 고칠몸({ name: 'XKV 매일 이름만' }))).statusCode).toBe(200);
    expect(팜상태.취소들).toHaveLength(0);
    expect((await 부르기('PUT', `/api/sched/sets/${id}`, 고칠몸({ name: 'XKV 매일 이름만', at: '05:30' }))).statusCode).toBe(200);
    const 새 = (await 줄들(id)).filter((r) => r.state === 'OK');
    expect(팜상태.취소들.sort()).toEqual(옛.map((r) => r.vision_id!).sort());
    expect(새.every((r) => 팜상태.예약들.get(r.vision_id!)?.ticket === `sched-${r.id}`)).toBe(true);
    expect(새.every((r) => 팜상태.예약들.get(r.vision_id!)?.requestedBy === 'XKV 매일 이름만')).toBe(true);
    expect([...팜상태.예약들.values()].every((r) => new Date(r.start).toISOString().endsWith('20:30:00.000Z'))).toBe(true);
  });

  it('디바이스를 바꿨다가 새 디바이스가 하루 막히면 세트는 그대로이고 먼저 취소한 옛 예약을 다시 예약한다', async () => {
    const id = await 만들기(기본({ devices: ['XKV-D1', 'XKV-D2'] }));
    팜상태.거절 = (b) => (b.serial === 'XKV-D3' ? 'lee 의 예약 과 겹칩니다' : null);
    const res = await 부르기('PUT', `/api/sched/sets/${id}`, 고칠몸({ devices: ['XKV-D1', 'XKV-D3'], at: '04:00' }));
    expect(res.statusCode).toBe(400);
    expect((res.json() as { detail: string }).detail).toBe('DEVICE_RESERVED');
    const 세트 = (await 부르기('GET', `/api/sched/sets/${id}`)).json() as { devices: string[]; at: string };
    expect(세트).toMatchObject({ devices: ['XKV-D1', 'XKV-D2'], at: '03:00' });
    const 표 = await 줄들(id);
    expect(표.every((r) => r.state === 'OK' && 팜상태.예약들.has(r.vision_id!))).toBe(true);
    expect([...팜상태.예약들.values()].some((r) => r.serial === 'XKV-D3')).toBe(false);
  });

  it('끄면 앞으로의 예약을 모두 취소하고, 켜면 다시 예약한다. 켤 때 다른 예약이 있으면 켜지 않는다', async () => {
    const id = await 만들기(기본());
    expect((await 부르기('PATCH', `/api/sched/sets/${id}`, { isOn: false })).statusCode).toBe(200);
    expect(팜상태.예약들.size).toBe(0);
    expect((await 줄들(id)).every((r) => r.state === 'CANCELLED')).toBe(true);
    팜상태.거절 = () => 'kim 의 예약 과 겹칩니다';
    const 막힘 = await 부르기('PATCH', `/api/sched/sets/${id}`, { isOn: true });
    expect(막힘.statusCode).toBe(400);
    expect((막힘.json() as { detail: string }).detail).toBe('DEVICE_RESERVED');
    expect(((await 부르기('GET', `/api/sched/sets/${id}`)).json() as { isOn: boolean }).isOn).toBe(false);
    팜상태.거절 = () => null;
    expect((await 부르기('PATCH', `/api/sched/sets/${id}`, { isOn: true })).statusCode).toBe(200);
    const 표 = await 줄들(id);
    expect(표.every((r) => r.state === 'OK')).toBe(true);
    expect(팜상태.예약들.size).toBe(표.length);
  });
});
