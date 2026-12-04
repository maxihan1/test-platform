// 디바이스 목록에 Device VISION 예약을 붙이는 판단 검사 (도메인/호환성 §7 GET /api/compat-devices reservation · DRS-F2-06)

import { describe, expect, it } from 'vitest';

import type { 팜예약 } from '../sched/farmReservations.js';
import { type 호환성디바이스, 예약붙이기 } from './devices.js';

const 지금 = Date.parse('2026-12-04T09:40:00Z');
const 시 = 3_600_000;
const 폰 = (serial: string): 호환성디바이스 => ({ serial, model: 'SM-G996N', manufacturer: 'samsung', os: '14', resolution: '1080x2400', state: 'IDLE' });
const 예약 = (serial: string, 시작: number, 끝: number, state = 'waiting'): 팜예약 => ({ id: `${serial}-${String(시작)}`, serial, start: 지금 + 시작 * 시, end: 지금 + 끝 * 시, state });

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
});
