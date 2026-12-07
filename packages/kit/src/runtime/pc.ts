// 윈도우 PC 게임 항목의 앞뒤 — VISION 에 게임을 켜고 끄라고 부탁한다. Appium 연결은 열지 않는다 (공통/3-공유계약 「윈도우 PC 게임」 · 도메인/러너 §5.2 「윈도우 PC 게임 항목」)

import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import type { DeviceInfo } from '../types.js';
import { runDir } from './artifacts.js';
import { gameLink, openGame, 팜원점, type KitGame } from './game.js';
import { APPIUM_SESSION_ID_FILE } from './protocol.js';

type Env = Record<string, string | undefined>;

function PC자리(env: Env): { farm: { base: string; headers: Record<string, string> }; serial: string } {
  const serial = env.PLATFORM_DEVICE_UDID;
  const appium = env.PLATFORM_APPIUM_URL;
  // 내 컴퓨터 러너의 USB 길은 PC 에 없다 — 러너가 udid 없는 windows 항목을 400 으로 막지만 사람이 직접 돌릴 때를 위해 여기서도 던진다
  if (!serial || !appium) throw new Error('윈도우 PC 항목은 Device VISION 이 할당한 PC 번호(PLATFORM_DEVICE_UDID)와 Device VISION 주소(PLATFORM_APPIUM_URL)가 있어야 실행된다');
  return { farm: 팜원점(appium, env.PLATFORM_APPIUM_TOKEN), serial };
}

// 게임 성능 측정의 attach — VISION 에 게임 상태를 묻는 통로가 없어 SDK ping 을 이만큼 되풀이해 본다 (도메인/성능 §3.9 "게임을 한 번 켜고 이어 간다")
export const 붙기 = { timeoutMs: 10_000, intervalMs: 1_000 };

/**
 * 앞 항목이 남긴 게임을 끄고(폰의 「끄고 켜기」와 같다) 켠 뒤 게임이 ping 에 답하고 패드를 정할 때까지 기다린다.
 * 게임 성능 측정(PLATFORM_KEEP_GAME=attach)은 살아 있는 게임에 끄지 않고 붙는다. 켤 때마다(케이스 도중 restart 도) 켰을때 를 부른다.
 * 기기 칸은 못 읽은 것을 지어내지 않는다 — 모델은 VISION 기기 이름, 앱 판은 비운다
 */
export async function PC를연다(env: Env, 켰을때: () => void = () => undefined): Promise<{ game: KitGame; device: DeviceInfo }> {
  const 게임이름 = env.PLATFORM_PC_GAME;
  if (!게임이름) throw new Error('윈도우 PC 항목인데 켤 게임 이름(PLATFORM_PC_GAME)이 없다');
  const { farm, serial } = PC자리(env);
  const { pcLaunch, pcStop } = await import('control-cli');
  // 케이스 도중 game.restart() 도 같은 차례로 껐다 켠다
  const 끄고켜기 = async (): Promise<void> => {
    await pcStop(farm, serial);
    // 켜기가 실패해도 켜려 한 것은 남긴다 — 게임이 반쯤 떴을 수 있어 그 회차를 누수 계산에서 빼는 편이 안전하다
    켰을때();
    await pcLaunch(farm, serial, 게임이름);
  };
  // 켜고 끄기(launch · stop)는 찍지 않아 순서는 상관없다. restart 에서는 다시 켜지 않는다 — 다시 켜면 앞 점검이 끝나 번호가 바뀐다
  if (env.PLATFORM_UI_CHECK === '1') await 점검을켠다(env, farm, serial);
  try {
    // 켜기가 실패해도 아래에서 켠 점검을 끈다
    if (env.PLATFORM_KEEP_GAME !== 'attach' || !(await 살아있나(env))) await 끄고켜기();
    const game = await openGame(env, undefined, undefined, 끄고켜기);
    return { game, device: { model: serial, osVersion: 'Windows', appVersion: null, appBuild: null } };
  } catch (err) {
    // 몸통이 못 돌았어도 켠 게임은 끈다 — 정리 단계는 연 것이 없으면 아무것도 안 한다
    await PC를끈다(env);
    throw err;
  }
}

// 한 번이라도 답하면 살아 있다. 답이 없는 것은 꺼져 있다는 뜻이라 끄고 켠다.
// VISION 이 거절한 것(408 · 429 밖의 4xx — 잡은 사람 아님 · 토큰)은 켜도 같아 그대로 던진다 — 켜질때까지(game.ts)와 같은 기준이다
async function 살아있나(env: Env): Promise<boolean> {
  const { Game } = await import('control-cli');
  const game = new Game(await gameLink(env));
  const 끝 = Date.now() + 붙기.timeoutMs;
  for (;;) {
    try {
      await game.ping();
      return true;
    } catch (err) {
      if (/HTTP 4(?!08|29)\d\d/.test(err instanceof Error ? err.message : String(err))) throw err;
      if (Date.now() >= 끝) return false;
    }
    await new Promise((r) => setTimeout(r, 붙기.intervalMs));
  }
}

/**
 * 호환성 항목 — Device VISION PC 점검 세션을 켜고 번호를 Appium 연결 번호 파일 자리에 쓴다. 테스트 실행기가 그 번호로 ui-check.json 을 다운로드한다 (도메인/호환성 §7 "러너 · kit").
 * 못 켜도 케이스는 실행한다 — 번호 파일이 없으면 테스트 실행기가 점검 없음(none)을 남기고 그 화면은 미점검이 된다. 폰의 farm:uiCheck 를 모르는 Appium 과 같다
 */
async function 점검을켠다(env: Env, farm: ReturnType<typeof PC자리>['farm'], serial: string): Promise<void> {
  try {
    const { pcUiCheckOn } = await import('control-cli');
    const sessionId = await pcUiCheckOn(farm, serial);
    const 폴더 = runDir(env.PLATFORM_RUN_ID ?? '0', env.PLATFORM_HISTORY_ID ?? '0');
    await mkdir(폴더, { recursive: true });
    await writeFile(join(폴더, APPIUM_SESSION_ID_FILE), `${sessionId}\n`);
  } catch (err) {
    console.error(`[kit] PC 화면 UI 점검을 켜지 못했다: ${err instanceof Error ? err.message : String(err)}`);
  }
}

/** 끄기 실패는 판정에 안 넣고 로그만 남긴다 — 놓을 때 VISION 이 게임과 점검을 같이 끈다. 게임 성능 측정(PLATFORM_KEEP_GAME)은 게임을 끄지 않는다 — 다음 요청이 이 게임에 붙는다 */
export async function PC를끈다(env: Env): Promise<void> {
  try {
    const { farm, serial } = PC자리(env);
    const { pcStop, pcUiCheckOff } = await import('control-cli');
    // 점검을 먼저 끝낸다 — 그래야 Device VISION 이 이 케이스 화면까지로 AI 점검을 시작한다. 켜진 것이 없어도 된다
    if (env.PLATFORM_UI_CHECK === '1') await pcUiCheckOff(farm, serial).catch((err: unknown) => console.error(`[kit] PC 화면 UI 점검을 끄지 못했다: ${err instanceof Error ? err.message : String(err)}`));
    if (!env.PLATFORM_KEEP_GAME) await pcStop(farm, serial);
  } catch (err) {
    console.error(`[kit] PC 게임을 끄지 못했다: ${err instanceof Error ? err.message : String(err)}`);
  }
}
