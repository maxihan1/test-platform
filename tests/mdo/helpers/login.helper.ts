import type { Page } from '@playwright/test';
import { 로그인이어쓰기 } from '@platform/kit/parts';

import { 한국어로보기 } from './page-setup.helper.js';

export async function 로그인하기(page: Page, 아이디: string | undefined, 암호: string | undefined): Promise<void> {
  if (아이디 === undefined || 암호 === undefined) throw new Error('로그인 계정 값이 비었다 — 비밀값 칸(account)을 확인한다');
  await 한국어로보기(page);
  await 로그인이어쓰기(page, 아이디, 암호, {
    로그인: async () => {
      await page.context().clearCookies();
      await page.goto('/auth/sign_in');
      await page.getByRole('textbox', { name: '이메일 주소' }).fill(아이디);
      await page.getByRole('textbox', { name: '암호' }).fill(암호);
      await page.getByRole('button', { name: '로그인' }).click();
      await page.waitForURL((u) => !u.pathname.startsWith('/auth/sign_in'));
    },
    들어왔나: async () => (await page.request.get('/settings/profile', { maxRedirects: 0 })).status() === 200,
  });
}
