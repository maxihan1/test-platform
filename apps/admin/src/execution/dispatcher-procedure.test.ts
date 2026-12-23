// 프로시저 실행 단위를 dispatcher 가 요청 하나로 보내고 한 번에 저장하는지 본다 (SPEC 도메인/실행 §3.2 「테스트 프로시저 실행」 · 도메인/러너 §5.2 「프로시저 실행」)

import http from 'node:http';
import type { AddressInfo } from 'node:net';

import type { ExecuteRequest, ExecuteResponse } from '@platform/kit';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { dispatch } from './dispatcher.js';
import { finishExec, 실행단위를시작한다 } from './execFinish.js';
import { 단위로묶는다, 도는동안늘린다 } from './execUnit.js';
import { callRunner } from './runner.js';
import { 러너답 } from './runnerFixture.js';
import { finishItem, type PendingItem } from './store.js';
import { trace적재를맡긴다 } from './traceIngest.js';

vi.mock('./runner.js', async (원본) => ({ ...(await 원본<typeof import('./runner.js')>()), callRunner: vi.fn() }));
vi.mock('./execFinish.js', () => ({ finishExec: vi.fn(async () => undefined), 실행단위를시작한다: vi.fn(async () => undefined) }));
vi.mock('./store.js', () => ({ finishItem: vi.fn(async () => undefined), finishRun: vi.fn(async () => undefined) }));
vi.mock('./notify.js', () => ({ notifyRun: vi.fn(async () => undefined) }));
vi.mock('./traceIngest.js', () => ({ trace적재를맡긴다: vi.fn(async () => undefined) }));
vi.mock('../apidoc/runCompare.js', () => ({ 실행문서비교: vi.fn(async () => undefined) }));
vi.mock('./farmToken.js', () => ({ 실행팜토큰: vi.fn(async () => undefined), 실행표시: vi.fn(async () => ({})) }));
// 정기 실행 회차의 예약이다. 테스트가 표를 채운다. 예약 번호표의 할당은 회차가 반납한다
const 예약표 = vi.hoisted(() => new Map<string, { 번호표: string; 끝: number }>());
vi.mock('../sched/reserveRun.js', async (원본) => {
  const 진짜 = await 원본<typeof import('../sched/reserveRun.js')>();
  const 실행이놓는다: typeof 진짜.실행이놓는다 = async (...것) => (것[5].startsWith('sched-') ? undefined : 진짜.실행이놓는다(...것));
  return { ...진짜, 회차예약들: async () => 예약표, 실행이놓는다 };
});
vi.mock('./prep.js', () => ({
  준비를끊는다: vi.fn(),
  준비실패로닫는다: vi.fn(async () => true),
  준비하고돌린다: vi.fn(async (_runId: number, _멈췄나: () => boolean, 돌리기: () => Promise<void>) => {
    await 돌리기();
    return { 결과: '돎' };
  }),
}));

const 프로시저 = 'XDP-TP-001';
const 케이스 = (historyId: number, tcId: string, 더?: Partial<PendingItem>): PendingItem => ({
  historyId,
  execId: 50,
  procId: 프로시저,
  tcId,
  platform: 'android',
  filePath: 'xdp/XDP-TP-001.spec.ts',
  baseUrl: 'http://x',
  params: { 본문: tcId },
  expected: {},
  timeoutMs: 300_000,
  ...더,
});
const 셋 = (): PendingItem[] => [케이스(51, 'XDP-FN-101'), 케이스(52, 'XDP-FN-102'), 케이스(53, 'XDP-FN-103')];

// 가짜 러너 — 프로시저 요청만 온다(옛 형태는 callRunner 를 흉내 낸다)
const 러너 = vi.fn<(요청: ExecuteRequest) => Promise<ExecuteResponse>>();
const 러너서버 = http.createServer((req, res) => {
  if (req.method !== 'POST') return void res.writeHead(200, { 'content-type': 'application/json' }).end('{"ok":true}');
  const 조각: Buffer[] = [];
  req.on('data', (c: Buffer) => 조각.push(c));
  req.on('end', () => {
    void 러너(JSON.parse(Buffer.concat(조각).toString('utf8')) as ExecuteRequest).then((답) => res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(답)));
  });
});
const 옛주소 = process.env.RUNNER_URL;
beforeAll(async () => {
  await new Promise<void>((ok) => 러너서버.listen(0, '127.0.0.1', ok));
  process.env.RUNNER_URL = `http://127.0.0.1:${String((러너서버.address() as AddressInfo).port)}`;
});
afterAll(async () => {
  if (옛주소 === undefined) delete process.env.RUNNER_URL;
  else process.env.RUNNER_URL = 옛주소;
  await new Promise((ok) => 러너서버.close(ok));
});

