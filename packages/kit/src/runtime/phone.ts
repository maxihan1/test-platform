// 폰 연결을 연다 — 앱을 Appium 으로 깔고 켜고, 게임이면 게임 SDK 에도 붙는다. 단독 항목 fixture 와 E2E 시나리오가 같이 쓰고 멀티 디바이스 케이스는 두 대를 같이 연다

import type { DeviceInfo } from '../types.js';

import { captureApp, closeApp, openApp, readDevice, type AppDriver, type AppOpenOptions } from './app.js';
import { saveShot } from './artifacts.js';
import { 앱다시켜기 } from './appParts.js';
import { isGame, openGame, type KitGame } from './game.js';
import { 시험앱, 연결설정 } from './lifecycleParts.js';

/**
 * 앱을 깔고 켜고(Appium) 게임이면 게임 SDK 에도 붙는다. 단독 항목 fixture 와 E2E 시나리오의 폰 연결이 같이 쓴다 (도메인/시나리오 §3.7 결정 16).
 * 판을 못 읽어도 연결은 그대로 쓴다. 게임에 못 붙으면 연 연결을 아무도 모르니 여기서 닫는다 — 못 닫아도 러너가 번호 파일로 닫는다
 */
type 연결 = { driver: AppDriver; game?: KitGame; device?: DeviceInfo };

export async function 폰을연다(env: Record<string, string | undefined>, options: AppOpenOptions = {}, 자리: 1 | 2 = 1, 켰을때: () => void = () => undefined): Promise<연결> {
  let 켰다 = false;
  const driver = await openApp(env, options, 자리, () => {
    켰다 = true;
    켰을때();
  });
  let device: DeviceInfo | undefined;
  try {
    device = await readDevice(driver);
  } catch (err) {
    console.error(`[kit] 기기 정보를 읽지 못했다: ${err instanceof Error ? err.message : String(err)}`);
  }
  if (!isGame(env)) return { driver, ...(device && { device }) };
  끄기를알린다(driver, 켰을때);
  // 케이스 도중 game.restart() — 데이터는 두고 시험 대상 앱만 껐다 켠다(웹뷰 맥락이면 앱다시켜기 가 먼저 던진다). 켰을때 는 위에서 감싼 terminateApp 이 부른다
  const 끄고켜기 = (): Promise<void> => 앱다시켜기(driver, 시험앱(driver, 'game.restart'));
  try {
    const 열기 = (): Promise<KitGame> => openGame(env, undefined, undefined, 끄고켜기);
    let game: KitGame;
    try {
      game = await 열기();
    } catch (err) {
      // 게임 성능 측정의 attach 로 붙은 게임이 한도 안에 답하지 않았다 — 떠 있지만 멈춘 게임이라 지금처럼 끄고 켠다 (공통/3-공유계약 "성능 테스트 타입").
      // VISION 이 거절한 것(408 · 429 밖의 4xx)은 켜도 같아 그대로 던진다
      const 글 = err instanceof Error ? err.message : String(err);
      if (env.PLATFORM_KEEP_GAME !== 'attach' || 켰다 || !글.includes('답하지 않았습니다') || /HTTP 4(?!08|29)\d\d/.test(글)) throw err;
      console.error(`[kit] 붙은 게임이 답하지 않아 끄고 켠다: ${글}`);
      await 끄고켜기();
      game = await 열기();
    }
    return { driver, game, ...(device && { device }) };
  } catch (err) {
    await closeApp(driver).catch((e: unknown) => console.error(`[kit] Appium 연결을 닫지 못했다: ${e instanceof Error ? e.message : String(e)}`));
    throw err;
  }
}

/**
 * 게임 연결에서 시험 대상 앱을 끄는 Appium 명령(terminateApp · execute 의 mobile: terminateApp · mobile: clearApp)을 감싸
 * 실제로 껐으면 누가 불렀든 켰을때 를 부른다. game.restart() 말고 케이스 도우미가 직접 껐다 켜도
 * 게임 성능 측정이 그 회차를 누수 계산에서 뺀다 (공통/3-공유계약 "성능 테스트 타입" gameLaunched · LEFT-F1-72).
 * 다른 앱(설정 · Chrome)을 끈 것은 세지 않는다. Appium 이 false(앱이 안 떠 있었다)를 주거나 던지면 끈 것이 아니다.
 * Browser 의 명령은 읽기 전용 속성이라 그 연결에만 다시 정의한다(procedure.ts 기다림상한을건다 와 같다).
 * ponytail: adb shell am force-stop 처럼 Appium 명령을 안 거치고 끄면 못 잡는다. 그런 도우미가 생기면 앱 프로세스 번호를 열 때와 끝에 비교한다
 */
const 끄는스크립트 = new Set(['mobile: terminateApp', 'mobile: clearApp']);

