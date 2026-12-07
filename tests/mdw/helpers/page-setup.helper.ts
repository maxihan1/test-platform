import type { BrowserContext, Page } from '@playwright/test';

const 걸린묶음 = new WeakSet<BrowserContext>();

export async function 한국어화면(page: Page): Promise<void> {
  const 묶음 = page.context();
  if (걸린묶음.has(묶음)) return;
  걸린묶음.add(묶음);
  await 묶음.route('**/*', async (route) => {
    await route.fallback({ headers: { ...route.request().headers(), 'accept-language': 'ko' } });
  });
}

export async function 좁은화면(page: Page): Promise<void> {
  await page.setViewportSize({ width: 600, height: 900 });
}

export async function 넓은화면(page: Page): Promise<void> {
  await page.setViewportSize({ width: 1440, height: 900 });
}
