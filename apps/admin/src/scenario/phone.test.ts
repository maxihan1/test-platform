// 앱 · 게임 시나리오의 폰 값 · 잡는 시간 · 못 돌린 응답 · 도는 사이에 할당이 종료된 단계 (SPEC 도메인/시나리오 §3.7 결정 16)

import type { ScenarioExecuteRequest, ScenarioExecuteResponse, ScenarioPart } from '@platform/kit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { 쓰는앱 } from './apps.js';
import { 못돌린응답, 잡는분, 팜폰으로돌린다, 폰값 } from './phone.js';

// 앱 파일을 정하려고 읽는 표 둘(애플리케이션 · 빌드)이 비었다. 대상 서버 줄의 앱 파일을 그대로 쓴다
vi.mock('../db/index.js', () => ({ pool: { query: async () => ({ rows: [] }) } }));

const 앱 = (kind: string, 더: Partial<쓰는앱> = {}): 쓰는앱 => ({
  serviceId: 7,
  baseUrl: 'http://x',
  계정들: [],
  apiAuths: [],
  kind,
  appPath: '/apps/a.apk',
  adminKey: null,
  ...더,
});
const 케이스 = (tcId: string): ScenarioPart => ({ kind: 'case', tcId, params: {}, expected: {}, skipSteps: [] });

describe('폰값', () => {
  it('앱 · 게임 단계가 없으면 null 이다', () => {
    expect(폰값([케이스('OPS-001')], new Map([['OPS', 앱('SCREEN')]]), 'stg')).toBeNull();
  });

  it('Android 앱 단계면 그 애플리케이션의 앱 파일 재료를 주고 게임 칸은 비운다 — 어드민 키가 있어도 시나리오에는 안 싣는다', () => {
    const 앱들 = new Map([['OPS', 앱('SCREEN', { serviceId: 1 })], ['DMA', 앱('APP', { serviceId: 2, adminKey: { header: 'X-Admin', value: 's3cret' } })]]);

    expect(폰값([케이스('OPS-001'), 케이스('DMA-001')], 앱들, 'stg')).toEqual({ 폰: { serviceId: 2, env: 'stg', appPath: '/apps/a.apk' }, 칸: {} });
  });

  it('게임 단계면 엔진과 그 대상 서버 줄의 어드민 키를 한 벌 싣는다', () => {
    const 키 = { header: 'X-Admin', value: 's3cret' };

    expect(폰값([케이스('ASH-001')], new Map([['ASH', 앱('GAME', { adminKey: 키 })]]), 'qa')?.칸).toEqual({ engine: 'GAME', adminKey: 키 });
  });
});

describe('잡는분', () => {
  it('제한 시간에 10분을 더한 값이 들어가는 가장 짧은 잡기다', () => {
    expect(잡는분(60_000)).toBe(30);
    expect(잡는분(20 * 60_000)).toBe(30);
    expect(잡는분(21 * 60_000)).toBe(60);
    expect(잡는분(60 * 60_000)).toBe(120);
  });
});

describe('못돌린응답', () => {
  it('첫 단계는 이유를 지닌 NA, 뒤 단계는 NOT_RUN 이다', () => {
    const 응답 = 못돌린응답(3, '디바이스 팜에 빈 폰이 없습니다');

    expect(응답.status).toBe('NA');
    expect(응답.parts.map((p) => [p.seq, p.status, p.error?.message])).toEqual([
      [1, 'NA', '디바이스 팜에 빈 폰이 없습니다'],
      [2, 'NA', 'NOT_RUN'],
      [3, 'NA', 'NOT_RUN'],
    ]);
  });
});

