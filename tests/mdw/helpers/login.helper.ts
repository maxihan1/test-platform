import type { Browser, Page } from '@playwright/test';
import { 로그인이어쓰기 } from '@platform/kit/parts';

import { 한국어화면 } from './page-setup.helper.js';

function 값확인(아이디: string | undefined, 암호: string | undefined): { 아이디: string; 암호: string } {
  if (!아이디 || !암호) throw new Error('로그인 계정 값이 비었다. 역할 계정이 PLATFORM_ACCOUNTS 에 있는지 본다');
  return { 아이디, 암호 };
}

export async function 화면으로로그인(page: Page, 아이디: string | undefined, 암호: string | undefined): Promise<void> {
  const 값 = 값확인(아이디, 암호);
  await 한국어화면(page);
  await page.context().clearCookies();
  await page.goto('/auth/sign_in');
  await page.getByRole('textbox', { name: '이메일 주소' }).fill(값.아이디);
  await page.getByRole('textbox', { name: '암호' }).fill(값.암호);
  await page.getByRole('button', { name: '로그인' }).click();
  await page.waitForURL((u) => !u.pathname.startsWith('/auth/sign_in'));
}

export async function 로그인하기(page: Page, 아이디: string | undefined, 암호: string | undefined): Promise<void> {
  const 값 = 값확인(아이디, 암호);
  await 한국어화면(page);
  await 로그인이어쓰기(page, 값.아이디, 값.암호, {
    로그인: async () => {
      await 화면으로로그인(page, 값.아이디, 값.암호);
    },
    들어왔나: async () => (await page.request.get('/settings/profile', { maxRedirects: 0 })).status() === 200,
  });
}

export async function 다른계정창(browser: Browser, 아이디: string | undefined, 암호: string | undefined): Promise<Page> {
  const 묶음 = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const 창 = await 묶음.newPage();
  await 로그인하기(창, 아이디, 암호);
  return 창;
}
