// 디바이스 목록에 Device VISION 예약을 붙이는 판단 검사 (도메인/호환성 §7 GET /api/compat-devices reservation · DRS-F2-06)

import { afterEach, describe, expect, it, vi } from 'vitest';

import type { 팜예약 } from '../sched/farmReservations.js';
import { type 호환성디바이스, 디바이스로, 앱플랫폼, 예약붙은디바이스목록, 예약붙이기, 팜목록읽기 } from './devices.js';

const 지금 = Date.parse('2026-12-04T09:40:00Z');
const 시 = 3_600_000;
const 폰 = (serial: string): 호환성디바이스 => ({ serial, platform: 'android', model: 'SM-G996N', manufacturer: 'samsung', os: '14', resolution: '1080x2400', state: 'IDLE' });
const 예약 = (serial: string, 시작: number, 끝: number, state = 'waiting', owner?: string): 팜예약 => ({
  id: `${serial}-${String(시작)}`, serial, start: 지금 + 시작 * 시, end: 지금 + 끝 * 시, state, ...(owner !== undefined && { owner }),
});

describe('플랫폼', () => {
  const 팜줄 = [
    { serial: 'R3CR1', platform: 'android', state: 'IDLE', model: 'SM-G996N', osVersion: '14', manufacturer: 'samsung', resolution: '1080x2400', formFactor: 'phone' },
    { serial: 'pc-pc1', platform: 'windows', state: 'IDLE', model: 'Desktop', osVersion: '11', manufacturer: 'LENOVO', resolution: '1920x1080', formFactor: 'phone' },
  ];

  it('android 목록은 PC 줄을 빼고 windows 목록은 PC 줄만 platform · formFactor pc 로 준다', () => {
    expect(팜줄.map((d) => 디바이스로(d)?.serial ?? null)).toEqual(['R3CR1', null]);
    expect(팜줄.map((d) => 디바이스로(d, 'windows'))).toEqual([
      null,
      { serial: 'pc-pc1', platform: 'windows', model: 'Desktop', manufacturer: 'LENOVO', os: '11', resolution: '1920x1080', state: 'IDLE', formFactor: 'pc' },
    ]);
    expect(디바이스로(팜줄[0]!)).toMatchObject({ platform: 'android', formFactor: 'phone' });
  });

  it('애플리케이션 플랫폼은 Windows 게임만 windows 이고 값이 없는 게임 · 웹 · 앱은 android 다', () => {
    expect([앱플랫폼('GAME', 'windows'), 앱플랫폼('GAME', 'android'), 앱플랫폼('GAME', null), 앱플랫폼('APP', null), 앱플랫폼('SCREEN', 'windows')]).toEqual([
      'windows', 'android', 'android', 'android', 'android',
    ]);
  });
});

describe('팜목록읽기 — UI 점검 상태 (§3.13 "UI 점검 꺼짐 거절")', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });
  const 응답 = (value: object) => {
    vi.stubEnv('DEVICE_FARM_URL', 'http://farm.test');
    vi.stubEnv('DEVICE_FARM_RUN_AS', '');
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ value })));
  };
  const 폰줄 = { serial: 'R3CR1', platform: 'android', state: 'IDLE', model: 'SM-G996N' };

  it('목록 응답의 uiCheck 를 디바이스와 같이 읽는다 · 빈 이유는 싣지 않는다', async () => {
    응답({ devices: [폰줄], uiCheck: { on: false, reason: 'claude 를 실행하지 못했습니다' } });
    expect(await 팜목록읽기()).toMatchObject({ devices: [{ serial: 'R3CR1' }], uiCheck: { on: false, reason: 'claude 를 실행하지 못했습니다' } });
    응답({ devices: [], uiCheck: { on: true, reason: '' } });
    expect((await 팜목록읽기())?.uiCheck).toEqual({ on: true });
  });

  it('uiCheck 칸이 없거나 on 이 boolean 이 아니면(옛 Device VISION) 모른다', async () => {
    응답({ devices: [폰줄] });
    expect((await 팜목록읽기())?.uiCheck).toBeUndefined();
    응답({ devices: [폰줄], uiCheck: { on: 'no' } });
    expect((await 팜목록읽기())?.uiCheck).toBeUndefined();
  });
});

