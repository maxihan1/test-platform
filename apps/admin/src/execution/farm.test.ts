// 디바이스 팜에서 빈 폰을 잡아 일을 맡기고 놓는지 본다. 팜 대신 받은 요청을 적는 가짜 fetch 를 쓴다 (러너 §5.2 「디바이스 팜 접속 방식」)

import { describe, expect, it, vi } from 'vitest';

import { 거를패키지, 이서버가쓰는중, 잡기를늘린다, 팜머리, 팜주소, 팜폰으로, 폰Chrome으로 } from './farm.js';
import { 디바이스를놓는다, 디바이스를바로잡는다 } from './phone.js';

const 팜 = 'http://farm.test/wd/hub';

type 답 = { status: number; body: unknown };

// 목록은 차례로 하나씩 꺼내고 마지막 것을 되풀이한다. 잡기가 'throw' 면 닿지 못한 것처럼 던진다.
// 번호표(UUID)는 처음 본 차례대로 T1 · T2 로 적는다. 사용 시작과 반납이 같은 번호표인지 본다
function 가짜팜(답들: { 목록?: 답[]; 잡기?: 답 | 'throw'; 놓기?: 답 }) {
  const 받음: string[] = [];
  const 번호표들 = new Map<string, string>();
  const 번호표로 = (글: string): string =>
    글.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, (u) => 번호표들.get(u) ?? 번호표들.set(u, `T${번호표들.size + 1}`).get(u)!);
  const 목록들 = [...(답들.목록 ?? [{ status: 200, body: { value: { devices: [] } } }])];
  const 부르기 = (async (주소: string | URL | Request, 설정?: RequestInit) => {
    const 경로 = String(주소).replace(팜, '');
    const 방법 = 설정?.method ?? 'GET';
    받음.push(`${방법} ${경로}${설정?.body ? ` ${번호표로(String(설정.body))}` : ''}`);
    if (방법 === 'POST' && 답들.잡기 === 'throw') throw new Error('The operation was aborted due to timeout');
    const 고른 =
      방법 === 'GET' ? (목록들.length > 1 ? 목록들.shift()! : 목록들[0]!)
      : 방법 === 'POST' ? ((답들.잡기 as 답 | undefined) ?? { status: 200, body: { value: { held: {} } } })
      : (답들.놓기 ?? { status: 200, body: { released: true } });
    return new Response(typeof 고른.body === 'string' ? 고른.body : JSON.stringify(고른.body), { status: 고른.status });
  }) as typeof fetch;
  return { 받음, 부르기 };
}

const 안쉼 = async () => {};

const 빈폰하나 = { status: 200, body: { value: { devices: [{ serial: 'R3CR10TCVCD', state: 'IDLE', detail: 'ready' }] } } };
const 정리중 = { status: 200, body: { value: { devices: [{ serial: 'R3CR10TCVCD', state: 'OCCUPIED', detail: 'cleaning' }] } } };
const 남이씀 = { status: 200, body: { value: { devices: [{ serial: 'R3CR10TCVCD', state: 'OCCUPIED', detail: 'manual' }] } } };

