import type { Page } from '@playwright/test';

import { 글목록 } from '../components/status.component.js';

export async function 이서버피드열기(page: Page): Promise<void> {
  const 응답 = page.waitForResponse((r) => new URL(r.url()).pathname === '/api/v1/timelines/public');
  await page.goto('/public/local');
  await 응답;
  await new 글목록(page, page.getByRole('main')).모두.filter({ visible: true }).first().waitFor();
}