describe('예약붙이기', () => {
  it('디바이스마다 가장 이른 끝나지 않은 예약 하나를 ISO 시각으로 붙인다', () => {
    const [가, 나] = 예약붙이기([폰('A'), 폰('B')], [예약('A', 3, 5), 예약('A', -0.5, 1.5, 'active'), 예약('B', 2, 4)], 지금);
    expect(가?.reservation).toEqual({ from: '2026-12-04T09:10:00.000Z', to: '2026-12-04T11:10:00.000Z' });
    expect(나?.reservation).toEqual({ from: '2026-12-04T11:40:00.000Z', to: '2026-12-04T13:40:00.000Z' });
  });

  it('끝난 상태 · 이미 끝난 구간 · 24시간 뒤 예약은 붙이지 않는다', () => {
    const 결과 = 예약붙이기(
      [폰('A'), 폰('B'), 폰('C'), 폰('D')],
      [예약('A', 1, 2, 'cancelled'), 예약('B', -3, -1, 'active'), 예약('C', 24, 26), 예약('D', 1, 2, 'noShow')],
      지금,
    );
    expect(결과.every((d) => d.reservation === undefined)).toBe(true);
  });

  it('예약이 없는 디바이스는 원래 줄 그대로다', () => {
    const 원래 = 폰('A');
    expect(예약붙이기([원래], [예약('B', 1, 2)], 지금)[0]).toBe(원래);
  });

  it('앞 예약 끝에서 30분 안에 시작하는 뒤 예약은 한 구간으로 잇는다 · 그보다 떨어지면 앞 것만이다', () => {
    const [가, 나] = 예약붙이기([폰('A'), 폰('B')], [예약('A', 0.5, 1), 예약('A', 1.25, 2), 예약('B', 0.5, 1), 예약('B', 1.5, 2)], 지금);
    expect(가?.reservation?.to).toBe('2026-12-04T11:40:00.000Z');
    expect(나?.reservation?.to).toBe('2026-12-04T10:40:00.000Z');
  });

  it('구간이 모두 요청한 사람의 예약이면 mine 을 단다 · 남의 예약이 이어지거나 요청한 사람을 모르면 달지 않는다', () => {
    const 예약들 = [예약('A', -0.5, 1, 'active', 'sub-me'), 예약('B', -0.5, 1, 'active', 'sub-me'), 예약('B', 1.25, 2, 'waiting', 'sub-other'), 예약('C', -0.5, 1, 'active', 'sub-other')];
    const [가, 나, 다] = 예약붙이기([폰('A'), 폰('B'), 폰('C')], 예약들, 지금, 'sub-me');
    expect(가?.reservation).toEqual({ from: '2026-12-04T09:10:00.000Z', to: '2026-12-04T10:40:00.000Z', mine: true });
    expect(나?.reservation?.mine).toBeUndefined();
    expect(다?.reservation?.mine).toBeUndefined();
    expect(예약붙이기([폰('A')], 예약들, 지금)[0]?.reservation?.mine).toBeUndefined();
  });
});

describe('예약붙은디바이스목록', () => {
  it('예약 목록을 못 읽으면 502 로 막지 않고 예약 없이 디바이스 목록을 준다', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const 결과 = await 예약붙은디바이스목록(undefined, async () => [폰('A')], async () => {
      throw new Error('HTTP 500');
    });
    expect(결과).toEqual([폰('A')]);
  });

  it('디바이스 목록을 못 읽으면 null 이다', async () => {
    expect(await 예약붙은디바이스목록(undefined, async () => null, async () => [])).toBeNull();
  });
});