describe('팜폰으로', () => {
  it('빈 폰을 30분 잡고 그 번호로 일을 맡긴 뒤 놓는다', async () => {
    const { 받음, 부르기 } = 가짜팜({ 목록: [빈폰하나] });

    const 결과 = await 팜폰으로(팜, async (udid) => `돌림 ${udid}`, (까닭) => 까닭, 부르기, 안쉼);

    expect(결과).toBe('돌림 R3CR10TCVCD');
    expect(받음).toEqual([
      'GET /api/devices',
      'POST /api/devices/R3CR10TCVCD/hold {"minutes":30,"exclusive":true,"ticket":"T1"}',
      'DELETE /api/devices/R3CR10TCVCD/hold {"ticket":"T1"}',
    ]);
  });

  it('잡기 답의 그 폰 화면 보기 링크를 일에 넘긴다 — 옛 팜처럼 없으면 undefined 다', async () => {
    const 화면 = 'https://farm.test/#phone=R3CR10TCVCD&view=k1';
    const 새팜 = 가짜팜({ 목록: [빈폰하나], 잡기: { status: 200, body: { value: { held: { until: 1, now: 0, screen: 화면 } } } } });
    expect(await 팜폰으로(팜, async (_udid, 받은화면) => 받은화면, () => '못 잡음', 새팜.부르기, 안쉼)).toBe(화면);

    const 옛팜 = 가짜팜({ 목록: [빈폰하나] });
    expect(await 팜폰으로(팜, async (_udid, 받은화면) => 받은화면 ?? '없음', () => '못 잡음', 옛팜.부르기, 안쉼)).toBe('없음');
  });

  it('고른 폰의 모델 이름을 일에 넘긴다 — 옛 팜처럼 없으면 undefined 다', async () => {
    const 이름팜 = 가짜팜({ 목록: [{ status: 200, body: { value: { devices: [{ serial: 'R3CR10TCVCD', state: 'IDLE', model: 'SM-S911N' }] } } }] });
    expect(await 팜폰으로(팜, async (_udid, _화면, 이름) => 이름, () => '못 잡음', 이름팜.부르기, 안쉼)).toBe('SM-S911N');

    const 옛팜 = 가짜팜({ 목록: [빈폰하나] });
    expect(await 팜폰으로(팜, async (_udid, _화면, 이름) => 이름 ?? '없음', () => '못 잡음', 옛팜.부르기, 안쉼)).toBe('없음');
  });

  it('화면 링크가 http(s) 가 아니면 넘기지 않는다 — 화면이 새 탭으로 연다', async () => {
    for (const screen of ['javascript:alert(1)', 'file:///etc/passwd', '그냥 글자']) {
      const 팜답 = 가짜팜({ 목록: [빈폰하나], 잡기: { status: 200, body: { value: { held: { screen } } } } });
      expect(await 팜폰으로(팜, async (_udid, 받은화면) => 받은화면 ?? '없음', () => '못 잡음', 팜답.부르기, 안쉼), screen).toBe('없음');
    }
  });

  it('잡는 분을 넘기면 그 값으로 잡는다 — 게임 실행은 120분', async () => {
    const { 받음, 부르기 } = 가짜팜({ 목록: [빈폰하나] });

    await 팜폰으로(팜, async () => '돌림', (까닭) => 까닭, 부르기, 안쉼, 120);

    expect(받음[1]).toBe('POST /api/devices/R3CR10TCVCD/hold {"minutes":120,"exclusive":true,"ticket":"T1"}');
  });

  it('일이 던져도 폰을 놓는다', async () => {
    const { 받음, 부르기 } = 가짜팜({ 목록: [빈폰하나] });

    await expect(
      팜폰으로(팜, async () => { throw new Error('러너 고장'); }, (까닭) => 까닭, 부르기, 안쉼),
    ).rejects.toThrow('러너 고장');
    expect(받음.at(-1)).toBe('DELETE /api/devices/R3CR10TCVCD/hold {"ticket":"T1"}');
  });

  it('목록의 윈도우 PC 는 IDLE 이어도 고르지 않는다 — 폰 자리에 잡으면 /wd/hub 가 400 이다', async () => {
    const pc있음 = { status: 200, body: { value: { devices: [{ serial: 'pc-pc1', state: 'IDLE', platform: 'windows' }, { serial: 'R3CR10TCVCD', state: 'IDLE' }] } } };
    const { 받음, 부르기 } = 가짜팜({ 목록: [pc있음] });
    expect(await 팜폰으로(팜, async (udid) => udid, (까닭) => 까닭, 부르기, 안쉼)).toBe('R3CR10TCVCD');
    const pc만 = 가짜팜({ 목록: [{ status: 200, body: { value: { devices: [{ serial: 'pc-pc1', state: 'IDLE', platform: 'windows' }] } } }] });
    expect(await 팜폰으로(팜, async (udid) => udid, (까닭) => 까닭, pc만.부르기, 안쉼)).toBe('Device VISION 에 빈 디바이스가 없습니다');
    expect(받음[1]).toContain('/api/devices/R3CR10TCVCD/hold');
  });

  it('빈 폰이 없으면 잡지도 놓지도 않고 까닭을 넘긴다 — 사람이 잡은 폰은 기다리지 않는다', async () => {
    const { 받음, 부르기 } = 가짜팜({ 목록: [남이씀] });

    expect(await 팜폰으로(팜, async () => '돌림', (까닭) => 까닭, 부르기, 안쉼)).toBe('Device VISION 에 빈 디바이스가 없습니다');
    expect(받음).toEqual(['GET /api/devices']);
  });

  it('스토어 앱 패키지를 주면 그 앱이 남는 폰만 물어 잡는다', async () => {
    const { 받음, 부르기 } = 가짜팜({ 목록: [빈폰하나] });

    const 결과 = await 팜폰으로(팜, async (udid) => `돌림 ${udid}`, (까닭) => 까닭, 부르기, 안쉼, undefined, undefined, 'com.shop.app');

    expect(결과).toBe('돌림 R3CR10TCVCD');
    expect(받음[0]).toBe('GET /api/devices?app=com.shop.app');
  });

  it('그 앱이 깔린 폰이 하나도 없으면 깔린 폰이 없다고 하고, 깔린 폰이 다 바쁘면 지금처럼 빈 폰이 없다고 한다', async () => {
    const 없음 = 가짜팜({});
    expect(await 팜폰으로(팜, async () => '돌림', (까닭) => 까닭, 없음.부르기, 안쉼, undefined, undefined, 'com.shop.app')).toBe(
      'Device VISION 에 com.shop.app 가 설치된 디바이스가 없습니다',
    );
    expect(없음.받음).toEqual(['GET /api/devices?app=com.shop.app']);

    const 바쁨 = 가짜팜({ 목록: [남이씀] });
    expect(await 팜폰으로(팜, async () => '돌림', (까닭) => 까닭, 바쁨.부르기, 안쉼, undefined, undefined, 'com.shop.app')).toBe('Device VISION 에 빈 디바이스가 없습니다');
  });

  it('앞 항목이 막 놓아 정리 중인 폰은 빈 폰이 될 때까지 다시 본다', async () => {
    const { 받음, 부르기 } = 가짜팜({ 목록: [정리중, 정리중, 빈폰하나] });

    expect(await 팜폰으로(팜, async (udid) => `돌림 ${udid}`, (까닭) => 까닭, 부르기, 안쉼)).toBe('돌림 R3CR10TCVCD');
    expect(받음.filter((줄) => 줄.startsWith('GET'))).toHaveLength(3);
  });

  it('잡기 답이 늦어 끊기면 팜이 잡았을 수 있어 사용 시작과 같은 번호표로 놓기를 보낸다. 같은 계정의 다른 일이 쓰는 디바이스면 VISION 이 거절한다 (러너 §5.2 "번호표")', async () => {
    const { 받음, 부르기 } = 가짜팜({ 목록: [빈폰하나], 잡기: 'throw' });

    expect(await 팜폰으로(팜, async () => '돌림', (까닭) => 까닭, 부르기, 안쉼)).toBe(
      'Device VISION 에 닿지 못했습니다: The operation was aborted due to timeout',
    );
    expect(받음.slice(1)).toEqual(['POST /api/devices/R3CR10TCVCD/hold {"minutes":30,"exclusive":true,"ticket":"T1"}', 'DELETE /api/devices/R3CR10TCVCD/hold {"ticket":"T1"}']);
  });

  it('고정 디바이스를 주면 빈 폰을 고르지 않고 그 번호를 그 번호표로 할당하고, 반납은 고정의 놓기에 맡긴다 — 정기 실행 예약 디바이스 (정기실행 §3.16)', async () => {
    const { 받음, 부르기 } = 가짜팜({ 목록: [빈폰하나] });
    const 놓은: (string | undefined)[] = [];
    const 고정 = { serial: 'R1', 번호표: 'sched-7', 놓기: async (토큰: string | undefined) => void 놓은.push(토큰 ?? '없음') };

    expect(await 팜폰으로(팜, async (udid) => udid, (까닭) => 까닭, 부르기, 안쉼, 30, undefined, undefined, undefined, 고정)).toBe('R1');
    expect(받음.filter((x) => !x.startsWith('GET'))).toEqual(['POST /api/devices/R1/hold {"minutes":30,"exclusive":true,"ticket":"sched-7"}']);
    expect(놓은).toEqual(['없음']);
  });

  it('목록이 JSON 이 아니면 주소를 보라고 한다 — 닿지 못했다고 하지 않는다', async () => {
    const { 부르기 } = 가짜팜({ 목록: [{ status: 200, body: '<html>다른 곳</html>' }] });

    expect(await 팜폰으로(팜, async () => '돌림', (까닭) => 까닭, 부르기, 안쉼)).toBe(
      'Device VISION 의 디바이스 목록을 읽지 못했습니다 — DEVICE_FARM_URL 을 확인하세요',
    );
  });

  it('잡기가 거절되면 팜의 거절 문장을 까닭에 싣고 놓지 않는다', async () => {
    const { 받음, 부르기 } = 가짜팜({ 목록: [빈폰하나], 잡기: { status: 409, body: { value: { refused: '다른 사용자(maxi)가 쓰는 중' } } } });

    expect(await 팜폰으로(팜, async () => '돌림', (까닭) => 까닭, 부르기, 안쉼)).toBe(
      'Device VISION 이 디바이스를 할당하지 않았습니다: 다른 사용자(maxi)가 쓰는 중',
    );
    expect(받음.some((줄) => 줄.startsWith('DELETE'))).toBe(false);
  });

  it('팜에 닿지 못하면 던지지 않고 까닭을 넘긴다', async () => {
    const 부르기 = (async () => { throw new Error('connect ECONNREFUSED'); }) as typeof fetch;

    expect(await 팜폰으로(팜, async () => '돌림', (까닭) => 까닭, 부르기, 안쉼)).toBe('Device VISION 에 닿지 못했습니다: connect ECONNREFUSED');
  });

  it('이 서버의 다른 실행이 잠근 디바이스를 할당받으면 쓰지 않고 반납한다. exclusive 라 이번 요청의 할당이고 30분 묶지 않는다 (LEFT-F1-08)', async () => {
    const { 받음, 부르기 } = 가짜팜({ 목록: [빈폰하나] });
    expect(디바이스를바로잡는다('R3CR10TCVCD')).toBe(true);
    try {
      const 일 = vi.fn(async () => '돌림');
      expect(await 팜폰으로(팜, 일, (까닭) => 까닭, 부르기, 안쉼)).toBe(이서버가쓰는중);
      expect(일).not.toHaveBeenCalled();
      expect(받음.at(-1)).toBe('DELETE /api/devices/R3CR10TCVCD/hold {"ticket":"T1"}');
    } finally {
      디바이스를놓는다('R3CR10TCVCD');
    }
    // 그 실행이 놓은 뒤에는 다시 쓴다
    expect(await 팜폰으로(팜, async () => '돌림', (까닭) => 까닭, 부르기, 안쉼)).toBe('돌림');
  });

  it('놓기가 실패해도 일의 결과를 그대로 돌려준다', async () => {
    const { 부르기 } = 가짜팜({ 목록: [빈폰하나], 놓기: { status: 409, body: { refused: '잡은 폰이 아니다' } } });

    expect(await 팜폰으로(팜, async () => '돌림', (까닭) => 까닭, 부르기, 안쉼)).toBe('돌림');
  });
});

