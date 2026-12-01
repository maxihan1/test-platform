// 멀티 디바이스 케이스가 두 대를 같이 여는지 — 둘째 디바이스 번호 · 연결 자리 · 실어 켤 값 · 하나가 못 열릴 때 닫기

import { beforeEach, describe, expect, it, vi } from 'vitest';

type 여는기록 = { udid: string | undefined; options: Record<string, unknown>; 자리: unknown };
const 판 = vi.hoisted(() => ({ 연것: [] as 여는기록[], 닫은: [] as string[], 못여는폰: '' }));

vi.mock('./app.js', () => ({
  openApp: async (env: Record<string, string | undefined>, options: Record<string, unknown>, 자리: unknown) => {
    판.연것.push({ udid: env.PLATFORM_DEVICE_UDID, options, 자리 });
    if (env.PLATFORM_DEVICE_UDID === 판.못여는폰) throw new Error('폰이 답하지 않는다');
    return { sessionId: `sess-${env.PLATFORM_DEVICE_UDID ?? ''}` };
  },
  readDevice: async () => ({ model: 'SM-S911N', osVersion: '15', appVersion: null }),
  closeApp: async (driver: { sessionId: string }) => void 판.닫은.push(driver.sessionId),
}));
vi.mock('./game.js', () => ({
  isGame: (env: Record<string, string | undefined>) => env.PLATFORM_ENGINE === 'GAME',
  openGame: async () => ({}),
}));

const { 두대를연다 } = await import('./phone.js');

const 값 = { activity: '.Qa', extras: { token: 't' } };

beforeEach(() => {
  판.연것 = [];
  판.닫은 = [];
  판.못여는폰 = '';
});

describe('두대를연다', () => {
  it('첫째는 받은 설정 그대로, 둘째는 udid2 · 자리 2 로 열고 실어 켤 값은 안 넘긴다', async () => {
    const [첫, 둘] = await 두대를연다({ PLATFORM_DEVICE_UDID: 'R58M', PLATFORM_DEVICE_UDID2: 'R3CW' }, { keepData: true, intent: 값 });

    expect(첫.driver.sessionId).toBe('sess-R58M');
    expect(둘.driver.sessionId).toBe('sess-R3CW');
    expect(판.연것.find((x) => x.udid === 'R58M')).toEqual({ udid: 'R58M', options: { keepData: true, intent: 값 }, 자리: 1 });
    expect(판.연것.find((x) => x.udid === 'R3CW')).toEqual({ udid: 'R3CW', options: { keepData: true }, 자리: 2 });
  });

  it('udid2 가 없으면 아무 연결도 열지 않고 던진다', async () => {
    await expect(두대를연다({ PLATFORM_DEVICE_UDID: 'R58M', PLATFORM_DEVICE_UDID2: '' })).rejects.toThrow('멀티 디바이스 케이스인데 둘째 디바이스(udid2)가 없다');
    expect(판.연것).toEqual([]);
  });

  it('첫째 번호가 없거나 둘째와 같으면 아무 연결도 열지 않고 던진다 — 같은 폰에 연결 둘이 겹친다', async () => {
    const 글 = '멀티 디바이스 케이스는 첫째 디바이스(udid)를 정해 주고 둘째(R3CW)와 달라야 한다';
    await expect(두대를연다({ PLATFORM_DEVICE_UDID2: 'R3CW' })).rejects.toThrow(글);
    await expect(두대를연다({ PLATFORM_DEVICE_UDID: 'R3CW', PLATFORM_DEVICE_UDID2: 'R3CW' })).rejects.toThrow(글);
    expect(판.연것).toEqual([]);
  });

  it('게임을 USB 길로 열면 두 폰이 같은 포트를 써서 열기 전에 던진다', async () => {
    const env = { PLATFORM_DEVICE_UDID: 'R58M', PLATFORM_DEVICE_UDID2: 'R3CW', PLATFORM_ENGINE: 'GAME', PLATFORM_GAME_LINK: 'usb' };
    await expect(두대를연다(env)).rejects.toThrow('멀티 디바이스 게임 케이스는 USB 로 실행하지 못한다');
    expect(판.연것).toEqual([]);
  });

  it('둘째가 못 열리면 연 첫째를 닫고 둘째 번호를 붙여 던진다', async () => {
    판.못여는폰 = 'R3CW';
    await expect(두대를연다({ PLATFORM_DEVICE_UDID: 'R58M', PLATFORM_DEVICE_UDID2: 'R3CW' })).rejects.toThrow('둘째 디바이스(R3CW)를 열지 못했다: 폰이 답하지 않는다');
    expect(판.닫은).toEqual(['sess-R58M']);
  });

  it('첫째가 못 열리면 연 둘째를 닫고 첫째 오류를 그대로 던진다', async () => {
    판.못여는폰 = 'R58M';
    await expect(두대를연다({ PLATFORM_DEVICE_UDID: 'R58M', PLATFORM_DEVICE_UDID2: 'R3CW' })).rejects.toThrow('폰이 답하지 않는다');
    expect(판.닫은).toEqual(['sess-R3CW']);
  });
});
