import type { Page } from '@playwright/test';

export async function 응답받고그려질때까지(page: Page, 경로: string, 동작: () => Promise<void>): Promise<void> {
  const 응답 = page.waitForResponse((r) => r.request().method() === 'GET' && new URL(r.url()).pathname === 경로);
  await 동작();
  await 응답;
  await page.evaluate(() => new Promise<void>((끝) => requestAnimationFrame(() => requestAnimationFrame(() => 끝()))));
}
