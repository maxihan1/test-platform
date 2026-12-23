// 조건 할당의 답을 못 받았을 때 같은 번호표로 다시 보내 VISION 이 할당해 둔 디바이스를 반납하는지 (러너 §5.2 "번호표" · LEFT-F1-47)
// 도는 사이에 할당이 종료됐는지 보고 끊긴 결과를 고치는지 (실행 §3.2 "할당이 종료되면")

import type { CaseResult } from '@platform/kit';
import { describe, expect, it, vi } from 'vitest';

import { 끊긴결과를고친다, 번호잡기, 조건잡기, 할당끝난이유 } from './farmAcquire.js';

const 팜 = 'http://farm.test';
const 답 = (status: number, value: unknown): Response => new Response(JSON.stringify({ value }), { status });

/** 첫 조건 할당은 VISION 이 할당하고도 답이 끊긴다. 같은 번호표로 다시 보내면 그 할당을 돌려준다 */
function 끊기는팜(다시답: () => Response | Promise<Response>) {
  const 불림: { 방법: string; 길: string; ticket?: unknown }[] = [];
  const 부르기 = vi.fn(async (주소: string | URL | Request, 설정?: RequestInit) => {
    const 길 = String(주소).replace(팜, '');
    const 방법 = 설정?.method ?? 'GET';
    불림.push({ 방법, 길, ticket: (JSON.parse(String(설정?.body ?? '{}')) as { ticket?: unknown }).ticket });
    if (길 === '/api/devices/acquire') {
      if (불림.filter((x) => x.길 === 길).length === 1) throw new Error('The operation was aborted due to timeout');
      return 다시답();
    }
    return 답(200, {});
  });
  return { 부르기: 부르기 as unknown as typeof fetch, 불림 };
}

describe('조건잡기: 답을 못 받았을 때', () => {
  it('중간 서버의 5xx 도 답을 못 받은 것으로 보고 같은 번호표로 다시 보내 받은 디바이스를 반납한다', async () => {
    const 불림: string[] = [];
    let 조건 = 0;
    const 부르기 = vi.fn(async (주소: string | URL | Request, 설정?: RequestInit) => {
      const 길 = String(주소).replace(팜, '');
      불림.push(`${설정?.method ?? 'GET'} ${길}`);
      if (길 !== '/api/devices/acquire') return 답(200, {});
      조건 += 1;
      return 조건 === 1 ? new Response('Bad Gateway', { status: 504 }) : 답(200, { held: { serial: 'R5CT' } });
    }) as unknown as typeof fetch;
    expect(await 조건잡기(팜, 30, undefined, undefined, 부르기)).toEqual({ 거절: 'Device VISION 이 디바이스를 할당하지 않았습니다: HTTP 504', 다시: false });
    expect(불림).toEqual(['POST /api/devices/acquire', 'POST /api/devices/acquire', 'DELETE /api/devices/R5CT/hold']);
  });

  it('같은 번호표로 한 번 더 보내 돌려받은 디바이스를 같은 번호표로 반납하고 처음 오류를 던진다', async () => {
    const { 부르기, 불림 } = 끊기는팜(() => 답(200, { held: { serial: 'R5CT' } }));
    await expect(조건잡기(팜, 30, undefined, undefined, 부르기)).rejects.toThrow('aborted due to timeout');
    expect(불림.map((x) => `${x.방법} ${x.길}`)).toEqual(['POST /api/devices/acquire', 'POST /api/devices/acquire', 'DELETE /api/devices/R5CT/hold']);
    expect(불림[0]!.ticket).toEqual(expect.any(String));
    expect(new Set(불림.map((x) => x.ticket)).size).toBe(1);
  });

  it('다시 보낸 요청이 거절(409)되거나 또 끊기면 반납하지 않고 처음 오류를 던진다', async () => {
    for (const 다시답 of [() => 답(409, { refused: '모두 사용 중(kim)' }), () => Promise.reject(new Error('fetch failed'))]) {
      const { 부르기, 불림 } = 끊기는팜(다시답);
      await expect(조건잡기(팜, 30, undefined, undefined, 부르기)).rejects.toThrow('aborted due to timeout');
      expect(불림.filter((x) => x.방법 === 'DELETE')).toEqual([]);
      expect(불림.filter((x) => x.길 === '/api/devices/acquire')).toHaveLength(2);
    }
  });
});

