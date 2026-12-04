// 호환성 실행의 상태 디바이스 할당 — 모델별 1대 대신하기와 정기 실행이 예약한 디바이스 (도메인/호환성 §3.13 "실행" 3 · 도메인/정기실행 §3.16 "디바이스 예약")

import { afterEach, describe, expect, it, vi } from 'vitest';

import type { 실행재료 } from './runEngine.js';
import { 상태번호표, 잡아보기 } from './runHold.js';

vi.mock('./devices.js', () => ({
  호환성디바이스목록: vi.fn(async () => [
    { serial: 'A1', model: 'SM-A', state: 'IDLE' },
    { serial: 'A2', model: 'SM-A', state: 'IDLE' },
  ]),
}));

const 팜 = 'http://farm.test';
const 답 = (status: number, value: unknown): Response => new Response(JSON.stringify({ value }), { status });
const 재료 = (예약: Map<string, { 번호표: string; 끝: number }> = new Map()): 실행재료 =>
  ({ runId: 3, 팜, 토큰: undefined, onePerModel: true, 표시: {}, 시작: '2026-12-04T01:00:00.000Z', 예약 }) as unknown as 실행재료;

/** A1 은 사용 중(409)이고 A2 는 빈 디바이스다. 불린 방법 · 길 · 번호표를 적는다 */
function 가짜팜(A1: () => Response | Promise<Response> = () => 답(409, { refused: '사용 중(lee)' })) {
  const 불림: string[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (주소: string | URL | Request, 설정?: RequestInit) => {
      const 길 = String(주소).replace(팜, '');
      불림.push(`${설정?.method ?? 'GET'} ${길} ${String((JSON.parse(String(설정?.body ?? '{}')) as { ticket?: unknown }).ticket)}`);
      if (길 === '/api/devices/A1/hold' && 설정?.method === 'POST') return A1();
      return 답(200, { held: {} });
    }),
  );
  return 불림;
}

afterEach(() => vi.unstubAllGlobals());

describe('잡아보기', () => {
  it('예약이 없는 디바이스가 사용 중이면 "모델별 1대" 세트는 같은 모델의 빈 디바이스로 대신한다', async () => {
    const 불림 = 가짜팜();
    expect(await 잡아보기(재료(), 'A1', 'SM-A', 1, 'compat-3-x-1')).toMatchObject({ serial: 'A2' });
    expect(불림.filter((x) => x.startsWith('POST'))).toEqual(['POST /api/devices/A1/hold compat-3-x-1', 'POST /api/devices/A2/hold compat-3-x-1']);
  });

  it('정기 실행이 예약한 디바이스는 같은 모델의 다른 디바이스로 대신하지 않는다 — 예약한 번호와 어긋난다', async () => {
    const 불림 = 가짜팜();
    const 예약 = new Map([['A1', { 번호표: 'sched-9', 끝: Date.now() + 3_600_000 }]]);
    expect(await 잡아보기(재료(예약), 'A1', 'SM-A', 1, 'sched-9')).toBeNull();
    expect(불림.filter((x) => x.startsWith('POST'))).toEqual(['POST /api/devices/A1/hold sched-9']);
  });

  it('예약 구간이 지난 뒤 거절되면 기다리지 않게 "예약지남" 이다', async () => {
    가짜팜();
    const 예약 = new Map([['A1', { 번호표: 'sched-9', 끝: Date.now() - 1 }]]);
    expect(await 잡아보기(재료(예약), 'A1', 'SM-A', 1, 'sched-9')).toBe('예약지남');
  });

  it('답을 못 받아도 예약 번호표의 할당은 반납하지 않는다 — 반납하면 예약이 닫힌다', async () => {
    const 불림 = 가짜팜(() => Promise.reject(new Error('The operation was aborted due to timeout')));
    const 예약 = new Map([['A1', { 번호표: 'sched-9', 끝: Date.now() + 3_600_000 }]]);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(await 잡아보기(재료(예약), 'A1', 'SM-A', 1, 'sched-9')).toBeNull();
    expect(불림.some((x) => x.startsWith('DELETE'))).toBe(false);
  });
});

describe('잡아보기 — 예약 디바이스가 VISION 에서 빠졌을 때', () => {
  it('같은 모델의 다른 디바이스가 남아 있어도 "없음" 이다 — 대신하지 않으니 기다려도 안 생긴다', async () => {
    가짜팜();
    const 예약 = new Map([['A9', { 번호표: 'sched-9', 끝: Date.now() + 3_600_000 }]]);
    expect(await 잡아보기(재료(예약), 'A9', 'SM-A', 1, 'sched-9')).toBe('없음');
  });
});

describe('상태번호표', () => {
  it('예약한 디바이스는 예약 번호표, 아니면 실행 번호로 만든 호환성 번호표다', () => {
    const 재 = 재료(new Map([['A1', { 번호표: 'sched-9', 끝: 0 }]]));
    expect(상태번호표(재, 'A1', 1)).toBe('sched-9');
    expect(상태번호표(재, 'A2', 2)).toMatch(/^compat-3-/);
  });
});
