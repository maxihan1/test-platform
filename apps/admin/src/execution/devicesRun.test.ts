// 정식 실행의 앱 · 게임 항목을 디바이스 n대로 — 조건 잡기 · 묶음 담기 · 덜 잡힘 · 혼자 도는 줄 · 멀티 디바이스 케이스 두 대 · 미리 닫을 이유 (도메인/실행 §3.2 "멀티 디바이스 실행")

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { 두대못받음, 디바이스로돌린다 } from './devicesRun.js';
import { 단위를닫는다, type 실행단위 } from './execUnit.js';
import type { 할당끝남 } from './farmAcquire.js';
import { 실행표시 } from './farmToken.js';
import { 디바이스를놓는다, 디바이스를바로잡는다 } from './phone.js';
import type { 나눔표 } from './multiDevice.js';
import type { 잡은폰 } from './runner.js';
import type { PendingItem } from './store.js';

vi.mock('./execUnit.js', async (원본) => ({ ...(await 원본<typeof import('./execUnit.js')>()), 단위를닫는다: vi.fn(async () => undefined) }));
vi.mock('./farmToken.js', () => ({ 실행팜토큰: vi.fn(async () => undefined), 실행표시: vi.fn(async () => ({})) }));
// 정기 실행 회차의 예약 — 테스트가 표를 채운다. 회차가 실행 중인 때라 예약 번호표는 반납하지 않는다(회차가 닫혔을 때의 반납은 sched/reserve-run-db 테스트가 본다)
const 예약표 = vi.hoisted(() => new Map<string, { 번호표: string; 끝: number }>());
vi.mock('../sched/reserveRun.js', async () => {
  const { 폰을돌려준다 } = await import('./farm.js');
  return {
    회차예약들: vi.fn(async () => 예약표),
    실행이놓는다: vi.fn(async (_run: number, 팜: string, serial: string, 부르기: typeof fetch, 토큰: string | undefined, 번호표: string) => {
      if (!번호표.startsWith('sched-')) await 폰을돌려준다(팜, serial, 부르기, 토큰, 번호표);
    }),
  };
});

const 팜 = 'http://farm.test';
const 답 = (status: number, value: unknown): Response => new Response(JSON.stringify({ value }), { status });

/**
 * 빈 디바이스 목록을 앞에서부터 내주는 가짜 팜 — 놓은 디바이스는 다시 내주지 않는다.
 * 번호표는 불림에 적지 않고 따로 본다. 할당한 요청의 번호표와 다른 연장 · 반납은 틀림에 적는다 (러너 §5.2 "번호표")
 */
function 가짜팜(빈: string[], 거절 = '모두 사용 중(kim)') {
  const 불림: string[] = [];
  const 번호표들 = new Map<string, unknown>();
  const 틀림: string[] = [];
  const 부르기 = vi.fn(async (주소: string | URL | Request, 설정?: RequestInit) => {
    const 길 = String(주소).replace(팜, '');
    const 방법 = 설정?.method ?? 'GET';
    const { ticket, ...나머지 } = (설정?.body === undefined ? {} : JSON.parse(String(설정.body))) as Record<string, unknown>;
    불림.push(`${방법} ${길}${방법 === 'POST' && Object.keys(나머지).length > 0 ? ` ${JSON.stringify(나머지)}` : ''}`);
    if (길 === '/api/devices/acquire') {
      const 폰 = 빈.shift();
      if (폰 !== undefined) 번호표들.set(폰, ticket);
      return 폰 === undefined ? 답(409, { refused: 거절 }) : 답(200, { held: { serial: 폰, screen: `https://vision.test/#${폰}` } });
    }
    const 쓴곳 = /^\/api\/devices\/([^/]+)\/hold(\/extend)?$/.exec(길)?.[1];
    if (쓴곳 !== undefined && (typeof ticket !== 'string' || ticket !== 번호표들.get(쓴곳))) 틀림.push(`${방법} ${길}`);
    if (길 === '/api/devices') return 답(200, { devices: [{ serial: 'P1', model: 'Galaxy S24' }] });
    return 답(200, {});
  });
  return { 부르기: 부르기 as unknown as typeof fetch, 불림, 번호표들, 틀림, 놓은: () => 불림.filter((x) => x.startsWith('DELETE')).map((x) => x.split('/')[3]) };
}

const 항목 = (번호: number, 나눔?: 나눔표, 더: Partial<PendingItem> = {}): PendingItem => ({
  historyId: 번호,
  execId: 번호,
  tcId: `XT-FN-${번호}`,
  platform: 'android',
  filePath: 'xt/x.spec.ts',
  baseUrl: 'https://qa.example.com',
  params: {},
  expected: {},
  timeoutMs: 300_000,
  ...(나눔 !== undefined && { 나눔 }),
  ...더,
});
const 단위 = (item: PendingItem): 실행단위 => ({ execId: item.execId, 케이스들: [item] });

function 보류(): { 약속: Promise<void>; 풀기: () => void } {
  let 풀기 = (): void => undefined;
  const 약속 = new Promise<void>((done) => (풀기 = done));
  return { 약속, 풀기 };
}

