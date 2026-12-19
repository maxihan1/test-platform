// 작성 중 실행(테스트 실행기 없이 돈 실행)에서 웹 케이스가 처음 Fail 한 단계의 화면 글(접근성 트리)을 사진 옆에 둔다 (도메인/작성-에이전트 "Fail 기록")

import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import type { Page } from '@playwright/test';

import { 로컬실행폴더 } from './artifacts.js';
import { 가린다 } from './http.js';

export const WEB_SCREEN_FILE = 'web-screen.txt';

/**
 * 테스트 한 번에 처음 Fail 한 단계에서만 화면 글을 남기는 함수. 그 단계 사진을 찍은 직후 부른다.
 * Playwright 의 error-context.md 는 케이스가 종료된 뒤 화면이라, 정리 코드가 화면을 옮기면 다른 화면이 남았다(운영툴 작성 Fail 25건 중 12건).
 * 크롤러(scripts/authoring-crawl-page.ts)와 같은 ariaSnapshot 이다. 남기다 실패해도 던지지 않는다. 이미 난 판정을 덮지 않는다.
 * ariaSnapshot 은 checkbox · radio · file 을 뺀 입력 칸 값을 다 싣는다(Playwright 1.63 toAriaNode). 그래서 줄마다 절차 기록과 같은 가림(http.ts 가린다)을 거친다.
 * 비밀번호 칸 값과, 이름에 password · token · session · cookie 같은 말이 든 요소의 값 · Bearer 토큰이 가려진다
 */
export function 웹화면글을한번(page: Page): () => Promise<void> {
  let 남겼나 = false;
  return async () => {
    const 폴더 = 로컬실행폴더();
    // 테스트 실행기를 거친 실행은 사진과 trace 가 있어 남기지 않는다. 화면을 연 적 없는 탭은 읽을 글이 없어 다음 Fail 을 기다린다
    if (남겼나 || 폴더 === null || page.isClosed() || page.url() === 'about:blank') return;
    남겼나 = true;
    try {
      const 글 = await page.locator('body').ariaSnapshot({ timeout: 5_000 });
      const 비밀번호들 = await page.locator('input[type="password"]').evaluateAll((칸들) => 칸들.map((칸) => (칸 as HTMLInputElement).value));
      await mkdir(폴더, { recursive: true });
      const 비밀 = new Set(비밀번호들);
      // 한 번에 거치면 이름 뒤 콜론 패턴이 줄바꿈을 넘어 다음 줄 앞의 "- " 를 가려서, 파서가 그 줄을 통째로 놓친다
      await writeFile(join(폴더, WEB_SCREEN_FILE), 글.split('\n').map((줄) => 가린다(줄, 비밀) as string).join('\n'));
    } catch (err) {
      console.error(`[kit] 웹 Fail 기록 ${WEB_SCREEN_FILE} 을 남기지 못했다: ${err instanceof Error ? err.message : String(err)}`);
    }
  };
}
