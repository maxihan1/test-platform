import type { Page } from '@playwright/test';

import { 접근토큰 } from './api.helper.js';
import { 다른계정창, 로그인하기, 화면으로로그인 } from './login.helper.js';
import { 한국어화면 } from './page-setup.helper.js';
import { 화면바뀔때까지 } from './wait.helper.js';

async function 토큰있나(page: Page): Promise<boolean> {
  return 접근토큰(page).then(() => true, () => false);
}

export async function 다른계정새창(page: Page, 아이디: string | undefined, 암호: string | undefined, 다시로그인 = false): Promise<Page> {
  const 브라우저 = page.context().browser();
  if (!브라우저) throw new Error('브라우저를 못 찾아 다른 계정 창을 열 수 없다');
  const 창 = await 다른계정창(브라우저, 아이디, 암호);
  if (다시로그인 && !(await 토큰있나(창))) await 화면으로로그인(창, 아이디, 암호);
  return 창;
}

export async function 역할로그인(page: Page, 아이디: string | undefined, 암호: string | undefined): Promise<void> {
  await 로그인하기(page, 아이디, 암호);
  if (!(await 토큰있나(page))) await 화면으로로그인(page, 아이디, 암호);
}

export async function 스크립트끈창(page: Page): Promise<Page> {
  const 브라우저 = page.context().browser();
  if (!브라우저) throw new Error('브라우저를 못 찾아 스크립트를 끈 창을 열 수 없다');
  const 묶음 = await 브라우저.newContext({ javaScriptEnabled: false, extraHTTPHeaders: { 'Accept-Language': 'ko' } });
  const 창 = await 묶음.newPage();
  const 연결 = await 묶음.newCDPSession(창);
  await 연결.send('Emulation.setScriptExecutionDisabled', { value: true });
  await 한국어화면(창);
  return 창;
}

export async function 틀린암호로그인시도(page: Page, 아이디: string | undefined, 틀린암호: string): Promise<boolean> {
  if (!아이디) throw new Error('로그인을 틀릴 계정 아이디가 비었다');
  const 브라우저 = page.context().browser();
  if (!브라우저) throw new Error('브라우저를 못 찾아 빈 창을 열 수 없다');
  const 묶음 = await 브라우저.newContext({ extraHTTPHeaders: { 'Accept-Language': 'ko' } });
  try {
    const 창 = await 묶음.newPage();
    await 한국어화면(창);
    await 창.goto('/auth/sign_in');
    await 창.getByRole('main').getByRole('textbox', { name: '이메일 주소' }).fill(아이디);
    await 창.getByRole('main').getByRole('textbox', { name: '암호', exact: true }).fill(틀린암호);
    await 화면바뀔때까지(창, async () => {
      await 창.getByRole('main').getByRole('button', { name: '로그인' }).click();
    });
    return await 창.getByText('올바르지 않은 이메일 주소 혹은 암호입니다.').first().isVisible();
  } finally {
    await 묶음.close();
  }
}