function 끄기를알린다(driver: AppDriver, 켰을때: () => void): void {
  const 꾸러미 = 연결설정(driver, 'appPackage');
  if (typeof 꾸러미 !== 'string' || 꾸러미 === '') return;
  const 껐으면 = async <T>(일: Promise<T>): Promise<T> => {
    const 결과 = await 일;
    if (결과 !== false) 켰을때();
    return 결과;
  };
  const 칸 = driver as unknown as Record<string, unknown>;
  const 감싼다 = (이름: 'terminateApp' | 'execute', 끄나: (인자: unknown[]) => boolean): void => {
    const 원래 = 칸[이름];
    if (typeof 원래 !== 'function') return;
    const 묶은 = (원래 as (...인자: unknown[]) => Promise<unknown>).bind(driver);
    Object.defineProperty(driver, 이름, {
      configurable: true,
      writable: true,
      value: (...인자: unknown[]): Promise<unknown> => (끄나(인자) ? 껐으면(묶은(...인자)) : 묶은(...인자)),
    });
  };
  감싼다('terminateApp', (인자) => 인자[0] === 꾸러미);
  감싼다('execute', (인자) => typeof 인자[0] === 'string' && 끄는스크립트.has(인자[0]) && (인자[1] as { appId?: unknown } | undefined)?.appId === 꾸러미);
}

const 글 = (err: unknown): string => (err instanceof Error ? err.message : String(err));

/**
 * 멀티 디바이스 케이스 — 같은 앱으로 두 대를 같이 연다. 차례로 열면 앱 깔기 두 번이 케이스 한도를 먹는다.
 * 둘째는 값을 실어 켜지 않는다 — 실을 값은 첫 케이스 계정의 로그인이라 두 대가 같은 계정이 된다. 둘째 계정 로그인은 케이스가 driver2 로 한다.
 * 하나라도 못 열면 연 쪽을 닫고 던진다 — 못 닫아도 러너가 번호 파일로 닫는다 (도메인/러너 §5.2 「멀티 디바이스 케이스」)
 */
export async function 두대를연다(env: Record<string, string | undefined>, options: AppOpenOptions = {}, 켰을때: () => void = () => undefined): Promise<[연결, 연결]> {
  const udid2 = env.PLATFORM_DEVICE_UDID2;
  if (!udid2) throw new Error('멀티 디바이스 케이스인데 둘째 디바이스(udid2)가 없다');
  // 첫째 번호가 없으면 Appium 이 연결된 아무 폰이나 골라 둘째와 같은 폰일 수 있다 — 같은 폰에 연결 둘이 겹치면 뒤 연결이 앞 연결을 가로챈다
  if (!env.PLATFORM_DEVICE_UDID || env.PLATFORM_DEVICE_UDID === udid2) throw new Error(`멀티 디바이스 케이스는 첫째 디바이스(udid)를 정해 주고 둘째(${udid2})와 달라야 한다`);
  // 내 컴퓨터 USB 길은 두 폰이 같은 컴퓨터 포트로 게임에 닿아 뒤 폰이 앞 폰의 길을 덮는다
  if (isGame(env) && env.PLATFORM_GAME_LINK === 'usb') throw new Error('멀티 디바이스 게임 케이스는 USB 로 실행하지 못한다 — 두 디바이스가 같은 게임 포트를 쓴다. Device VISION 디바이스로 실행한다');
  const 둘째설정: AppOpenOptions = { ...options };
  delete 둘째설정.intent;
  const [첫, 둘] = await Promise.allSettled([폰을연다(env, options, 1, 켰을때), 폰을연다({ ...env, PLATFORM_DEVICE_UDID: udid2 }, 둘째설정, 2, 켰을때)]);
  if (첫.status === 'fulfilled' && 둘.status === 'fulfilled') return [첫.value, 둘.value];
  for (const r of [첫, 둘]) {
    if (r.status === 'fulfilled') await closeApp(r.value.driver).catch((e: unknown) => console.error(`[kit] Appium 연결을 닫지 못했다: ${글(e)}`));
  }
  if (첫.status === 'rejected') throw 첫.reason;
  throw new Error(`둘째 디바이스(${udid2})를 열지 못했다: ${글((둘 as PromiseRejectedResult).reason)}`);
}

/**
 * 절차 사진 — 첫째 폰을 찍는다. 멀티 디바이스 케이스의 실패한 절차면 둘째 폰 화면도 `<절차 번호>-2.png` 로 한 장 더 남긴다.
 * 결과 줄의 사진 칸(screenshotPath)은 첫째 것 하나라 둘째 사진은 같은 폴더에서 이름으로 찾는다 (도메인/러너 §5.2 「멀티 디바이스 케이스」)
 */
export async function 폰을찍는다(side: { driver: AppDriver; driver2?: AppDriver }, seq: number, 요소: unknown, 실패: boolean): Promise<string | undefined> {
  const 경로 = await captureApp(side.driver, seq, 요소);
  const 둘째 = side.driver2;
  if (실패 && 둘째 !== undefined) await saveShot(`${seq}-2`, (path) => 둘째.saveScreenshot(path));
  return 경로;
}
