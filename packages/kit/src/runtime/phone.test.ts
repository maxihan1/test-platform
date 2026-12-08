// 폰 게임 연결이 game.restart() 에 넘기는 끄고 켜기 — 시험 대상 앱 꾸러미만 Appium 으로 껐다 켜는지 본다

import { describe, expect, it, vi } from 'vitest';

const 부른: string[] = [];
// Appium 이 terminateApp 에 주는 답 — false 면 앱이 안 떠 있었다
let 끈답 = true;
// 연결마다 새 드라이버 — kit 이 연결의 명령을 감싸서 같은 것을 쓰면 앞 검사의 감싼 것이 겹친다
const 새드라이버 = () => ({
  capabilities: { 'appium:appPackage': 'com.maxihan.bossroom' },
  terminateApp: async (꾸러미: string) => {
    부른.push(`terminate ${꾸러미}`);
    return 끈답;
  },
  activateApp: async (꾸러미: string) => void 부른.push(`activate ${꾸러미}`),
  execute: async (스크립트: string, 인자: { appId?: string }) => void 부른.push(`${스크립트} ${인자.appId ?? ''}`),
});
let 받은끄고켜기: (() => Promise<void>) | undefined;
// openGame 이 차례로 던질 오류 — 비면 연다
const 열기오류: Error[] = [];

vi.mock('./app.js', () => ({
  openApp: async () => 새드라이버(),
  readDevice: async () => undefined,
  closeApp: async () => undefined,
}));
vi.mock('./game.js', () => ({
  isGame: () => true,
  openGame: async (_env: unknown, _link: unknown, _쉬기: unknown, 끄고켜기: () => Promise<void>) => {
    받은끄고켜기 = 끄고켜기;
    const 오류 = 열기오류.shift();
    if (오류 !== undefined) throw 오류;
    return {};
  },
}));

const { 폰을연다 } = await import('./phone.js');

describe('폰을연다', () => {
  it('게임이면 시험 대상 앱 꾸러미를 Appium 으로 끄고 켜는 길을 openGame 에 넘긴다', async () => {
    await 폰을연다({ PLATFORM_ENGINE: 'GAME' });
    await 받은끄고켜기!();
    expect(부른).toEqual(['terminate com.maxihan.bossroom', 'activate com.maxihan.bossroom']);
  });

  it('케이스 도중 restart 로 끄고 켜면 켰을때 를 부른다 — 게임 성능 측정이 그 회차를 누수 계산에서 뺀다', async () => {
    const 켰을때 = vi.fn();
    await 폰을연다({ PLATFORM_ENGINE: 'GAME' }, {}, 1, 켰을때);
    expect(켰을때).not.toHaveBeenCalled();
    await 받은끄고켜기!();
    expect(켰을때).toHaveBeenCalledTimes(1);
  });

  it('케이스 도우미가 시험 대상 앱을 terminateApp · mobile: clearApp 으로 직접 꺼도 켰을때 를 부른다 (LEFT-F1-72)', async () => {
    const 켰을때 = vi.fn();
    const { driver } = await 폰을연다({ PLATFORM_ENGINE: 'GAME' }, {}, 1, 켰을때);
    await driver.terminateApp('com.maxihan.bossroom');
    await driver.activateApp('com.maxihan.bossroom');
    expect(켰을때).toHaveBeenCalledTimes(1);
    await driver.execute('mobile: clearApp', { appId: 'com.maxihan.bossroom' });
    expect(켰을때).toHaveBeenCalledTimes(2);
  });

  it('다른 앱을 끄거나 앱이 안 떠 있어 false 가 오면 켰을때 를 부르지 않는다', async () => {
    const 켰을때 = vi.fn();
    const { driver } = await 폰을연다({ PLATFORM_ENGINE: 'GAME' }, {}, 1, 켰을때);
    await driver.terminateApp('com.android.settings');
    await driver.execute('mobile: terminateApp', { appId: 'com.android.chrome' });
    await driver.execute('mobile: backgroundApp', { appId: 'com.maxihan.bossroom' });
    끈답 = false;
    await driver.terminateApp('com.maxihan.bossroom');
    끈답 = true;
    expect(켰을때).not.toHaveBeenCalled();
  });

  it('attach 로 붙은 게임이 한도 안에 답하지 않으면 한 번 끄고 켠다 — 켰을때 를 부른다', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    부른.length = 0;
    열기오류.push(new Error('게임이 120초 안에 답하지 않았습니다 — fetch failed'));
    const 켰을때 = vi.fn();
    await expect(폰을연다({ PLATFORM_ENGINE: 'GAME', PLATFORM_KEEP_GAME: 'attach' }, {}, 1, 켰을때)).resolves.toMatchObject({ game: {} });
    expect(부른).toEqual(['terminate com.maxihan.bossroom', 'activate com.maxihan.bossroom']);
    expect(켰을때).toHaveBeenCalledTimes(1);
  });

  it('VISION 이 거절했거나 attach 가 아니면 끄고 켜지 않고 던진다', async () => {
    부른.length = 0;
    열기오류.push(new Error('게임이 120초 안에 답하지 않았습니다 — HTTP 403 잡은 사람이 아닙니다'));
    await expect(폰을연다({ PLATFORM_ENGINE: 'GAME', PLATFORM_KEEP_GAME: 'attach' })).rejects.toThrow('HTTP 403');
    열기오류.push(new Error('게임이 120초 안에 답하지 않았습니다 — fetch failed'));
    await expect(폰을연다({ PLATFORM_ENGINE: 'GAME', PLATFORM_KEEP_GAME: 'relaunch' })).rejects.toThrow('fetch failed');
    expect(부른).toEqual([]);
  });
});