describe('번호잡기: 정기 실행 예약 번호표 (정기실행 §3.16 "회차가 실행할 때")', () => {
  const 번호팜 = (할당: () => Response | Promise<Response>) => {
    const 불림: { 방법: string; 길: string; ticket?: unknown }[] = [];
    const 부르기 = vi.fn(async (주소: string | URL | Request, 설정?: RequestInit) => {
      const 길 = String(주소).replace(팜, '');
      const 방법 = 설정?.method ?? 'GET';
      불림.push({ 방법, 길, ticket: (JSON.parse(String(설정?.body ?? '{}')) as { ticket?: unknown }).ticket });
      return 방법 === 'POST' && 길 === '/api/devices/R1/hold' ? 할당() : 답(200, {});
    });
    return { 부르기: 부르기 as unknown as typeof fetch, 불림 };
  };

  it('받은 번호표로 사용 시작하고 VISION 이 준 사용 종료 시각을 이 서버 시계로 옮겨 싣는다', async () => {
    const { 부르기, 불림 } = 번호팜(() => 답(200, { held: { until: 9_000_000, now: 8_400_000 } }));
    const 전 = Date.now();
    const 받음 = await 번호잡기(팜, 'R1', 30, undefined, 부르기, undefined, 'sched-7');
    expect(불림.find((x) => x.방법 === 'POST')!.ticket).toBe('sched-7');
    expect(받음).toMatchObject({ serial: 'R1', 번호표: 'sched-7' });
    const 끝 = (받음 as { 끝: number }).끝;
    expect(끝 - 전).toBeGreaterThanOrEqual(600_000);
    expect(끝 - Date.now()).toBeLessThanOrEqual(600_000);
  });

  it('답을 못 받아도 예약 번호표의 할당은 반납하지 않는다 — 반납하면 예약이 닫히고, 같은 번호표로 다시 요청하면 그 할당을 받는다', async () => {
    const { 부르기, 불림 } = 번호팜(() => Promise.reject(new Error('The operation was aborted due to timeout')));
    await expect(번호잡기(팜, 'R1', 30, undefined, 부르기, undefined, 'sched-7')).rejects.toThrow('aborted due to timeout');
    expect(불림.filter((x) => x.방법 === 'DELETE')).toEqual([]);
  });
});

describe('할당끝난이유', () => {
  const 묻는다 = async (d: { serial: string; 번호표: string; 끝?: number }, 다시답: () => Response | Promise<Response>) => {
    const 부르기 = vi.fn(async () => 다시답());
    return { 이유: (await 할당끝난이유(팜, d, undefined, 부르기 as unknown as typeof fetch))?.이유, 물은수: 부르기.mock.calls.length };
  };
  const 거절 = () => 답(409, { refused: '번호표가 다른 사용입니다' });
  const 지남 = () => Date.now() - 1;

  it('사용 종료 시각이 지난 뒤 VISION 이 같은 번호표를 거절하면 종료된 것이다. 예약 번호표면 예약 시간이, 아니면 할당 시간이 지났다는 문장이다', async () => {
    expect(await 묻는다({ serial: 'R1', 번호표: 'sched-7', 끝: 지남() }, 거절)).toEqual({ 이유: '예약 시간이 지나 실행하지 못했습니다', 물은수: 1 });
    expect(await 묻는다({ serial: 'R1', 번호표: 'uuid-1', 끝: 지남() }, 거절)).toEqual({ 이유: 'Device VISION 의 디바이스 할당 시간이 종료되어 실행하지 못했습니다', 물은수: 1 });
  });

  it('종료된 때는 응답이 오는 동안을 빼려고 받은 종료 시각보다 5초 앞이다', async () => {
    const 끝 = Date.now() + 3_000;
    const 끝남 = await 할당끝난이유(팜, { serial: 'R1', 번호표: 'uuid-1', 끝 }, undefined, (async () => 거절()) as unknown as typeof fetch);
    expect(끝남?.때).toBe(끝 - 5_000);
  });

  it('사용 종료 시각이 남았거나 그 시각을 모르면(옛 VISION) 묻지 않고 살아 있다고 본다', async () => {
    expect(await 묻는다({ serial: 'R1', 번호표: 'uuid-1', 끝: Date.now() + 60_000 }, 거절)).toEqual({ 이유: undefined, 물은수: 0 });
    expect(await 묻는다({ serial: 'R1', 번호표: 'uuid-1' }, 거절)).toEqual({ 이유: undefined, 물은수: 0 });
  });

  it('VISION 이 지금 할당을 돌려주면 다른 곳이 연장한 것이라 살아 있고 새 사용 종료 시각으로 바꾼다', async () => {
    const d = { serial: 'R1', 번호표: 'sched-7', 끝: 지남() };
    expect((await 묻는다(d, () => 답(200, { held: { until: 9_000_000, now: 8_400_000 } }))).이유).toBeUndefined();
    expect(d.끝).toBeGreaterThan(Date.now() + 500_000);
  });

  it('VISION 에 닿지 못했거나 토큰이 거절되면(401) 모르는 것이라 종료됐다고 하지 않는다', async () => {
    const 소리 = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect((await 묻는다({ serial: 'R1', 번호표: 'uuid-1', 끝: 지남() }, () => Promise.reject(new Error('fetch failed')))).이유).toBeUndefined();
    expect((await 묻는다({ serial: 'R1', 번호표: 'uuid-1', 끝: 지남() }, () => 답(401, {}))).이유).toBeUndefined();
    소리.mockRestore();
  });
});

