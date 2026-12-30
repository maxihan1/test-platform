import type { Locator, Page } from '@playwright/test';

import { 글목록 } from '../components/status.component.js';

export async function 피드에서굴려찾기(page: Page, 대상: Locator, 최대번 = 24): Promise<boolean> {
  for (let 번 = 0; 번 < 최대번; 번 += 1) {
    if (await 대상.isVisible()) return true;
    await page.mouse.wheel(0, 600);
    await 대상.waitFor({ timeout: 500 }).catch(() => undefined);
  }
  return 대상.isVisible();
}

export async function 이서버피드열기(page: Page): Promise<void> {
  const 응답 = page.waitForResponse((r) => new URL(r.url()).pathname === '/api/v1/timelines/public');
  await page.goto('/public/local');
  await 응답;
  await new 글목록(page, page.getByRole('main')).모두.filter({ visible: true }).first().waitFor();
}