describe('팜폰으로돌린다: 도는 사이에 디바이스 할당이 종료됐을 때', () => {
  const 팜 = 'http://farm.test';
  const 끊김 = { message: '비전에 없는 세션: d7c23df1', stack: 'WebDriverError: 비전에 없는 세션: d7c23df1' };
  const 부품 = (seq: number, 더: Partial<ScenarioExecuteResponse['parts'][number]> = {}) => ({ seq, status: 'PASS' as const, durationMs: 1, steps: [], mocks: [], ...더 });
  const 안돎 = (seq: number) => 부품(seq, { status: 'NA', error: { message: 'NOT_RUN' } });
  const 요청 = (앱단계: boolean[]) =>
    ({ runId: 1, platform: 'android', baseUrl: 'http://x', timeoutMs: 60_000, parts: 앱단계.map((appStep, i) => ({ ...케이스(`DMA-00${String(i + 1)}`), ...(appStep && { appStep }) })) }) as ScenarioExecuteRequest;
  const 결과 = (r: ScenarioExecuteResponse) => [r.status, r.parts.map((p) => [p.status, p.error?.message])];

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.stubEnv('DEVICE_FARM_URL', 팜);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  /** R1 을 1분 남은 할당으로 준다. 끝난 뒤 같은 번호표로 다시 요청하면 뒤 예약 때문에 거절한다 */
  function 종료되는팜() {
    let 할당 = 0;
    vi.stubGlobal('fetch', async (주소: string | URL | Request, 설정?: RequestInit) => {
      const 길 = String(주소).replace(팜, '');
      const 답 = (status: number, value: object) => new Response(JSON.stringify({ value }), { status });
      if (길 === '/api/devices') return 답(200, { devices: [{ serial: 'R1', state: 'IDLE' }] });
      if (길 === '/api/devices/R1/chrome') return 답(200, { cdpUrl: 'ws://farm.test/cdp' });
      if (길 !== '/api/devices/R1/hold' || 설정?.method !== 'POST') return 답(200, {});
      return (할당 += 1) === 1 ? 답(200, { held: { until: 5_060_000, now: 5_000_000 } }) : 답(409, { refused: 'kim 의 예약 시간입니다 (16:00 까지)' });
    });
  }
  /** 러너가 흐른ms 만큼 돌고 이 결과로 답한다 */
  const 보내기 = (흐른ms: number, parts: ScenarioExecuteResponse['parts']) => async (): Promise<ScenarioExecuteResponse> => {
    vi.setSystemTime(Date.now() + 흐른ms);
    return { status: 'FAIL', durationMs: 1, parts };
  };
  const 폰 = { serviceId: 7, env: 'qa', appPath: '/apps/a.apk' };
  const 예약 = { serial: 'R1', 번호표: 'sched-7', 놓기: async () => undefined };
  const 돌린다 = (요청값: ScenarioExecuteRequest, 보냄: () => Promise<ScenarioExecuteResponse>, 고정?: typeof 예약) => 팜폰으로돌린다(요청값, 폰, async () => undefined, undefined, 보냄, undefined, 고정);

  it('예약 시간에 끊긴 앱 단계는 예약 시간이 지났다는 미실행이고 전체 결과도 미실행이다. 앞 Pass 와 뒤 단계는 그대로다', async () => {
    종료되는팜();
    const r = await 돌린다(요청([true, true, true]), 보내기(120_000, [부품(1), 부품(2, { status: 'FAIL', error: 끊김 }), 안돎(3)]), 예약);

    expect(결과(r)).toEqual(['NA', [['PASS', undefined], ['NA', '예약 시간이 지나 실행하지 못했습니다'], ['NA', 'NOT_RUN']]]);
    // 시험 실행 화면은 Fail 단계가 없으면 전체 결과의 사유를 보여 준다
    expect(r.error).toEqual({ message: '예약 시간이 지나 실행하지 못했습니다' });
    expect(r.parts[1]!.error?.stack).toBe(끊김.stack);
  });

  it('예약이 아닌 실행이면 할당 시간이 종료됐다는 사유이고, 프로시저 단계는 그 안의 Fail · Blocked 케이스도 같은 사유다', async () => {
    종료되는팜();
    const 종료 = 'Device VISION 의 디바이스 할당 시간이 종료되어 실행하지 못했습니다';
    const cases = [
      { tcId: 'DMA-001', status: 'PASS' as const, durationMs: 1 },
      { tcId: 'DMA-002', status: 'FAIL' as const, durationMs: 1, error: 끊김 },
      { tcId: 'DMA-003', status: 'NA' as const, durationMs: 0, error: { message: 'BLOCKED' }, blockedBy: 'DMA-002' },
    ];
    const r = await 돌린다(요청([true]), 보내기(120_000, [부품(1, { status: 'FAIL', error: 끊김, cases })]));

    expect(결과(r)).toEqual(['NA', [['NA', 종료]]]);
    expect(r.parts[0]!.cases?.map((c) => [c.tcId, c.status, c.error?.message, c.blockedBy])).toEqual([
      ['DMA-001', 'PASS', undefined, undefined],
      ['DMA-002', 'NA', 종료, undefined],
      ['DMA-003', 'NA', 종료, undefined],
    ]);
  });

  it('할당이 종료되기 전에 Fail 난 케이스가 있으면 그 케이스와 단계 · 시나리오는 Fail 그대로이고, 끊긴 케이스만 미실행이다', async () => {
    종료되는팜();
    const 시작 = Date.now();
    // 할당은 60초에 종료된다. 001 은 10초에 값이 틀렸고 002 는 61초에 끊겼다
    const 절차 = (tcId: string, seq: number, 초: number) => ({ seq, tcId, title: '확인한다', status: 'FAIL' as const, startedAt: new Date(시작 + 초 * 1_000).toISOString(), durationMs: 1_000, assertions: [] });
    const cases = [
      { tcId: 'DMA-001', status: 'FAIL' as const, durationMs: 1 },
      { tcId: 'DMA-002', status: 'FAIL' as const, durationMs: 1, error: 끊김 },
    ];
    const r = await 돌린다(요청([true, true]), 보내기(120_000, [부품(1, { status: 'FAIL', error: 끊김, steps: [절차('DMA-001', 1, 10), 절차('DMA-002', 2, 61)], cases }), 안돎(2)]));

    expect(결과(r)).toEqual(['FAIL', [['FAIL', 끊김.message], ['NA', 'NOT_RUN']]]);
    expect(r.error).toBeUndefined();
    expect(r.parts[0]!.cases).toEqual([cases[0], { tcId: 'DMA-002', status: 'NA', durationMs: 1, error: { message: 'Device VISION 의 디바이스 할당 시간이 종료되어 실행하지 못했습니다', stack: 끊김.stack } }]);
  });

  it('할당이 살아 있거나 깨진 것이 PC 창에서 도는 웹 단계면 Fail 그대로다', async () => {
    종료되는팜();
    const 앱깨짐 = [부품(1, { status: 'FAIL', error: 끊김 })];
    expect(결과(await 돌린다(요청([true]), 보내기(0, 앱깨짐)))).toEqual(['FAIL', [['FAIL', 끊김.message]]]);

    종료되는팜();
    const 웹깨짐 = [부품(1), 부품(2, { status: 'FAIL', error: { message: '값이 다르다' } })];
    expect(결과(await 돌린다(요청([true, false]), 보내기(120_000, 웹깨짐)))).toEqual(['FAIL', [['PASS', undefined], ['FAIL', '값이 다르다']]]);
  });

  it('디바이스 Chrome 에서 도는 모바일 시나리오는 웹 단계도 디바이스에서 돌아 같은 규칙이다', async () => {
    종료되는팜();
    const r = await 팜폰으로돌린다(요청([false]), 'chrome', async () => undefined, undefined, 보내기(120_000, [부품(1, { status: 'FAIL', error: 끊김 })]));
    expect(결과(r)).toEqual(['NA', [['NA', 'Device VISION 의 디바이스 할당 시간이 종료되어 실행하지 못했습니다']]]);
  });
});
