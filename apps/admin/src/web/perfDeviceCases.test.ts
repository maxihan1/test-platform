// 디바이스 성능에서 고를 케이스 목록 — 게임 시나리오와 멀티 디바이스 케이스(그 케이스가 든 프로시저째)는 목록에 안 보인다 (도메인/성능 §3.9 "기기 성능")

import { afterEach, describe, expect, it, vi } from 'vitest';

import { api, type CaseRow } from './api.js';
import { 폰케이스들 } from './perfDeviceCases.js';

const 케이스 = (tcId: string, 더: Partial<CaseRow> = {}): CaseRow =>
  ({ tcId, name: tcId, platforms: ['android'], precondition: [], filePath: 'x.spec.ts', paramSchema: {}, expectedSchema: {}, isActive: true, scannedAt: '2026-12-01T00:00:00.000Z', ...더 }) as CaseRow;

describe('폰케이스들', () => {
  afterEach(() => vi.restoreAllMocks());

  it('게임 시나리오 · 멀티 디바이스 케이스 · 멀티 디바이스 케이스가 든 프로시저의 케이스는 고를 수 없다 — 측정은 디바이스마다 한 대로 돈다', async () => {
    const 목록 = [
      케이스('XPD-001'),
      케이스('XPD-GS-001'),
      케이스('XPD-002', { devices: 2 }),
      케이스('XPD-003', { procId: 'XPD-TP-001' }),
      케이스('XPD-004', { procId: 'XPD-TP-001', devices: 2 }),
      케이스('XPD-005', { procId: 'XPD-TP-002' }),
      // 프로시저에서 빠져 내려간 멀티 디바이스 케이스는 그 프로시저를 막지 않는다 — 서버도 활성 케이스만 본다
      케이스('XPD-006', { procId: 'XPD-TP-003' }),
      케이스('XPD-007', { procId: 'XPD-TP-003', devices: 2, isActive: false }),
    ];
    vi.spyOn(api, 'cases').mockResolvedValue({ items: 목록, total: 목록.length } as Awaited<ReturnType<typeof api.cases>>);

    expect((await 폰케이스들('XPD')).map((c) => c.tcId)).toEqual(['XPD-001', 'XPD-005', 'XPD-006']);
  });
});
