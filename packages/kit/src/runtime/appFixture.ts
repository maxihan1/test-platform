// Android 앱 · 게임 케이스의 Appium 연결(과 게임 SDK 연결) · 윈도우 PC 게임을 열고 닫는 Playwright fixture (도메인/러너 §5.2 「앱 실행」 · 「윈도우 PC 게임 항목」 · 도메인/게임 §3.10 「게임 연결」)

import { test as base } from '@playwright/test';

import type { DeviceInfo } from '../types.js';
import { closeApp, type AppDriver, type AppOpenOptions } from './app.js';
import { 앱오류를남긴다, 화면구조를남긴다 } from './appEvidence.js';
import { 로컬실행폴더 } from './artifacts.js';
import { 게임증적을남긴다, type KitGame } from './game.js';
import { 폰장면걸기, type 장면 } from './live.js';
import { 두대를연다, 폰을연다 } from './phone.js';
import { PC를끈다, PC를연다 } from './pc.js';
import { DEVICE2_ATTACHMENT, DEVICE_ATTACHMENT, GAME_LAUNCHED_ATTACHMENT } from './protocol.js';

// 윈도우 PC 항목에는 Appium 연결이 없다 — VISION 의 /wd/hub 는 PC 에 400 이다. driver2 · game2 는 멀티 디바이스 케이스의 둘째 폰이다
export type AppSide = { driver: AppDriver; game?: KitGame; driver2?: AppDriver; game2?: KitGame } | { game: KitGame };
// pc — 그 항목의 프로젝트가 windows* 다. 본문이 프로젝트 이름을 보고 고른다(test.ts). 두대 — 멀티 디바이스 케이스(devices: 2)라 둘째 폰도 연다
type 여는값 = AppOpenOptions & { pc?: true; 두대?: true };

// 연결을 여는 데 쓰는 시간의 상한. 작성 중 실행은 테스트 실행기 한도가 없어 여기서 끊어야 멈춘 연결이 끝없이 기다리지 않는다.
// Device VISION 이 빈 디바이스를 90초 기다리고 webdriverio 가 연결 요청을 다시 보내는 것까지 든다
// ponytail: 고정 5분. 첫 연결의 도우미 앱 설치가 이보다 길어지는 디바이스가 나오면 늘린다
const 연결상한 = 300_000;

