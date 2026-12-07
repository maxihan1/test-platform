import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 화면으로로그인 } from './helpers/login.helper.js';
import type { Page } from '@playwright/test';
import { 계정설정화면 } from './pages/account-edit.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ACCOUNT-011',
  name: '암호 변경 저장 후 다른 브라우저 새로고침 시 다른 브라우저가 로그인 화면으로 이동한다',
  precondition: ['다른 브라우저에도 로그인한 일회용 · 암호 변경 계정'],
  params: z.object({
    changeId: z.string().describe('일회용 · 암호 변경 아이디').optional().meta({ secret: true, account: '일회용 · 암호 변경' }),
    changePassword: z.string().describe('일회용 · 암호 변경 비밀번호').optional().meta({ secret: true, account: '일회용 · 암호 변경' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 계정설정화면(page);
  const 원래 = params.changePassword ?? '';
  const 새암호 = 'Tc1!account-011';
  let 창: Page | undefined;
  let 시도함 = false;

  try {
    await test.step('다른 브라우저 로그인', async () => {
      창 = await 다른계정새창(page, params.changeId, params.changePassword);
      const 다른화면 = new 계정설정화면(창);
      await 다른화면.열기();
      await verify('다른 브라우저에 [계정 설정] 화면이 노출된다', await 다른화면.제목.isVisible(), true, { blocker: true });
    });

    await test.step('일회용 · 암호 변경 계정 로그인', async () => {
      await 화면으로로그인(page, params.changeId, params.changePassword);
      await 화면.열기();
      await verify('[계정 설정] 화면이 노출된다', await 화면.제목.isVisible(), true, { blocker: true });
    });

    await test.step('암호 변경 저장 후 다른 브라우저 새로고침', async () => {
      if (!창) throw new Error('다른 브라우저가 없다');
      시도함 = true;
      await 화면.암호바꾸기(원래, 새암호);
      const 다른화면 = new 계정설정화면(창);
      await 다른화면.새로고침();
      await verify('다른 브라우저가 로그인 화면으로 이동한다', 다른화면.경로(), '/auth/sign_in');
    });
  } finally {
    if (시도함) {
      await 화면.열기();
      await 화면.암호바꾸기(새암호, 원래);
    }
    if (창) await 창.context().close();
  }
});