describe('거를패키지', () => {
  it('패키지 이름만 거르고 파일 경로 · 주소 · 없음은 거르지 않는다', () => {
    expect(거를패키지('com.shop.app')).toBe('com.shop.app');
    for (const 값 of ['/apk/qa.apk', 'https://apk.example.com/a.apk', 'demo.apk', null, undefined]) expect(거를패키지(값)).toBeUndefined();
  });
});

describe('잡기를늘린다', () => {
  it('늘리기 주소를 POST 로 부른다', async () => {
    const { 받음, 부르기 } = 가짜팜({});

    await 잡기를늘린다(팜, 'R3CR10TCVCD', 부르기, undefined, 't-1');

    expect(받음).toEqual(['POST /api/devices/R3CR10TCVCD/hold/extend {"ticket":"t-1"}']);
  });

  it('늘렸으면 VISION 이 준 새 사용 종료 시각을 이 서버 시계로 옮겨 돌려준다 — 예약 디바이스의 예약 시간이 지났는지 본다', async () => {
    const { 부르기 } = 가짜팜({ 잡기: { status: 200, body: { value: { held: { until: 4_800_000, now: 3_000_000 } } } } });
    const 전 = Date.now();

    const 끝 = await 잡기를늘린다(팜, 'R3CR10TCVCD', 부르기, undefined, 't-1');

    expect(끝! - 전).toBeGreaterThanOrEqual(1_800_000);
    expect(끝! - Date.now()).toBeLessThanOrEqual(1_800_000);
  });

  it('끝나기 10분 전이 아니라 409 로 거절되는 것은 정상이라 조용히 넘긴다', async () => {
    const 소리 = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { 부르기 } = 가짜팜({ 잡기: { status: 409, body: { refused: '아직 늘릴 수 없습니다' } } });

    await expect(잡기를늘린다(팜, 'R3CR10TCVCD', 부르기, undefined, 't-1')).resolves.toBeUndefined();

    expect(소리).not.toHaveBeenCalled();
    소리.mockRestore();
  });

  it('그 밖의 실패는 던지지 않고 알린다', async () => {
    const 소리 = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { 부르기 } = 가짜팜({ 잡기: 'throw' });

    await expect(잡기를늘린다(팜, 'R3CR10TCVCD', 부르기, undefined, 't-1')).resolves.toBeUndefined();
    const { 부르기: 오류 } = 가짜팜({ 잡기: { status: 500, body: {} } });
    await 잡기를늘린다(팜, 'R3CR10TCVCD', 오류, undefined, 't-1');

    expect(소리).toHaveBeenCalledTimes(2);
    소리.mockRestore();
  });
});