describe('디바이스로돌린다', () => {
  const 돈것: [number, 잡은폰 | undefined][] = [];
  const 돌기 = vi.fn(async (u: 실행단위, 폰: 잡은폰 | undefined) => {
    돈것.push([u.execId, 폰]);
  });
  const 설정 = (부르기: typeof fetch, 더 = {}) => ({ runId: 1, 멈췄나: () => false, 돌기, 부르기, 쉬기: vi.fn(async () => undefined), ...더 });

  beforeEach(() => {
    process.env.DEVICE_FARM_URL = 팜;
  });

  afterEach(() => {
    delete process.env.DEVICE_FARM_URL;
    돈것.length = 0;
    돌기.mockClear();
    예약표.clear();
    vi.useRealTimers();
    vi.mocked(단위를닫는다).mockClear();
  });

  it('고른 대수와 묶음 수 가운데 작은 수만큼 조건 잡기로 잡고 묶음마다 다른 디바이스에서 돈 뒤 모두 놓는다', async () => {
    const 팜가짜 = 가짜팜(['P1', 'P2', 'P3', 'P4']);
    const 표 = (묶음: number, 시간: number): 나눔표 => ({ 대수: 5, 묶음, 시간 });
    await 디바이스로돌린다([항목(1, 표(0, 300)), 항목(2, 표(1, 200)), 항목(3, 표(0, 300)), 항목(4, 표(2, 100))].map(단위), 설정(팜가짜.부르기));

    // 묶음 셋이라 다섯 대를 골랐어도 셋만 잡는다. 앱은 30분 잡기다
    expect(팜가짜.불림.filter((x) => x.startsWith('POST /api/devices/acquire'))).toEqual(Array(3).fill('POST /api/devices/acquire {"minutes":30}'));
    const 어디 = new Map(돈것.map(([번호, 폰]) => [번호, 폰?.udid]));
    expect(어디.get(1)).toBe(어디.get(3));
    expect(new Set([어디.get(1), 어디.get(2), 어디.get(4)]).size).toBe(3);
    expect(돈것.find(([번호]) => 번호 === 1)?.[1]).toMatchObject({ 화면: `https://vision.test/#${어디.get(1)!}` });
    expect(팜가짜.놓은().sort()).toEqual(['P1', 'P2', 'P3']);
  });

  it('조건 할당마다 다른 번호표를 싣고 그 디바이스의 연장 · 반납에 같은 번호표를 싣는다. 같은 계정의 다른 일이 쓰는 디바이스는 반납하지 않는다 (러너 §5.2 "번호표")', async () => {
    const 팜가짜 = 가짜팜(['P1', 'P2']);
    const 표 = (묶음: number): 나눔표 => ({ 대수: 2, 묶음, 시간: 1 });
    await 디바이스로돌린다([항목(1, 표(0), { engine: 'GAME' }), 항목(2, 표(1), { engine: 'GAME' })].map(단위), 설정(팜가짜.부르기));

    const 값들 = [...팜가짜.번호표들.values()];
    expect(값들).toHaveLength(2);
    expect(값들.every((t) => typeof t === 'string' && /^[A-Za-z0-9._:-]{1,64}$/.test(t))).toBe(true);
    expect(new Set(값들).size).toBe(2);
    expect(팜가짜.불림.filter((x) => x.includes('/hold'))).not.toHaveLength(0);
    expect(팜가짜.틀림).toEqual([]);
  });

  it('빈 디바이스가 고른 대수보다 적으면 잡힌 만큼으로 돌고 한 디바이스가 묶음 여럿을 차례로 돈다', async () => {
    const 팜가짜 = 가짜팜(['P1']);
    const 표 = (묶음: number): 나눔표 => ({ 대수: 3, 묶음, 시간: 1 });
    await 디바이스로돌린다([항목(1, 표(0)), 항목(2, 표(1)), 항목(3, 표(2))].map(단위), 설정(팜가짜.부르기));

    expect(돈것.map(([번호, 폰]) => [번호, 폰?.udid])).toEqual([
      [1, 'P1'],
      [2, 'P1'],
      [3, 'P1'],
    ]);
    expect(단위를닫는다).not.toHaveBeenCalled();
  });

  /** 번호로 할당(POST /api/devices/:serial/hold)만 받는 가짜 팜 — 바쁜 번호도, 연결이 끊긴 번호도 Device VISION 처럼 409 다 */
  function 번호팜(바쁜: string[], 없는: string[] = [], 끊김: string[] = []) {
    const 불림: string[] = [];
    const 번호표: string[] = [];
    const 부르기 = vi.fn(async (주소: string | URL | Request, 설정?: RequestInit) => {
      const 길 = String(주소).replace(팜, '');
      const 방법 = 설정?.method ?? 'GET';
      불림.push(`${방법} ${길}`);
      번호표.push(`${방법} ${길} ${String((JSON.parse(String(설정?.body ?? '{}')) as { ticket?: unknown }).ticket)}`);
      const 번호 = /^\/api\/devices\/([^/]+)\/hold$/.exec(길)?.[1];
      if (방법 === 'POST' && 번호 !== undefined && 끊김.includes(번호)) throw new Error('The operation was aborted due to timeout');
      if (방법 === 'POST' && 번호 !== undefined && 바쁜.includes(번호)) return 답(409, { refused: '사용 중(lee)' });
      if (방법 === 'POST' && 번호 !== undefined && 없는.includes(번호)) return 답(409, { refused: '디바이스가 지금 연결돼 있지 않습니다' });
      return 답(200, {});
    });
    return { 부르기: 부르기 as unknown as typeof fetch, 불림, 번호표 };
  }

  // exclusive 라 내가 못 받은 할당이 남으면 같은 실행이 그 번호를 다시 요청할 때 자기 할당에 거절된다 (AFX-F8-01 명세 리뷰)
  it('선택한 디바이스 할당의 답을 못 받으면 그 번호에 반납을 한 번 보내고 다음 번호로 간다', async () => {
    const 팜가짜 = 번호팜([], [], ['A']);
    const 고른 = ['A', 'B'];
    const 표 = (묶음: number): 나눔표 => ({ 대수: 2, 묶음, 시간: 1 });
    await 디바이스로돌린다([항목(1, 표(0), { 고른 }), 항목(2, 표(1), { 고른 })].map(단위), 설정(팜가짜.부르기));

    expect(팜가짜.불림.indexOf('DELETE /api/devices/A/hold')).toBeGreaterThan(팜가짜.불림.indexOf('POST /api/devices/A/hold'));
    expect(돈것.map(([, 폰]) => 폰?.udid)).toContain('B');
    // 반납은 사용 시작과 같은 번호표다. 같은 계정의 다른 일이 A 를 쓰고 있었으면 VISION 이 거절한다 (러너 §5.2 "번호표")
    // 다시 할당해 볼 때는 사용 시작마다 새 번호표다
    const A = 팜가짜.번호표.filter((x) => x.includes('/api/devices/A/hold'));
    expect(A.length % 2).toBe(0);
    for (let i = 0; i < A.length; i += 2) {
      const [시작, 반납] = [A[i]!.split(' '), A[i + 1]!.split(' ')];
      expect([시작[0], 반납[0]]).toEqual(['POST', 'DELETE']);
      expect(시작[2]).not.toBe('undefined');
      expect(반납[2]).toBe(시작[2]);
    }
    expect(new Set(A.map((x) => x.split(' ')[2])).size).toBe(A.length / 2);
  });

  it('실행 창에서 선택한 디바이스가 있으면 조건 잡기 대신 그 번호로 할당하고 사용 중인 번호는 건너뛴다', async () => {
    const 팜가짜 = 번호팜(['B']);
    const 고른 = ['A', 'B', 'C'];
    const 표 = (묶음: number): 나눔표 => ({ 대수: 3, 묶음, 시간: 1 });
    await 디바이스로돌린다([항목(1, 표(0), { 고른 }), 항목(2, 표(1), { 고른 }), 항목(3, 표(2), { 고른 })].map(단위), 설정(팜가짜.부르기));

    expect(팜가짜.불림.some((x) => x.includes('acquire'))).toBe(false);
    expect(new Set(돈것.map(([, 폰]) => 폰?.udid))).toEqual(new Set(['A', 'C']));
    expect(팜가짜.불림.filter((x) => x.startsWith('DELETE')).map((x) => x.split('/')[3]).sort()).toEqual(['A', 'C']);
  });

  it('정기 실행 회차가 예약한 디바이스는 그 예약 번호표로 할당 · 연장하고 다 돌아도 반납하지 않는다 — 회차가 반납한다 (정기실행 §3.16 "회차가 실행할 때")', async () => {
    예약표.set('R1', { 번호표: 'sched-7', 끝: Date.now() + 3_600_000 });
    const 팜가짜 = 번호팜([]);
    await 디바이스로돌린다([항목(1, undefined, { 고른: ['R1'] }), 항목(2, undefined, { 고른: ['R1'] })].map(단위), 설정(팜가짜.부르기));

    expect(돈것.map(([id, 폰]) => [id, 폰?.udid])).toEqual([[1, 'R1'], [2, 'R1']]);
    const R1 = 팜가짜.번호표.filter((x) => x.includes('/api/devices/R1/hold'));
    expect(R1.length).toBeGreaterThan(1);
    expect(R1.every((x) => x.endsWith(' sched-7'))).toBe(true);
    expect(팜가짜.불림.some((x) => x.startsWith('DELETE'))).toBe(false);
  });

  /** R1 을 1분 남은 할당으로 준다. 같은 번호표로 다시 요청하면 다시답 차례다. 연장은 늘 거절한다 */
  function 예약팜(다시답: () => Response) {
    let 할당 = 0;
    return vi.fn(async (주소: string | URL | Request, 설정?: RequestInit) => {
      const 길 = String(주소).replace(팜, '');
      if (길.endsWith('/hold/extend')) return 답(409, { refused: '늘리기는 사용 종료 10분 전부터 할 수 있습니다' });
      if (길 === '/api/devices/R1/hold' && 설정?.method === 'POST') return (할당 += 1) === 1 ? 답(200, { held: { until: 5_060_000, now: 5_000_000 } }) : 다시답();
      return 답(200, {});
    }) as unknown as typeof fetch;
  }

  it('예약 디바이스의 사용 종료 시각이 지났고 VISION 이 다음 예약에 넘겼으면 남은 단위를 보내지 않고 예약 시간이 지났다는 사유로 닫는다', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    예약표.set('R1', { 번호표: 'sched-7', 끝: Date.now() + 60_000 });
    // 첫 단위가 도는 동안 사용 종료 시각(1분 뒤)이 지난다
    돌기.mockImplementationOnce(async (u, 폰) => {
      돈것.push([u.execId, 폰]);
      vi.setSystemTime(Date.now() + 120_000);
    });
    await 디바이스로돌린다(
      [항목(1, undefined, { 고른: ['R1'] }), 항목(2, undefined, { 고른: ['R1'] })].map(단위),
      설정(예약팜(() => 답(409, { refused: 'kim 의 예약 시간입니다 (13:00 까지)' }))),
    );

    expect(돈것.map(([id]) => id)).toEqual([1]);
    expect(vi.mocked(단위를닫는다).mock.calls.map(([u, 이유]) => [u.execId, 이유])).toEqual([[2, '예약 시간이 지나 실행하지 못했습니다']]);
  });

  it('이 실행의 연장이 거절돼도 1분 점검이 먼저 연장했으면(같은 번호표로 다시 요청한 할당의 끝이 남음) 다음 단위를 그대로 보낸다', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    예약표.set('R1', { 번호표: 'sched-7', 끝: Date.now() + 60_000 });
    돌기.mockImplementationOnce(async (u, 폰) => {
      돈것.push([u.execId, 폰]);
      vi.setSystemTime(Date.now() + 120_000);
    });
    await 디바이스로돌린다(
      [항목(1, undefined, { 고른: ['R1'] }), 항목(2, undefined, { 고른: ['R1'] })].map(단위),
      설정(예약팜(() => 답(200, { held: { until: 7_000_000, now: 5_000_000 } }))),
    );

    expect(돈것.map(([id]) => id)).toEqual([1, 2]);
    expect(단위를닫는다).not.toHaveBeenCalled();
  });

  const 할당종료 = 'Device VISION 의 디바이스 할당 시간이 종료되어 실행하지 못했습니다';

  /** 디바이스마다 남은 시간 뒤에 할당이 종료되는 가짜 팜. 뒤에 다른 예약이 있어 연장도, 같은 번호표로 다시 요청하는 것도 거절한다 */
  function 종료되는팜(남은ms: Record<string, number>) {
    const 빈 = Object.keys(남은ms);
    const 불림: string[] = [];
    const 부르기 = vi.fn(async (주소: string | URL | Request, 설정?: RequestInit) => {
      const 길 = String(주소).replace(팜, '');
      불림.push(`${설정?.method ?? 'GET'} ${길}`);
      if (설정?.method !== 'POST') return 답(200, {});
      const 번호 = 길 === '/api/devices/acquire' ? 빈[0] : /^\/api\/devices\/([^/]+)\/hold$/.exec(길)?.[1];
      if (번호 === undefined || !빈.includes(번호)) return 답(409, { refused: 'kim 의 예약 시간입니다 (16:00 까지)' });
      빈.splice(빈.indexOf(번호), 1);
      return 답(200, { held: { serial: 번호, until: 5_000_000 + 남은ms[번호]!, now: 5_000_000 } });
    }) as unknown as typeof fetch;
    return { 부르기, 불림 };
  }

  it.each([
    ['빈 디바이스를 받은', undefined],
    ['디바이스를 선택한', ['P1']],
  ])('예약이 아닌 실행(%s 실행)도 뒤 예약 때문에 할당이 종료되면 남은 단위를 보내지 않고 할당 시간이 종료됐다는 사유로 닫는다', async (_이름, 고른) => {
    vi.useFakeTimers({ toFake: ['Date'] });
    돌기.mockImplementationOnce(async (u, 폰) => {
      돈것.push([u.execId, 폰]);
      vi.setSystemTime(Date.now() + 120_000);
    });
    const 더 = 고른 === undefined ? {} : { 고른 };
    await 디바이스로돌린다([항목(1, undefined, 더), 항목(2, undefined, 더), 항목(3, undefined, 더)].map(단위), 설정(종료되는팜({ P1: 60_000 }).부르기));

    expect(돈것.map(([id]) => id)).toEqual([1]);
    expect(vi.mocked(단위를닫는다).mock.calls.map(([u, 이유]) => [u.execId, 이유])).toEqual([[2, 할당종료], [3, 할당종료]]);
  });

  it('한 디바이스의 할당만 종료되면 그 디바이스는 묶음을 더 가져가지 않고, 남은 묶음은 살아 있는 디바이스가 실행한다', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const 팜가짜 = 종료되는팜({ P1: 60_000, P2: 3_600_000 });
    const 표 = (묶음: number, 시간: number): 나눔표 => ({ 대수: 2, 묶음, 시간 });
    const 보는돌기 = vi.fn(async (u: 실행단위, 폰: 잡은폰 | undefined) => {
      돈것.push([u.execId, 폰]);
      if (u.execId === 1) vi.setSystemTime(Date.now() + 120_000);
      // P2 는 P1 이 손을 뗄 때까지 첫 묶음을 돈다
      if (u.execId === 2) await vi.waitFor(() => expect(팜가짜.불림).toContain('DELETE /api/devices/P1/hold'));
    });
    // P1 에 묶음 0(10) · 묶음 3(1), P2 에 묶음 1(9) · 묶음 2(2)가 담긴다. P1 은 묶음 0 을 도는 사이 할당이 종료된다
    await 디바이스로돌린다([항목(1, 표(0, 10)), 항목(2, 표(1, 9)), 항목(3, 표(2, 2)), 항목(4, 표(3, 1))].map(단위), 설정(팜가짜.부르기, { 돌기: 보는돌기 }));

    expect(돈것.map(([id, 폰]) => [id, 폰?.udid])).toEqual([[1, 'P1'], [2, 'P2'], [3, 'P2'], [4, 'P2']]);
    expect(단위를닫는다).not.toHaveBeenCalled();
  });

  it('단위를 보낼 때 그 할당이 종료됐는지 묻는 함수를 같이 넘긴다. 살아 있으면 답이 없고, 종료됐으면 이유다(예약이면 예약 시간이 지났다는 문장)', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const 물음: (string | undefined)[] = [];
    const 묻는돌기 = vi.fn(async (_u: 실행단위, _폰: 잡은폰 | undefined, 끝난이유?: () => Promise<할당끝남 | undefined>) => {
      물음.push((await 끝난이유?.())?.이유);
      vi.setSystemTime(Date.now() + 120_000);
      물음.push((await 끝난이유?.())?.이유);
    });
    await 디바이스로돌린다([단위(항목(1))], 설정(종료되는팜({ P1: 60_000 }).부르기, { 돌기: 묻는돌기 }));
    예약표.set('R1', { 번호표: 'sched-7', 끝: Date.now() + 60_000 });
    await 디바이스로돌린다([단위(항목(2, undefined, { 고른: ['R1'] }))], 설정(종료되는팜({ R1: 60_000 }).부르기, { 돌기: 묻는돌기 }));

    expect(물음).toEqual([undefined, 할당종료, undefined, '예약 시간이 지나 실행하지 못했습니다']);
  });

  it('예약 구간이 지난 뒤 예약 디바이스 할당이 거절되면 기다리지 않고 예약 시간이 지났다는 사유로 닫는다 — 뒤 줄도 같다', async () => {
    예약표.set('R1', { 번호표: 'sched-7', 끝: Date.now() - 1 });
    const 팜가짜 = 번호팜(['R1']);
    const 설정값 = 설정(팜가짜.부르기);
    await 디바이스로돌린다([항목(1, undefined, { 고른: ['R1'] })].map(단위), 설정값);

    expect(돌기).not.toHaveBeenCalled();
    expect(설정값.쉬기).not.toHaveBeenCalled();
    expect(vi.mocked(단위를닫는다).mock.calls.map(([u, 이유]) => [u.execId, 이유])).toEqual([[1, '예약 시간이 지나 실행하지 못했습니다']]);
  });

  it('선택한 디바이스가 모두 사용 중이면 러너에 안 보내고 Device VISION 의 거절 이유로 닫는다', async () => {
    const 팜가짜 = 번호팜(['A', 'B']);
    await 디바이스로돌린다([항목(1, undefined, { 고른: ['A', 'B'] })].map(단위), 설정(팜가짜.부르기));

    expect(돌기).not.toHaveBeenCalled();
    expect(vi.mocked(단위를닫는다).mock.calls.map(([u, 이유]) => [u.execId, 이유])).toEqual([[1, 'Device VISION 이 디바이스를 할당하지 않았습니다: 사용 중(lee)']]);
  });

  it('선택한 디바이스를 이 서버의 다른 실행이 먼저 잠갔으면 다음 선택 디바이스를 할당하고, 못 쓴 할당은 할당해 보기를 마친 뒤 반납한다 (LEFT-F1-08)', async () => {
    const 팜가짜 = 번호팜([]);
    디바이스를바로잡는다('A');
    try {
      await 디바이스로돌린다([항목(1, undefined, { 고른: ['A', 'B'] })].map(단위), 설정(팜가짜.부르기));
    } finally {
      디바이스를놓는다('A');
    }

    expect(돈것.map(([번호, 폰]) => [번호, 폰?.udid])).toEqual([[1, 'B']]);
    expect(팜가짜.불림.filter((x) => x === 'DELETE /api/devices/A/hold')).toHaveLength(1);
  });

  // 실제 Device VISION 처럼 빈 디바이스 가운데 첫 번째를 준다. 반납한 디바이스는 다시 빈 디바이스다
  function 첫빈팜(목록: string[]) {
    const 할당중 = new Set<string>();
    const 불림: string[] = [];
    const 부르기 = vi.fn(async (주소: string | URL | Request, 설정?: RequestInit) => {
      const 길 = String(주소).replace(팜, '');
      const 방법 = 설정?.method ?? 'GET';
      불림.push(`${방법} ${길}`);
      if (길 === '/api/devices/acquire') {
        const 폰 = 목록.find((s) => !할당중.has(s));
        if (폰 === undefined) return 답(409, { refused: '모두 사용 중(kim)' });
        할당중.add(폰);
        return 답(200, { held: { serial: 폰 } });
      }
      const 번호 = /^\/api\/devices\/([^/]+)\/hold$/.exec(길)?.[1];
      if (방법 === 'DELETE' && 번호 !== undefined) 할당중.delete(번호);
      return 답(200, {});
    });
    return { 부르기: 부르기 as unknown as typeof fetch, 불림 };
  }

  it('조건 할당이 이 서버의 다른 실행이 잠근 디바이스를 주면 그 할당을 쥔 채 다시 할당해 다른 디바이스를 받고, 마친 뒤 반납한다 (LEFT-F1-08)', async () => {
    const 팜가짜 = 첫빈팜(['P0', 'P1']);
    디바이스를바로잡는다('P0');
    try {
      await 디바이스로돌린다([단위(항목(1))], 설정(팜가짜.부르기));
    } finally {
      디바이스를놓는다('P0');
    }

    expect(돈것.map(([번호, 폰]) => [번호, 폰?.udid])).toEqual([[1, 'P1']]);
    expect(팜가짜.불림.filter((x) => x.startsWith('POST /api/devices/acquire'))).toHaveLength(2);
    expect(팜가짜.불림.filter((x) => x.startsWith('DELETE')).sort()).toEqual(['DELETE /api/devices/P0/hold', 'DELETE /api/devices/P1/hold']);
  });

  it('선택한 디바이스가 Device VISION 에서 끊겼으면(409 연결돼 있지 않음) 멀티 디바이스 케이스가 30분을 기다리지 않고 그 이유로 닫는다', async () => {
    const 팜가짜 = 번호팜([], ['B']);
    const 쉬기 = vi.fn(async () => undefined);
    await 디바이스로돌린다([항목(1, { 대수: 2, 멀티: true }, { 고른: ['A', 'B'] })].map(단위), 설정(팜가짜.부르기, { 쉬기 }));

    expect(쉬기).not.toHaveBeenCalled();
    expect(돌기).not.toHaveBeenCalled();
    expect(vi.mocked(단위를닫는다).mock.calls.map(([u, 이유]) => [u.execId, 이유])).toEqual([[1, 'Device VISION 이 디바이스를 할당하지 않았습니다: 디바이스가 지금 연결돼 있지 않습니다']]);
  });

  it('한 대도 못 잡으면 러너에 안 보내고 팜의 이유로 닫는다', async () => {
    const 팜가짜 = 가짜팜([]);
    await 디바이스로돌린다([항목(1), 항목(2)].map(단위), 설정(팜가짜.부르기));

    expect(돌기).not.toHaveBeenCalled();
    expect(vi.mocked(단위를닫는다).mock.calls.map(([u, 이유]) => [u.execId, 이유])).toEqual([
      [1, 'Device VISION 에 빈 디바이스가 없습니다 — 모두 사용 중(kim)'],
      [2, 'Device VISION 에 빈 디바이스가 없습니다 — 모두 사용 중(kim)'],
    ]);
  });

  it('나눔표가 없으면(대수 1) 한 대를 잡아 차례로 돌린다 — 게임은 120분 잡기에 항목마다 늘린다', async () => {
    const 팜가짜 = 가짜팜(['P1', 'P2']);
    await 디바이스로돌린다([항목(1, undefined, { engine: 'GAME' }), 항목(2, undefined, { engine: 'GAME' })].map(단위), 설정(팜가짜.부르기));

    expect(팜가짜.불림.filter((x) => x.startsWith('POST /api/devices/acquire'))).toEqual(['POST /api/devices/acquire {"minutes":120}']);
    expect(팜가짜.불림.filter((x) => x === 'POST /api/devices/P1/hold/extend')).toHaveLength(2);
    expect(돈것.map(([번호, 폰]) => [번호, 폰?.udid, 폰?.이름])).toEqual([
      [1, 'P1', 'Galaxy S24'],
      [2, 'P1', 'Galaxy S24'],
    ]);
    expect(팜가짜.놓은()).toEqual(['P1']);
  });

  it('스토어 앱이면 그 앱 조건으로 잡는다', async () => {
    const 팜가짜 = 가짜팜(['P1']);
    await 디바이스로돌린다([단위(항목(1, undefined, { app: 'com.shop.app' }))], 설정(팜가짜.부르기));
    expect(팜가짜.불림[0]).toBe('POST /api/devices/acquire {"minutes":30,"app":"com.shop.app"}');
  });

  it('조건 잡기 본문에 실행을 요청한 사람 · 용도를 싣는다 (러너 §5.2 "요청한 사람 · 용도")', async () => {
    vi.mocked(실행표시).mockResolvedValueOnce({ requestedBy: '정기 실행', purpose: 'run' });
    const 팜가짜 = 가짜팜(['P1']);
    await 디바이스로돌린다([단위(항목(1))], 설정(팜가짜.부르기));
    expect(팜가짜.불림[0]).toBe('POST /api/devices/acquire {"minutes":30,"requestedBy":"정기 실행","purpose":"run"}');
  });

  it('혼자 도는 줄은 묶음이 끝난 뒤 첫 디바이스에서, 멀티 디바이스 케이스는 마지막에 두 대로 돌고 남는 디바이스는 그 전에 놓는다', async () => {
    const 팜가짜 = 가짜팜(['P1', 'P2', 'P3']);
    const 표 = (더: Partial<나눔표>): 나눔표 => ({ 대수: 3, ...더 });
    let 멀티때놓은: (string | undefined)[] = [];
    const 보는돌기 = vi.fn(async (u: 실행단위, 폰: 잡은폰 | undefined) => {
      돈것.push([u.execId, 폰]);
      if (u.execId === 1) 멀티때놓은 = 팜가짜.놓은();
    });
    await 디바이스로돌린다(
      [항목(1, 표({ 멀티: true })), 항목(2, 표({ 혼자: true })), 항목(3, 표({ 묶음: 0, 시간: 1 })), 항목(4, 표({ 묶음: 1, 시간: 1 })), 항목(5, 표({ 묶음: 2, 시간: 1 }))].map(단위),
      설정(팜가짜.부르기, { 돌기: 보는돌기 }),
    );

    expect(돈것.map(([번호]) => 번호).slice(-2)).toEqual([2, 1]);
    expect(돈것.find(([번호]) => 번호 === 2)?.[1]?.udid).toBe('P1');
    expect(돈것.find(([번호]) => 번호 === 1)?.[1]).toMatchObject({ udid: 'P1', udid2: 'P2' });
    // 셋째 디바이스는 멀티 디바이스 케이스를 돌리기 전에 놓는다
    expect(멀티때놓은).toEqual(['P3']);
    expect(팜가짜.놓은().sort()).toEqual(['P1', 'P2', 'P3']);
  });

  it('혼자 도는 줄이 도는 동안 멀티 디바이스 케이스에 쓸 둘째 디바이스도 5분마다 늘린다 — 안 늘리면 30분에 Device VISION 이 반납한다', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    try {
      const 팜가짜 = 가짜팜(['P1', 'P2']);
      const 표 = (더: Partial<나눔표>): 나눔표 => ({ 대수: 2, ...더 });
      let 멀티전늘림 = -1;
      const 보는돌기 = vi.fn(async (u: 실행단위) => {
        if (u.execId === 9) 멀티전늘림 = 팜가짜.불림.filter((x) => x === 'POST /api/devices/P2/hold/extend').length;
        // 혼자 도는 케이스 하나가 5분 걸린다
        else if (u.execId >= 3) await vi.advanceTimersByTimeAsync(5 * 60_000);
      });
      await 디바이스로돌린다(
        [항목(1, 표({ 묶음: 0, 시간: 1 })), 항목(2, 표({ 묶음: 1, 시간: 1 })), 항목(3, 표({ 혼자: true })), 항목(4, 표({ 혼자: true })), 항목(9, 표({ 멀티: true }))].map(단위),
        설정(팜가짜.부르기, { 돌기: 보는돌기 }),
      );

      // 묶음을 보내기 전 1번 · 혼자 줄 10분 동안 5분마다 2번 · 멀티 디바이스 케이스를 보내기 전 1번
      expect(멀티전늘림).toBe(4);
    } finally {
      vi.useRealTimers();
    }
  });

  it('게임 시나리오처럼 한도가 없는 옛 형태 케이스가 오래 도는 동안에도 두 디바이스를 5분마다 늘린다', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    try {
      const 팜가짜 = 가짜팜(['P1', 'P2']);
      const 긴돌기 = vi.fn(async () => {
        await vi.advanceTimersByTimeAsync(150 * 60_000);
      });
      await 디바이스로돌린다([단위(항목(1, { 대수: 2, 멀티: true }, { tcId: 'XT-GS-001', engine: 'GAME', timeoutMs: 0 }))], 설정(팜가짜.부르기, { 돌기: 긴돌기 }));

      const 늘림 = (s: string) => 팜가짜.불림.filter((x) => x === `POST /api/devices/${s}/hold/extend`).length;
      expect([늘림('P1'), 늘림('P2')]).toEqual([31, 31]);
    } finally {
      vi.useRealTimers();
    }
  });

  it('멀티 디바이스 케이스만 있으면 두 대를 잡고, 끝내 한 대뿐이면 1분마다 30분까지 다시 잡아 본 뒤 그 케이스만 닫는다', async () => {
    const 팜가짜 = 가짜팜(['P1']);
    const 쉬기 = vi.fn(async (_ms: number) => undefined);
    await 디바이스로돌린다([항목(1, { 대수: 2, 멀티: true }), 항목(2, { 대수: 2, 멀티: true })].map(단위), 설정(팜가짜.부르기, { 쉬기 }));

    expect(돌기).not.toHaveBeenCalled();
    expect(쉬기.mock.calls.filter(([ms]) => ms === 60_000)).toHaveLength(30);
    expect(vi.mocked(단위를닫는다).mock.calls.map(([u, 이유]) => [u.execId, 이유])).toEqual([
      [1, 두대못받음],
      [2, 두대못받음],
    ]);
    expect(팜가짜.놓은()).toEqual(['P1']);
  });

  it('멀티 디바이스 케이스가 둘째 디바이스를 못 받으면 쥔 디바이스도 놓고 기다린다 — 실행 두 건이 한 대씩 쥔 채 서로 기다리지 않는다', async () => {
    // 놓은 디바이스를 다시 내주는 팜 — 두 대뿐이다
    const 쥔 = new Set<string>();
    const 부르기 = vi.fn(async (주소: string | URL | Request, 설정?: RequestInit) => {
      const 길 = String(주소).replace(팜, '');
      if (길 === '/api/devices/acquire') {
        const 폰 = ['P1', 'P2'].find((x) => !쥔.has(x));
        if (폰 === undefined) return 답(409, { refused: '맞는 디바이스 2대 모두 사용 중(qahub-runner)' });
        쥔.add(폰);
        return 답(200, { held: { serial: 폰 } });
      }
      const 놓은 = /^\/api\/devices\/([^/]+)\/hold$/.exec(길)?.[1];
      if (놓은 !== undefined && 설정?.method === 'DELETE') 쥔.delete(놓은);
      return 답(200, {});
    }) as unknown as typeof fetch;
    // 실행 2 의 묶음은 실행 1 이 기다리기 시작할 때 끝난다
    const 뒤묶음 = 보류();
    const 돌기둘 = vi.fn(async (u: 실행단위, 폰: 잡은폰 | undefined) => {
      돈것.push([u.execId, 폰]);
      if (u.execId === 21) await 뒤묶음.약속;
    });
    const 쉬기 = vi.fn(async () => {
      뒤묶음.풀기();
      await new Promise((깨운다) => setTimeout(깨운다, 0));
    });
    const 실행 = (runId: number) =>
      디바이스로돌린다([항목(runId * 10 + 1, { 대수: 2, 묶음: 0, 시간: 1 }), 항목(runId * 10 + 9, { 대수: 2, 멀티: true })].map(단위), { ...설정(부르기, { 돌기: 돌기둘, 쉬기 }), runId });
    await Promise.all([실행(1), 실행(2)]);

    expect(단위를닫는다).not.toHaveBeenCalled();
    expect(돈것.filter(([번호]) => 번호 % 10 === 9).map(([, 폰]) => [폰?.udid, 폰?.udid2].sort())).toEqual([
      ['P1', 'P2'],
      ['P1', 'P2'],
    ]);
  });

  it('멀티 디바이스 케이스는 기다려도 안 풀리는 거절(조건에 맞는 디바이스 0대)이면 기다리지 않고 그 이유로 닫는다', async () => {
    const 팜가짜 = 가짜팜(['P1'], 'app=com.shop.app 에서 0대');
    const 쉬기 = vi.fn(async (_ms: number) => undefined);
    await 디바이스로돌린다([단위(항목(1, { 대수: 2, 멀티: true }, { app: 'com.shop.app' }))], 설정(팜가짜.부르기, { 쉬기 }));

    expect(쉬기).not.toHaveBeenCalledWith(60_000);
    expect(vi.mocked(단위를닫는다).mock.calls.map(([u, 이유]) => [u.execId, 이유])).toEqual([[1, 'Device VISION 에 빈 디바이스가 없습니다 — app=com.shop.app 에서 0대']]);
  });

  it('한 대도 못 잡았는데 이 서버의 다른 실행이 디바이스를 쥐었으면 놓일 때까지 다시 잡아 본다 — 옛 전역 줄에서 기다리던 것과 같다', async () => {
    const 빈: string[] = [];
    const 팜가짜 = 가짜팜(빈);
    expect(디바이스를바로잡는다('P0')).toBe(true);
    // 두 번째 기다림 뒤에 다른 실행이 디바이스를 놓는다
    const 쉬기 = vi.fn(async (_ms: number) => {
      if (쉬기.mock.calls.length === 2) {
        디바이스를놓는다('P0');
        빈.push('P0');
      }
    });
    await 디바이스로돌린다([단위(항목(1))], 설정(팜가짜.부르기, { 쉬기 }));

    expect(쉬기.mock.calls.map(([ms]) => ms)).toEqual([10_000, 10_000]);
    expect(돈것.map(([번호, 폰]) => [번호, 폰?.udid])).toEqual([[1, 'P0']]);
    expect(단위를닫는다).not.toHaveBeenCalled();
  });

  it('묶음을 다 돈 디바이스는 뒤에 쓸 일이 없으면 다른 디바이스가 도는 동안 먼저 놓는다', async () => {
    const 팜가짜 = 가짜팜(['P1', 'P2']);
    const 느림 = 보류();
    const 느린돌기 = vi.fn(async (u: 실행단위, 폰: 잡은폰 | undefined) => {
      돈것.push([u.execId, 폰]);
      if (u.execId === 1) await 느림.약속;
    });
    const 끝 = 디바이스로돌린다([항목(1, { 대수: 2, 묶음: 0, 시간: 10 }), 항목(2, { 대수: 2, 묶음: 1, 시간: 1 })].map(단위), 설정(팜가짜.부르기, { 돌기: 느린돌기 }));
    await vi.waitFor(() => expect(팜가짜.놓은()).toEqual(['P2']));
    느림.풀기();
    await 끝;
    expect(팜가짜.놓은()).toEqual(['P2', 'P1']);
  });

  it('실행을 만들 때 정한 이유가 있는 줄은 러너에 안 보내고 그 이유로 닫는다', async () => {
    const 팜가짜 = 가짜팜(['P1', 'P2']);
    await 디바이스로돌린다([단위(항목(1, { 대수: 2, 멀티: true, 닫을까닭: '멀티 디바이스 케이스의 두 계정 아이디가 같습니다' }))], 설정(팜가짜.부르기));

    expect(팜가짜.불림).toEqual([]);
    expect(vi.mocked(단위를닫는다).mock.calls.map(([u, 이유]) => [u.execId, 이유])).toEqual([[1, '멀티 디바이스 케이스의 두 계정 아이디가 같습니다']]);
  });

  it('제 할당을 다 돈 디바이스는 남은 시간이 가장 긴 디바이스의 맨 뒤 묶음을 가져간다', async () => {
    const 팜가짜 = 가짜팜(['P1', 'P2']);
    const 느림 = 보류();
    const 느린돌기 = vi.fn(async (u: 실행단위, 폰: 잡은폰 | undefined) => {
      돈것.push([u.execId, 폰]);
      if (u.execId === 2) await 느림.약속;
    });
    const 표 = (묶음: number, 시간: number): 나눔표 => ({ 대수: 2, 묶음, 시간 });
    // 담기 — P1: 묶음 0(10), P2: 묶음 1(9) · 묶음 2(1). P2 가 묶음 1 에 묶인 사이 P1 이 묶음 2 를 가져간다
    const 끝 = 디바이스로돌린다([항목(1, 표(0, 10)), 항목(2, 표(1, 9)), 항목(3, 표(2, 1))].map(단위), 설정(팜가짜.부르기, { 돌기: 느린돌기 }));
    await vi.waitFor(() => expect(돈것.map(([번호]) => 번호)).toContain(3));
    느림.풀기();
    await 끝;

    const 어디 = new Map(돈것.map(([번호, 폰]) => [번호, 폰?.udid]));
    expect(어디.get(3)).toBe(어디.get(1));
    expect(어디.get(3)).not.toBe(어디.get(2));
  });

  it('팜 주소가 없으면 디바이스 없이 단위마다 러너 호출로 간다 — 러너 호출이 NA 로 닫는다', async () => {
    delete process.env.DEVICE_FARM_URL;
    await 디바이스로돌린다([항목(1), 항목(2)].map(단위), 설정(가짜팜([]).부르기));
    expect(돈것).toEqual([
      [1, undefined],
      [2, undefined],
    ]);
  });
});