// 케이스마다 만든다 — 이전 버전처럼 defineTest 가 부를 때 extend 한다
export const 앱테스트 = () =>
  base.extend<{ appSession: { open(options?: 여는값): Promise<AppSide>; 끝정리를건다(끝: () => Promise<void>): void; 마감을건다(마감: () => Promise<void>): void } }>({
    appSession: async ({}, use, testInfo) => {
      // 여는 중인 약속을 쥐어야 한다. 새 폰은 첫 연결에 도우미 앱을 깔아 오래 걸려, 열리는 도중 제한 시간이 오면 Appium 이 뒤늦게 세션을 만든다
      let opening: Promise<AppSide> | undefined;
      // 폰 장면 — 연 직후 걸고 닫기 전에 끈다. 러너가 장면 파일을 준 실행(테스트 모드 · 정식 실행)에만 걸린다
      let 폰장면: 장면 | undefined;
      // 기기 정보는 연 직후 한 번 남긴다 — 리포터가 결과 줄 device(둘째 폰은 device2)로 싣는다 (도메인/리포팅 §8.4 · APP-F1-05)
      const 기기를남긴다 = async (이름: string, device: DeviceInfo | undefined): Promise<void> => {
        if (device === undefined) return;
        // 여기서 던지면 열린 연결을 아무도 못 닫는다(opening 이 실패로 끝난다). 남기지 못한 것만 알린다
        try {
          await testInfo.attach(이름, { body: JSON.stringify(device), contentType: 'application/json' });
        } catch (err) {
          console.error(`[kit] 기기 정보를 남기지 못했다: ${err instanceof Error ? err.message : String(err)}`);
        }
      };
      // 이 케이스에서 게임을 끄고 켰다(열 때 · 케이스 도중 restart). 게임 성능 측정이면 정리 단계가 첨부로 남긴다 (공통/3-공유계약 "성능 테스트 타입" gameLaunched)
      let 켰다 = false;
      const 켰을때 = (): void => {
        켰다 = true;
      };
      // 한 번만 남긴다. 몸통 뒤와 정리 절차 뒤 두 번 본다 — 정리 절차가 게임을 껐다 켜도 기록되게 (LEFT-F1-72)
      let 켠것남김 = false;
      const 켠것을남긴다 = async (): Promise<void> => {
        if (!켰다 || 켠것남김 || !process.env.PLATFORM_KEEP_GAME) return;
        켠것남김 = true;
        await testInfo.attach(GAME_LAUNCHED_ATTACHMENT, { body: 'true', contentType: 'text/plain' }).catch((err: unknown) => console.error(`[kit] 게임을 다시 켠 것을 남기지 못했다: ${err instanceof Error ? err.message : String(err)}`));
      };
      // 연결을 여는 시간(Device VISION 의 빈 디바이스 대기 · 앱 설치 · 앱 켜기)은 케이스 시계 밖이다. 대기 90초가 첫 케이스 120초에 들어 시작하자마자 끊겼다(MDA 작성 #16262 TP-142).
      // 여는 동안은 연결 상한만큼 늘려 두고, 연 뒤 연 시간만큼만 늘려 다시 건다. 한도가 없는 항목(게임 시나리오)은 그대로 둔다 (도메인/러너 §5.2 "케이스별 한도")
      const 시계밖에서연다 = async (값?: 여는값): Promise<AppSide> => {
        const 한도 = testInfo.timeout;
        if (한도 === 0) return 열고남긴다(값);
        const 열기시작 = Date.now();
        testInfo.setTimeout(한도 + 연결상한);
        try {
          return await 열고남긴다(값);
        } finally {
          testInfo.setTimeout(한도 + Date.now() - 열기시작);
        }
      };
      const 열고남긴다 = async ({ pc, 두대, ...options }: 여는값 = {}): Promise<AppSide> => {
        let 첫: Awaited<ReturnType<typeof PC를연다 | typeof 폰을연다>>;
        let 둘: Awaited<ReturnType<typeof 폰을연다>> | undefined;
        if (pc) 첫 = await PC를연다(process.env, 켰을때);
        else if (두대) [첫, 둘] = await 두대를연다(process.env, options, 켰을때);
        else 첫 = await 폰을연다(process.env, options, 1, 켰을때);
        const { device, ...side } = 첫;
        await 기기를남긴다(DEVICE_ATTACHMENT, device);
        await 기기를남긴다(DEVICE2_ATTACHMENT, 둘?.device);
        // 실시간 장면은 첫째 폰만 본다 (도메인/러너 §5.2 「멀티 디바이스 케이스」)
        if ('driver' in side) 폰장면 = await 폰장면걸기(side.driver);
        return 둘 === undefined ? side : { ...side, driver2: 둘.driver, ...(둘.game && { game2: 둘.game }) };
      };
      // test.cleanup 의 끝 정리 — 실패 증적 뒤 · 연결을 닫기 전에 돈다 (공통/3-공유계약 「게임 시나리오 도구」)
      let 끝: (() => Promise<void>) | undefined;
      // 프로시저가 한도에 끊긴 케이스의 판정을 가르고 그 판정 줄을 내는 자리 — 연결을 열기 전이나 여는 도중에 끊겨도 돌아야 해 끝 정리와 따로 둔다 (procedure.ts)
      let 마감: (() => Promise<void>) | undefined;
      await use({ open: (options) => (opening ??= 시계밖에서연다(options)), 끝정리를건다: (f) => { 끝 = f; }, 마감을건다: (f) => { 마감 = f; } });
      // 마감이 던져도 아래 연결 닫기까지 가야 한다 — 폰에 세션이 남으면 다음 실행이 그 폰을 못 잡는다
      try {
        await 마감?.();
      } catch (err) {
        console.error(`[kit] 케이스 판정을 마감하지 못했다: ${err instanceof Error ? err.message : String(err)}`);
      }
      if (opening === undefined) return;
      // 여는 것이 실패해도 켠 것은 남긴다 — 실패는 아래에서 다룬다. 케이스 도중 restart 도 몸통이 끝나 여기서 다 모였다
      await opening.catch(() => undefined);
      await 켠것을남긴다();
      let side: AppSide;
      try {
        side = await opening;
      } catch (err) {
        // 여는 것이 실패했으면 닫을 세션이 없다. 보통은 본문이 그 오류를 받아 시험 실패로 남았지만,
        // 열리는 도중 제한 시간이 끝났으면 본문은 이미 떠났다 — 그때만 이유를 알린다
        if (testInfo.status === 'timedOut') {
          console.error(`[kit] Appium 연결을 열지 못했다: ${err instanceof Error ? err.message : String(err)}`);
        }
        return;
      }
      // 닫은 연결에 찍기를 보내지 않게 연결보다 먼저 끈다
      await 폰장면?.끄기();
      // 통과 못 한 게임 항목 — 실패 순간 오브젝트 목록 · 게임 오류 기록. 연결을 닫기 전에 남긴다 (도메인/게임 §3.10 「실행 결과」).
      // 정기 실행은 통과 항목도 Exception 을 남긴다 — 안정화 지표가 센다 (도메인/안정화 §3.15 결정 3)
      if (side.game !== undefined) {
        const 통과 = testInfo.status === testInfo.expectedStatus;
        const 안정화 = process.env.PLATFORM_STABILITY === '1' ? { 통과 } : undefined;
        if (!통과 || 안정화 !== undefined) {
          await 게임증적을남긴다(side.game, process.env.PLATFORM_RUN_ID ?? '0', process.env.PLATFORM_HISTORY_ID ?? '0', 0, 안정화);
        }
        // 케이스가 눌러 둔 손가락(touchDown) · 키(keyDown)를 떼지 않고 끝났으면 거둔다 — 실패 순간의 오브젝트 목록(누른 동안 뜬 말풍선)이 남게 증적 뒤에
        await side.game.입력을거둔다();
      }
      // 통과 못 한 앱 항목 — 작성 중 실행이면 실패 순간 화면 구조 · 앱 오류를 사진 옆에 둔다. 연결을 닫기 전에 남긴다 (도메인/작성 §3.6 "Fail 기록")
      if (side.game === undefined && 'driver' in side && 로컬실행폴더() !== null && testInfo.status !== testInfo.expectedStatus) {
        await 화면구조를남긴다(side.driver);
        await 앱오류를남긴다(side.driver);
      }
      // 둘째 폰 게임도 눌러 둔 입력을 거둔다 — 게임 증적은 첫째 폰 것만 남긴다
      if ('driver' in side) await side.game2?.입력을거둔다();
      // 정리 절차는 실패해도 NA 로 남고 던지지 않는다 — 남기기(attach)가 터진 것만 알린다
      await 끝?.().catch((err: unknown) => console.error(`[kit] 끝 정리를 남기지 못했다: ${err instanceof Error ? err.message : String(err)}`));
      await 켠것을남긴다();
      // 본문 안 finally 는 제한 시간에 걸리면 안 돈다. 정리 단계는 그 뒤에도 돈다
      if (!('driver' in side)) {
        await PC를끈다(process.env);
        return;
      }
      for (const driver of [side.driver, side.driver2]) {
        if (driver === undefined) continue;
        try {
          await closeApp(driver);
        } catch (err) {
          // 닫기 실패로 이미 난 판정을 덮으면 안 된다. 대신 폰에 세션이 남았을 수 있다는 것은 알린다
          console.error(`[kit] Appium 연결을 닫지 못했다: ${err instanceof Error ? err.message : String(err)}`);
        }
      }
    },
  });
