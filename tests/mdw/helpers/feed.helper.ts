import type { Page } from '@playwright/test';

import { 글목록 } from '../components/status.component.js';
import { 작성화면 } from '../pages/compose.page.js';

export async function 홈피드에서글찾기(page: Page, 글자: string, 더볼쪽 = 5): Promise<void> {
  const 화면 = new 작성화면(page);
  const 대상 = 화면.홈글들.모두.filter({ hasText: 글자 });
  const 더보기 = 화면.홈영역.getByRole('button', { name: '더보기', exact: true }).last();
  await 화면.홈글들.첫글그려질때까지();
  for (let 쪽 = 0; (await 대상.count()) === 0; 쪽 += 1) {
    if (쪽 >= 더볼쪽 || (await 더보기.count()) === 0) throw new Error(`[홈]을 ${String(쪽)}쪽 더 불러와도 "${글자}" 글이 없다`);
    const 앞수 = await 화면.홈글들.모두.count();
    const 응답 = page.waitForResponse((r) => {
      const 주소 = new URL(r.url());
      return 주소.pathname === '/api/v1/timelines/home' && 주소.searchParams.has('max_id');
    });
    await 더보기.click();
    await 응답;
    await 화면.홈글들.모두.nth(앞수).waitFor({ state: 'attached', timeout: 10_000 });
  }
  await 화면.홈글들.글(글자).끌어오기();
}

export async function 이서버피드열기(page: Page): Promise<void> {
  const 응답 = page.waitForResponse((r) => new URL(r.url()).pathname === '/api/v1/timelines/public');
  await page.goto('/public/local');
  await 응답;
  await new 글목록(page, page.getByRole('main')).모두.filter({ visible: true }).first().waitFor();
}
