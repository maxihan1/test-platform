// 작성 중 실행(테스트 실행기 없이 돈 실행)에서 Pass 가 아닌 앱 회차의 화면 구조 · 앱 오류 두 파일을 사진 옆에 둔다 (도메인/작성 §3.6 "Fail 기록")

import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import type { AppDriver } from './app.js';
import { 로컬실행폴더 } from './artifacts.js';

export const APP_SCREEN_FILE = 'app-screen.xml';
export const APP_ERRORS_FILE = 'app-errors.txt';
/** 프로시저는 케이스마다 그 구간이 닫힌 순간의 화면 구조를 따로 둔다 — 위 파일은 프로시저 끝 화면이다 */
export const 케이스화면구조파일 = (tcId: string): string => `app-screen-${tcId}.xml`;

const 오류줄최대 = 200;
const 오류줄 = /FATAL EXCEPTION|ANR in|AndroidRuntime/;

const 글 = (err: unknown): string => (err instanceof Error ? err.message : String(err));

/** 파일 하나를 남긴다. 무엇이 실패해도 던지지 않는다 — 이미 난 판정을 덮지 않는다 */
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

/** 지금 화면 구조(Appium page source) — 사진만으로는 화면에 무엇이 있었는지 몰라 짐작으로 수정했다 */
export function 화면구조를남긴다(driver: AppDriver, 이름: string = APP_SCREEN_FILE): Promise<void> {
  return 남긴다(이름, () => driver.getPageSource());
}

/** 이 연결 동안 logcat 의 오류 수준 줄 · 앱이 죽거나 멈춘 줄, 뒤에서 200줄까지. 없으면 파일을 안 만든다 */
export function 앱오류를남긴다(driver: AppDriver): Promise<void> {
  return 남긴다(APP_ERRORS_FILE, async () => {
    const 줄들 = (await driver.getLogs('logcat')) as { level?: string; message?: string }[];
    const 오류 = 줄들.filter((줄) => 줄.level === 'SEVERE' || 오류줄.test(줄.message ?? '')).map((줄) => 줄.message ?? '');
    if (오류.length === 0) return null;
    const 남길 = 오류.slice(-오류줄최대);
    const 머리 = `# logcat 오류 ${오류.length}줄${오류.length > 남길.length ? ` — 뒤 ${남길.length}줄만 남겼습니다` : ''}`;
    return [머리, ...남길, ''].join('\n');
  });
}