describe('단위로묶는다', () => {
  it('같은 실행 단위 번호의 케이스 줄을 도는 차례대로 한 묶음으로 만들고 옛 형태 케이스는 줄 하나짜리 묶음이다', () => {
    const 옛 = 케이스(9, 'XDP-FN-201', { execId: 9 });
    delete 옛.procId;
    const 단위들 = 단위로묶는다([...셋(), 옛]);
    expect(단위들.map((u) => [u.execId, u.procId, u.케이스들.map((c) => c.tcId)])).toEqual([
      [50, 프로시저, ['XDP-FN-101', 'XDP-FN-102', 'XDP-FN-103']],
      [9, undefined, ['XDP-FN-201']],
    ]);
  });
});

describe('dispatch 의 프로시저 실행 단위', () => {
  const 팜 = 'http://farm.test';
  const 받음: string[] = [];

  // 조건 잡기는 목록의 첫 디바이스를 내주고 비었으면 409 다 (도메인/실행 §3.2 「멀티 디바이스 실행」 「디바이스 잡기」)
  function 가짜팜(기기들: { serial: string }[]): void {
    vi.stubGlobal('fetch', async (주소: string | URL | Request, 설정?: RequestInit) => {
      const 길 = String(주소).replace(팜, '');
      // 번호표는 사용 시작마다 새 값이라 빼고 적는다. 번호표가 맞는지는 devicesRun.test 가 본다
      const { ticket: _번호표, ...몸 } = (설정?.body ? JSON.parse(String(설정.body)) : {}) as Record<string, unknown>;
      받음.push(`${설정?.method ?? 'GET'} ${길}${Object.keys(몸).length > 0 ? ` ${JSON.stringify(몸)}` : ''}`);
      if (길 === '/api/devices/acquire') {
        return 기기들.length === 0 ? new Response('{"value":{}}', { status: 409 }) : new Response(JSON.stringify({ value: { held: { serial: 기기들[0]!.serial } } }), { status: 200 });
      }
      return new Response(JSON.stringify({ value: { devices: 기기들 } }), { status: 200 });
    });
  }
  const 잡고놓기 = (): string[] => 받음.filter((줄) => 줄.startsWith('POST /api/devices/acquire') || 줄.startsWith('DELETE '));

  beforeEach(() => {
    process.env.DEVICE_FARM_URL = 팜;
    러너.mockImplementation(async (요청) => 러너답(요청));
  });

  afterEach(() => {
    러너.mockReset();
    vi.mocked(finishExec).mockReset().mockResolvedValue(undefined);
    vi.mocked(실행단위를시작한다).mockClear();
    vi.mocked(finishItem).mockClear();
    vi.mocked(trace적재를맡긴다).mockClear();
    vi.unstubAllGlobals();
    delete process.env.DEVICE_FARM_URL;
    받음.length = 0;
  });

  it('케이스 줄 셋을 요청 하나로 보내고 답을 실행 단위 하나로 저장한다 — 디바이스는 조건 잡기로 한 번 잡는다', async () => {
    가짜팜([{ serial: 'R3CR10TCVCD' }]);

    await dispatch(9301, 셋());

    expect(callRunner).not.toHaveBeenCalled();
    expect(러너).toHaveBeenCalledTimes(1);
    const 요청 = 러너.mock.calls[0]![0];
    expect(요청).toMatchObject({
      runId: 9301,
      historyId: 50,
      procId: 프로시저,
      platform: 'android',
      filePath: 'xdp/XDP-TP-001.spec.ts',
      udid: 'R3CR10TCVCD',
      // 러너 한도는 케이스 줄 한도의 합이다
      timeoutMs: 900_000,
      cases: [
        { tcId: 'XDP-FN-101', params: { 본문: 'XDP-FN-101' }, expected: {} },
        { tcId: 'XDP-FN-102', params: { 본문: 'XDP-FN-102' }, expected: {} },
        { tcId: 'XDP-FN-103', params: { 본문: 'XDP-FN-103' }, expected: {} },
      ],
    });
    // 앱은 30분을 잡고 보내기 전 · 도는 동안 늘린다
    expect(잡고놓기()).toEqual(['POST /api/devices/acquire {"minutes":30}', 'DELETE /api/devices/R3CR10TCVCD/hold']);
    expect(받음).toContain('POST /api/devices/R3CR10TCVCD/hold/extend');
    expect(실행단위를시작한다).toHaveBeenCalledWith(50);
    expect(vi.mocked(finishExec).mock.calls.map(([번호, 받은답]) => [번호, 받은답.results.map((r) => r.status)])).toEqual([[50, ['PASS', 'PASS', 'PASS']]]);
    expect(finishItem).not.toHaveBeenCalled();
    expect(vi.mocked(trace적재를맡긴다).mock.calls.map(([번호]) => 번호)).toEqual([51, 52, 53]);
  });

  it('케이스가 일곱이라 35분 도는 실행 단위도 30분을 잡는다 — 길게 잡지 않고 도는 동안 늘린다(도는동안늘린다)', async () => {
    가짜팜([{ serial: 'R3CR10TCVCD' }]);

    await dispatch(9302, Array.from({ length: 7 }, (_, k) => 케이스(60 + k, `XDP-FN-11${String(k)}`)));

    expect(잡고놓기()).toEqual(['POST /api/devices/acquire {"minutes":30}', 'DELETE /api/devices/R3CR10TCVCD/hold']);
  });

  it('폰을 못 잡으면 러너에 안 보내고 케이스 줄마다 그 이유의 미실행으로 한 번에 닫는다', async () => {
    가짜팜([]);

    await dispatch(9303, 셋());

    expect(러너).not.toHaveBeenCalled();
    const [번호, 받은답] = vi.mocked(finishExec).mock.calls[0]!;
    expect(번호).toBe(50);
    expect(받은답.results.map((r) => [r.tcId, r.status, r.error?.message])).toEqual([
      ['XDP-FN-101', 'NA', 'Device VISION 에 빈 디바이스가 없습니다'],
      ['XDP-FN-102', 'NA', 'Device VISION 에 빈 디바이스가 없습니다'],
      ['XDP-FN-103', 'NA', 'Device VISION 에 빈 디바이스가 없습니다'],
    ]);
    expect(받은답.error?.message).toBe('Device VISION 에 빈 디바이스가 없습니다');
  });

  it('저장이 깨지면 그 실행 단위의 케이스 줄을 미실행으로 닫아 실행이 RUNNING 에 남지 않게 한다', async () => {
    const 로그 = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    가짜팜([{ serial: 'R3CR10TCVCD' }]);
    vi.mocked(finishExec).mockRejectedValueOnce(new Error('unsupported Unicode escape sequence'));

    await dispatch(9304, 셋());
    로그.mockRestore();

    expect(vi.mocked(finishExec).mock.calls.map(([번호, 받은답]) => [번호, 받은답.results.map((r) => r.status), 받은답.error])).toEqual([
      [50, ['PASS', 'PASS', 'PASS'], undefined],
      [50, ['NA', 'NA', 'NA'], { message: '결과를 저장하지 못했습니다', stack: 'unsupported Unicode escape sequence' }],
    ]);
  });

  it('같은 프로시저의 실행 단위(반복 회차)는 앞 것이 끝난 뒤에 간다', async () => {
    가짜팜([{ serial: 'R3CR10TCVCD' }]);
    let 첫회차를끝낸다 = (): void => undefined;
    const 시작: number[] = [];
    러너.mockImplementation(async (요청) => {
      시작.push(요청.historyId);
      if (요청.historyId === 50) await new Promise<void>((done) => { 첫회차를끝낸다 = done; });
      return 러너답(요청);
    });

    const 끝 = dispatch(9306, [케이스(51, 'XDP-FN-101'), 케이스(52, 'XDP-FN-102'), 케이스(61, 'XDP-FN-101', { execId: 60 }), 케이스(62, 'XDP-FN-102', { execId: 60 })]);
    await vi.waitFor(() => expect(시작).toEqual([50]));
    첫회차를끝낸다();
    await 끝;

    expect(시작).toEqual([50, 60]);
  });

  it('옛 형태 케이스와 섞인 실행은 옛 형태는 케이스 줄 하나로, 프로시저는 실행 단위 하나로 저장한다', async () => {
    가짜팜([{ serial: 'R3CR10TCVCD' }]);
    vi.mocked(callRunner).mockImplementation(async (_runId, item) => ({ historyId: item.historyId, status: 'PASS', durationMs: 1, steps: [] }));
    const 옛 = 케이스(9, 'XDP-FN-201', { execId: 9, platform: 'desktop' });
    delete 옛.procId;

    await dispatch(9305, [...셋(), 옛]);
    vi.mocked(callRunner).mockReset();

    expect(vi.mocked(finishItem).mock.calls.map(([번호]) => 번호)).toEqual([9]);
    expect(vi.mocked(finishExec).mock.calls.map(([번호]) => 번호)).toEqual([50]);
  });
});