describe('팜머리', () => {
  it('DEVICE_FARM_TOKEN 이 있으면 Bearer 머리고 비면 빈 머리다', () => {
    expect(팜머리({ DEVICE_FARM_TOKEN: 'pat_abc' })).toEqual({ authorization: 'Bearer pat_abc' });
    expect(팜머리({ DEVICE_FARM_TOKEN: '' })).toEqual({});
    expect(팜머리({})).toEqual({});
  });

  it('토큰이 있으면 목록 · 잡기 · 놓기 · 늘리기 모두 싣는다', async () => {
    const 머리들: (string | null)[] = [];
    const 부르기 = (async (주소: string | URL | Request, 설정?: RequestInit) => {
      머리들.push(new Headers(설정?.headers).get('authorization'));
      return String(주소).endsWith('/api/devices')
        ? new Response(JSON.stringify(빈폰하나.body), { status: 200 })
        : new Response(JSON.stringify({ held: {} }), { status: 200 });
    }) as typeof fetch;
    vi.stubEnv('DEVICE_FARM_TOKEN', 'pat_abc');
    try {
      await 팜폰으로(팜, async (udid) => String(await 잡기를늘린다(팜, udid, 부르기, undefined, 't-1')), (까닭) => 까닭, 부르기, 안쉼);
    } finally {
      vi.unstubAllEnvs();
    }
    expect(머리들).toEqual(['Bearer pat_abc', 'Bearer pat_abc', 'Bearer pat_abc', 'Bearer pat_abc']);
  });

  it('토큰을 함수로 주면 잡을 때 고른 것으로 고르고 · 잡고, 놓을 때는 다시 고른 것으로 놓는다 — 몇 시간 도는 게임 실행', async () => {
    const 머리들: (string | null)[] = [];
    const 부르기 = (async (주소: string | URL | Request, 설정?: RequestInit) => {
      머리들.push(new Headers(설정?.headers).get('authorization'));
      return String(주소).endsWith('/api/devices')
        ? new Response(JSON.stringify(빈폰하나.body), { status: 200 })
        : new Response(JSON.stringify({ held: {} }), { status: 200 });
    }) as typeof fetch;
    const 토큰들 = ['pat_a', 'pat_b'];
    await 팜폰으로(팜, async () => '돌림', (까닭) => 까닭, 부르기, 안쉼, 120, async () => 토큰들.shift());
    expect(머리들).toEqual(['Bearer pat_a', 'Bearer pat_a', 'Bearer pat_b']);
  });

  it('대신 PAT 로 기기 목록이 401 이면 Auth 의 대신 PAT 를 VISION 이 받지 않았다고 말한다', async () => {
    const { 부르기 } = 가짜팜({ 목록: [{ status: 401, body: {} }] });

    expect(await 팜폰으로(팜, async () => '돌림', (까닭) => 까닭, 부르기, 안쉼, 30, 'pat_dlg')).toBe(
      'Device VISION 이 디바이스 목록을 주지 않았습니다 (HTTP 401) — Auth 의 대신 PAT 를 Device VISION 이 받지 않았습니다',
    );
  });

  it('기기 목록이 401 이면 토큰을 보라고 말한다', async () => {
    const { 부르기 } = 가짜팜({ 목록: [{ status: 401, body: {} }] });

    expect(await 팜폰으로(팜, async () => '돌림', (까닭) => 까닭, 부르기, 안쉼)).toBe(
      'Device VISION 이 디바이스 목록을 주지 않았습니다 (HTTP 401) — DEVICE_FARM_RUN_AS · Auth delegated-pats clients 를 확인하세요',
    );
  });
});

