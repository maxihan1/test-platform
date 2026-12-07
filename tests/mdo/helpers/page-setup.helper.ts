import type { BrowserContext, Page } from '@playwright/test';

const 한국어창들 = new WeakSet<BrowserContext>();

export async function 한국어로보기(page: Page): Promise<void> {
  const 창묶음 = page.context();
  if (한국어창들.has(창묶음)) return;
  한국어창들.add(창묶음);
  await 창묶음.setExtraHTTPHeaders({ 'Accept-Language': 'ko-KR,ko;q=0.9' });
  await 창묶음.route('**/*', (경로) => 경로.fallback({ headers: { ...경로.request().headers(), 'accept-language': 'ko-KR,ko;q=0.9' } }));
}

export async function 확인창답하기(page: Page, 수락: boolean): Promise<void> {
  page.once('dialog', (창) => {
    void (수락 ? 창.accept() : 창.dismiss());
  });
}