describe('도는 동안 디바이스 할당이 종료됐을 때', () => {
  const 팜 = 'http://farm.test';
  const 예약지남 = '예약 시간이 지나 실행하지 못했습니다';

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    process.env.DEVICE_FARM_URL = 팜;
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    delete process.env.DEVICE_FARM_URL;
    예약표.clear();
    러너.mockReset();
    vi.mocked(callRunner).mockReset();
    vi.mocked(finishExec).mockClear();
    vi.mocked(finishItem).mockClear();
  });

  /** 할당을 1분 남기고 준다. 뒤에 다른 예약이 있어 연장도, 같은 번호표로 다시 요청하는 것도 거절한다. 다시 요청한 수를 돌려준다 */
  function 종료되는팜(): { 다시: () => number } {
    let 할당 = 0;
    vi.stubGlobal('fetch', async (주소: string | URL | Request, 설정?: RequestInit) => {
      const 길 = String(주소).replace(팜, '');
      const 답 = (status: number, value: object) => new Response(JSON.stringify({ value }), { status });
      if (설정?.method !== 'POST') return 답(200, {});
      if (길 !== '/api/devices/acquire' && 길 !== '/api/devices/R1/hold') return 답(409, { refused: '15:30 부터 kim 예약이 있어 그 앞까지만 씁니다' });
      return (할당 += 1) === 1 ? 답(200, { held: { serial: 'R1', until: 5_060_000, now: 5_000_000 } }) : 답(409, { refused: '번호표가 다른 사용입니다' });
    });
    return { 다시: () => 할당 - 1 };
  }
  const 끊김 = { message: '비전에 없는 세션: d7c23df1', stack: 'WebDriverError: 비전에 없는 세션: d7c23df1\n    at back' };
  const 절차 = { seq: 2, title: '뒤로 간다', status: 'FAIL' as const, durationMs: 1, assertions: [], error: 끊김 };
  /** 첫 케이스는 Pass, 둘째는 세션이 끊겨 Fail, 셋째는 둘째에 막혀 Blocked 로 답한다. 도는 데 흐른ms 가 걸린다 */
  const 끊기는러너 = (흐른ms: number) => async (요청: ExecuteRequest): Promise<ExecuteResponse> => {
    vi.setSystemTime(Date.now() + 흐른ms);
    const 답 = 러너답(요청);
    답.results[1] = { ...답.results[1]!, status: 'FAIL', steps: [절차], error: 끊김 };
    답.results[2] = { ...답.results[2]!, status: 'NA', error: { message: 'BLOCKED' }, blockedBy: 답.results[1].tcId };
    return 답;
  };
  const 저장한것 = () => vi.mocked(finishExec).mock.calls.map(([번호, 답]) => [번호, 답.results.map((r) => [r.status, r.error?.message, r.blockedBy])]);

  it('예약 시간에 끊긴 프로시저는 Pass 를 두고 Fail · Blocked 를 예약 시간이 지났다는 미실행으로 저장한다. 남은 프로시저도 같은 사유다 (실행 21467)', async () => {
    예약표.set('R1', { 번호표: 'sched-7', 끝: Date.now() + 60_000 });
    종료되는팜();
    러너.mockImplementation(끊기는러너(120_000));

    await dispatch(9401, [...셋(), 케이스(61, 'XDP-FN-201', { execId: 60, procId: 'XDP-TP-002' })].map((c) => ({ ...c, 고른: ['R1'] })));

    expect(러너).toHaveBeenCalledTimes(1);
    expect(저장한것()).toEqual([
      [50, [['PASS', undefined, undefined], ['NA', 예약지남, undefined], ['NA', 예약지남, undefined]]],
      [60, [['NA', 예약지남, undefined]]],
    ]);
    // 어디까지 갔고 무슨 오류로 끊겼는지는 상세에 남는다
    const 끊긴 = vi.mocked(finishExec).mock.calls[0]![1].results[1]!;
    expect(끊긴.steps).toEqual([절차]);
    expect(끊긴.error?.stack).toBe(끊김.stack);
  });

  it('할당이 종료되기 전에 난 Fail 과 그 Fail 에 막힌 Blocked 는 그대로 저장한다. 종료된 뒤 끊긴 케이스와 가지 못한 케이스만 미실행이다', async () => {
    종료되는팜();
    const 시작 = Date.now();
    const 깨진절차 = (초: number, 더 = {}) => ({ seq: 초, title: '확인한다', status: 'FAIL' as const, startedAt: new Date(시작 + 초 * 1_000).toISOString(), durationMs: 1_000, assertions: [], ...더 });
    러너.mockImplementation(async (요청) => {
      vi.setSystemTime(시작 + 120_000);
      const 결과 = [
        // 할당은 60초에 종료된다. 10초에 값이 틀렸고, 다음 케이스는 20초에 그 탓으로 준비가 깨졌다
        { status: 'FAIL' as const, steps: [깨진절차(10)] },
        { status: 'NA' as const, steps: [깨진절차(20, { error: { message: '단추를 찾지 못했다' } })], error: { message: 'BLOCKED' }, blockedBy: 'XDP-FN-101' },
        { status: 'FAIL' as const, steps: [깨진절차(61, { error: 끊김 })], error: 끊김 },
        // kit 은 가까운 앞 케이스의 막은 케이스를 물려준다. 못 간 이유는 할당 종료다
        { status: 'NA' as const, steps: [], error: { message: 'BLOCKED' }, blockedBy: 'XDP-FN-101' },
      ];
      return { historyId: 요청.historyId, durationMs: 1, results: 요청.cases.map(({ tcId }, i) => ({ tcId, durationMs: 1, ...결과[i]! })) };
    });

    await dispatch(9404, [...셋(), 케이스(54, 'XDP-FN-104')]);

    const 종료 = 'Device VISION 의 디바이스 할당 시간이 종료되어 실행하지 못했습니다';
    expect(저장한것()).toEqual([[50, [['FAIL', undefined, undefined], ['NA', 'BLOCKED', 'XDP-FN-101'], ['NA', 종료, undefined], ['NA', 종료, undefined]]]]);
  });

  it('할당이 살아 있을 때 난 "비전에 없는 세션"은 Fail · Blocked 그대로 저장하고 Device VISION 에 묻지 않는다', async () => {
    const 팜가짜 = 종료되는팜();
    러너.mockImplementation(끊기는러너(0));

    await dispatch(9402, 셋());

    expect(저장한것()).toEqual([[50, [['PASS', undefined, undefined], ['FAIL', 끊김.message, undefined], ['NA', 'BLOCKED', 'XDP-FN-102']]]]);
    expect(팜가짜.다시()).toBe(0);
  });

  it('옛 형태 케이스도 같다. 예약이 아닌 실행이면 할당 시간이 종료됐다는 사유다', async () => {
    종료되는팜();
    vi.mocked(callRunner).mockImplementation(async (_runId, item) => {
      vi.setSystemTime(Date.now() + 120_000);
      return { historyId: item.historyId, status: 'FAIL', durationMs: 1, steps: [], error: 끊김 };
    });
    const 옛 = 케이스(9, 'XDP-FN-301', { execId: 9 });
    delete 옛.procId;

    await dispatch(9403, [옛]);

    expect(vi.mocked(finishItem).mock.calls.map(([번호, r]) => [번호, r.status, r.error])).toEqual([
      [9, 'NA', { message: 'Device VISION 의 디바이스 할당 시간이 종료되어 실행하지 못했습니다', stack: 끊김.stack }],
    ]);
  });
});

describe('도는동안늘린다', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('프로시저가 도는 동안 5분마다 늘리기를 부르고 끝나면 멈춘다', async () => {
    vi.useFakeTimers();
    const 늘린다 = vi.fn(async () => undefined);
    let 끝낸다 = (): void => undefined;
    const 일 = 도는동안늘린다(늘린다, () => new Promise<void>((done) => { 끝낸다 = done; }));

    await vi.advanceTimersByTimeAsync(11 * 60_000);
    expect(늘린다).toHaveBeenCalledTimes(2);

    끝낸다();
    await 일;
    await vi.advanceTimersByTimeAsync(20 * 60_000);
    expect(늘린다).toHaveBeenCalledTimes(2);
  });
});