describe('끊긴결과를고친다', () => {
  const 결과 = (status: CaseResult['status'], 더: Partial<CaseResult> = {}): CaseResult => ({ tcId: 'XT-FN-001', status, durationMs: 1, steps: [], ...더 });

  it('Fail 과 Blocked 만 바꾼다. Pass · 시간 초과 · 못 읽음처럼 이미 다른 사유가 있는 미실행은 그대로다', async () => {
    const 그대로 = [결과('PASS'), 결과('NA', { error: { message: 'TIMEOUT' } }), 결과('NA', { error: { message: 'UNREAD' } })];
    // 확인 문장이 틀린 Fail 은 항목 오류가 없다
    const 고칠 = [결과('FAIL'), 결과('FAIL', { error: { message: '비전에 없는 세션' } }), 결과('NA', { error: { message: 'BLOCKED' }, blockedBy: 'XT-FN-002' })];

    expect(await 끊긴결과를고친다([...그대로, ...고칠], async () => ({ 이유: '이유', 때: 0 }))).toEqual([
      ...그대로,
      결과('NA', { error: { message: '이유' } }),
      결과('NA', { error: { message: '이유', stack: '비전에 없는 세션' } }),
      결과('NA', { error: { message: '이유' } }),
    ]);
  });

  it('할당이 종료되기 전에 깨진 결과는 그대로 둔다. 처음 깨진 절차가 끝난 때로 보고, 절차 밖에서 깨졌으면 케이스가 끝난 때로 본다', async () => {
    const 때 = Date.parse('2026-12-23T06:30:00Z');
    const 시각 = (초: number) => new Date(때 + 초 * 1_000).toISOString();
    const 절차 = (초: number, status: 'PASS' | 'FAIL' = 'FAIL') => ({ seq: 1, title: '확인한다', status, startedAt: 시각(초), durationMs: 1_000, assertions: [] });
    const 막힘 = { error: { message: 'BLOCKED' }, blockedBy: 'XT-FN-002' };
    const 그대로 = [
      결과('FAIL', { steps: [절차(-60)], finishedAt: 시각(-50) }),
      // 확인이 먼저 틀리고 뒤 절차에서 끊겼다. 끊기지 않았어도 Fail 이다
      결과('FAIL', { steps: [절차(-60), 절차(5)], finishedAt: 시각(6), error: { message: '비전에 없는 세션' } }),
      결과('FAIL', { finishedAt: 시각(-1) }),
      결과('NA', { steps: [절차(-60)], finishedAt: 시각(-50), ...막힘 }),
    ];
    const 끊긴 = [
      // 종료 전에 시작한 절차가 도는 사이에 끊겼다
      결과('FAIL', { steps: [절차(-10, 'PASS'), 절차(-0.5)], finishedAt: 시각(1) }),
      결과('FAIL', { finishedAt: 시각(1) }),
      결과('NA', { steps: [절차(1)], finishedAt: 시각(2), ...막힘 }),
    ];

    const 고친 = await 끊긴결과를고친다([...그대로, ...끊긴], async () => ({ 이유: '이유', 때 }));
    expect(고친.slice(0, 4)).toEqual(그대로);
    expect(고친.slice(4).map((r) => [r.status, r.error?.message, r.blockedBy])).toEqual(끊긴.map(() => ['NA', '이유', undefined]));
  });

  it('바꿀 결과가 없으면 할당이 종료됐는지 묻지 않고, 종료되지 않았으면 받은 결과 그대로다', async () => {
    const 물음 = vi.fn(async () => undefined);
    const 통과 = [결과('PASS')];
    expect(await 끊긴결과를고친다(통과, 물음)).toBe(통과);
    expect(물음).not.toHaveBeenCalled();
    const 실패 = [결과('FAIL')];
    expect(await 끊긴결과를고친다(실패, 물음)).toBe(실패);
    // 디바이스를 안 쓰는 실행 단위(웹 · API)는 물을 것이 없다
    expect(await 끊긴결과를고친다(실패, undefined)).toBe(실패);
  });
});
