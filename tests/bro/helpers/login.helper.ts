import type { Page } from '@playwright/test';
import { 로그인이어쓰기 } from '@platform/kit/parts';

export async function 운영자로그인(page: Page, 아이디: string, 비밀번호: string): Promise<void> {
  await 로그인이어쓰기(page, 아이디, 비밀번호, {
    로그인: async () => {
      await page.context().clearCookies();
      await page.goto('/login');
      await page.getByLabel('아이디', { exact: true }).fill(아이디);
      await page.getByLabel('비밀번호', { exact: true }).fill(비밀번호);
      await page.getByRole('button', { name: '로그인', exact: true }).click();
      await page.waitForURL((u) => !u.pathname.startsWith('/login'));
    },
    들어왔나: async () => {
      const 답 = await page.request.get('/api/session');
      if (!답.ok()) return false;
      const 몸 = (await 답.json()) as { operator?: unknown };
      return 몸.operator !== null && 몸.operator !== undefined;
    },
  });
}