describe('팜주소', () => {
  it('비면 없음이고 끝의 / 는 뗀다', () => {
    expect(팜주소({})).toBeUndefined();
    expect(팜주소({ DEVICE_FARM_URL: '' })).toBeUndefined();
    expect(팜주소({ DEVICE_FARM_URL: 'http://127.0.0.1:4723/wd/hub/' })).toBe('http://127.0.0.1:4723/wd/hub');
  });
});

describe('폰Chrome으로', () => {
  // 목록 · 잡기 · 놓기는 늘 받고, Chrome 켜기 답만 고른다. 받은 요청과 그 토큰 머리를 적는다
  function Chrome팜(켜기: 답 | 'throw') {
    const 받음: string[] = [];
    const 부르기 = (async (주소: string | URL | Request, 설정?: RequestInit) => {
      const 경로 = String(주소).replace(팜, '');
      받음.push(`${설정?.method ?? 'GET'} ${경로} ${new Headers(설정?.headers).get('authorization') ?? '-'}`);
      if (경로.endsWith('/chrome')) {
        if (켜기 === 'throw') throw new Error('The operation was aborted due to timeout');
        return new Response(JSON.stringify(켜기.body), { status: 켜기.status });
      }
      return new Response(JSON.stringify(경로 === '/api/devices' ? 빈폰하나.body : { value: { held: { screen: 'https://farm.test/#phone=R3CR10TCVCD&view=k1' } } }), { status: 200 });
    }) as typeof fetch;
    return { 받음, 부르기 };
  }
  const 켬 = { status: 200, body: { value: { cdpUrl: 'wss://farm.test/wd/hub/api/devices/R3CR10TCVCD/chrome/cdp', screen: 'x' } } };

  it('잡은 폰의 Chrome 을 켜고 udid · cdpUrl · 잡은 토큰을 일에 넘긴 뒤 놓는다', async () => {
    const { 받음, 부르기 } = Chrome팜(켬);

    const 결과 = await 폰Chrome으로<unknown>(팜, async (칸, 화면) => ({ 칸, 화면 }), (까닭) => 까닭, 'pat_me', undefined, 부르기);

    expect(결과).toEqual({
      칸: { udid: 'R3CR10TCVCD', cdpUrl: 'wss://farm.test/wd/hub/api/devices/R3CR10TCVCD/chrome/cdp', farmToken: 'pat_me' },
      화면: 'https://farm.test/#phone=R3CR10TCVCD&view=k1',
    });
    expect(받음).toEqual([
      'GET /api/devices Bearer pat_me',
      'POST /api/devices/R3CR10TCVCD/hold Bearer pat_me',
      'POST /api/devices/R3CR10TCVCD/chrome Bearer pat_me',
      'DELETE /api/devices/R3CR10TCVCD/hold Bearer pat_me',
    ]);
  });

  it('서버 몫 토큰으로 잡아도 farmToken 에 싣는다 — 러너는 자기 토큰을 같은 팜 호스트에만 싣는다', async () => {
    const { 부르기 } = Chrome팜(켬);
    vi.stubEnv('DEVICE_FARM_TOKEN', 'pat_server');
    try {
      expect(await 폰Chrome으로(팜, async (칸) => 칸.farmToken, () => '못 잡음', undefined, undefined, 부르기)).toBe('pat_server');
      vi.stubEnv('DEVICE_FARM_TOKEN', '');
      expect(await 폰Chrome으로<unknown>(팜, async (칸) => 'farmToken' in 칸, () => '못 잡음', undefined, undefined, 부르기)).toBe(false);
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it('Chrome 을 못 켜면 VISION 문장을 까닭으로 넘기고 폰을 놓는다', async () => {
    const 거절 = Chrome팜({ status: 409, body: { value: { error: 'unknown error', message: '내 자동 테스트가 도는 중 — 끝나면 다시' } } });
    expect(await 폰Chrome으로(팜, async () => '돌림', (까닭) => 까닭, undefined, undefined, 거절.부르기)).toBe(
      'Device VISION 이 디바이스 Chrome 을 켜지 못했습니다: 내 자동 테스트가 도는 중 — 끝나면 다시',
    );
    expect(거절.받음.at(-1)).toMatch(/^DELETE \/api\/devices\/R3CR10TCVCD\/hold/);

    const 옛팜 = Chrome팜({ status: 404, body: 'Not Found' });
    expect(await 폰Chrome으로(팜, async () => '돌림', (까닭) => 까닭, undefined, undefined, 옛팜.부르기)).toBe('Device VISION 이 디바이스 Chrome 을 켜지 못했습니다: HTTP 404');

    const 늦음 = Chrome팜('throw');
    expect(await 폰Chrome으로(팜, async () => '돌림', (까닭) => 까닭, undefined, undefined, 늦음.부르기)).toBe(
      'Device VISION 에 닿지 못했습니다: The operation was aborted due to timeout',
    );
    expect(늦음.받음.at(-1)).toMatch(/^DELETE /);
  });

  it('연결 주소가 ws(s) 가 아니면 러너에 안 넘긴다', async () => {
    for (const cdpUrl of ['http://farm.test/x', undefined]) {
      const { 부르기 } = Chrome팜({ status: 200, body: { value: { cdpUrl } } });
      expect(await 폰Chrome으로(팜, async () => '돌림', (까닭) => 까닭, undefined, undefined, 부르기)).toBe('Device VISION 이 디바이스 Chrome 연결 주소를 주지 않았습니다');
    }
  });
});
