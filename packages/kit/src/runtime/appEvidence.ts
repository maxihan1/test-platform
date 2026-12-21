// 작성 중 실행(테스트 실행기 없이 돈 실행)에서 Pass 가 아닌 앱 회차의 화면 구조 · 앱 오류 두 파일을 사진 옆에 둔다 (도메인/작성 §3.6 "Fail 기록")

import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import type { AppDriver } from './app.js';
import { 로컬실행폴더 } from './artifacts.js';
import { 네이티브에서 } from './webview.js';

export const APP_SCREEN_FILE = 'app-screen.xml';
export const APP_ERRORS_FILE = 'app-errors.txt';
/** 프로시저는 케이스마다 처음 Fail 난 단계의 화면 구조를 따로 둔다(Fail 단계 없이 끝났으면 그 구간이 닫힌 순간) — 위 파일은 프로시저 끝 화면이다 */
export const 케이스화면구조파일 = (tcId: string): string => `app-screen-${tcId}.xml`;

const 오류줄최대 = 200;
/** 앱이 멈추거나 죽어 Appium 이 답을 안 줄 때 연결 닫기까지 막지 않게 — 넘으면 그 파일만 건너뛴다 */
const 남기기한도 = 10_000;
// 앱이 죽거나 멈춘 줄은 시스템 오류 줄에 밀려 잘리지 않게 늘 남긴다
const 꼭남길줄 = /FATAL EXCEPTION|ANR in /;
// Appium logcat 항목은 수준 칸이 늘 ALL 이라 threadtime 글에서 읽는다 — admin 안정화(stability/appJudge.ts)와 같은 형태. E · F 가 오류 수준이다
const 오류수준줄 = /^\d\d-\d\d \d\d:\d\d:\d\d\.\d+\s+\d+\s+\d+\s+[EF]\s/;

const 글 = (err: unknown): string => (err instanceof Error ? err.message : String(err));

function 한도안에<T>(일: Promise<T>): Promise<T> {
  let 타이머: NodeJS.Timeout | undefined;
  const 넘음 = new Promise<never>((_, 거절) => {
    타이머 = setTimeout(() => 거절(new Error(`${남기기한도 / 1000}초 안에 답이 없었다`)), 남기기한도);
  });
  return Promise.race([일, 넘음]).finally(() => clearTimeout(타이머));
}

/** 파일 하나를 남긴다. 무엇이 실패해도 던지지 않는다 — 이미 난 판정을 덮지 않는다. 디바이스에 묻는 시간 상한(한도안에)은 부르는 쪽이 건다 */
async function 남긴다(이름: string, 만든다: () => Promise<string | null>): Promise<void> {
  const 폴더 = 로컬실행폴더();
  // 테스트 실행기를 거친 실행은 Device VISION 이 logcat 을 받는다. 이 두 파일은 작성 중 실행에만 둔다
  if (폴더 === null) return;
  try {
    const 내용 = await 만든다();
    if (내용 === null) return;
    await mkdir(폴더, { recursive: true });
    await writeFile(join(폴더, 이름), 내용);
  } catch (err) {
    console.error(`[kit] 앱 Fail 기록 ${이름} 을 남기지 못했다: ${글(err)}`);
  }
}

/** 지금 화면 구조(Appium page source) — 사진만으로는 화면에 무엇이 있었는지 몰라 짐작으로 수정했다. 웹뷰 구간 안에서 Fail 나도 웹 HTML 이 아니라 네이티브 구조를 남긴다 */
export function 화면구조를남긴다(driver: AppDriver, 이름: string = APP_SCREEN_FILE): Promise<void> {
  // 상한은 page source 에만 건다. 맥락 전환까지 넣으면 시간이 넘은 뒤에도 전환이 이어져 다음 단계가 엉뚱한 맥락에서 실행된다
  return 남긴다(이름, () => 네이티브에서(driver, () => 한도안에(driver.getPageSource())));
}

/**
 * 프로시저 케이스의 화면 구조를 케이스마다 처음 한 번만 남기는 함수. Fail 난 단계 사진을 찍을 때 먼저 부르고 케이스 구간이 닫힐 때 또 부른다.
 * 케이스 끝에만 남겼더니 뒤 단계(뒤로 가기)가 변경한 화면이라 Fail 순간과 달랐다(MDA 작성 #16262 TP-220)
 */
export function 케이스마다한번(): (driver: AppDriver, tcId: string) => Promise<void> {
  const 남긴케이스 = new Set<string>();
  return async (driver, tcId) => {
    if (남긴케이스.has(tcId)) return;
    남긴케이스.add(tcId);
    await 화면구조를남긴다(driver, 케이스화면구조파일(tcId));
  };
}

/** 이 연결 동안 logcat 의 오류 수준 줄 · 앱이 죽거나 멈춘 줄, 200줄까지(죽거나 멈춘 줄은 늘 남기고 나머지는 뒤에서). 없으면 파일을 안 만든다 */
export function 앱오류를남긴다(driver: AppDriver): Promise<void> {
  return 남긴다(APP_ERRORS_FILE, async () => {
    const 줄들 = ((await 한도안에(driver.getLogs('logcat'))) as { message?: string }[]).map((줄) => 줄.message ?? '');
    const 꼭 = new Set(줄들.flatMap((줄, i) => (꼭남길줄.test(줄) ? [i] : [])));
    const 오류 = 줄들.flatMap((줄, i) => (꼭.has(i) || 오류수준줄.test(줄) ? [i] : []));
    if (오류.length === 0) return null;
    // ponytail: 다른 앱 · 시스템의 E 줄도 남는다. 앱 줄만 고르려면 pid 를 알아야 하는데 케이스 도중 앱이 다시 켜지면 pid 가 바뀐다
    const 나머지자리 = Math.max(0, 오류줄최대 - 꼭.size);
    const 뒤 = new Set(오류.filter((i) => !꼭.has(i)).slice(-나머지자리));
    const 남길 = 오류.filter((i) => 꼭.has(i) || 뒤.has(i)).slice(-오류줄최대);
    const 머리 = `# logcat 오류 ${오류.length}줄${오류.length > 남길.length ? ` — ${남길.length}줄만 남겼습니다(앱이 죽거나 응답이 없던 줄은 모두)` : ''}`;
    return [머리, ...남길.map((i) => 줄들[i]), ''].join('\n');
  });
}
