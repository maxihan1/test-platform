import type { Page } from '@playwright/test';
import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정조치하기, 계정지우기 } from './helpers/admin-api.helper.js';
import { 새창로그인, 확인된계정만들기 } from './helpers/account-prep.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { type 만든계정 } from './helpers/signup.helper.js';
import { 계정설정화면계정 } from './pages/auth-edit-accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACTION-024',
  name: '"/home" 주소 진입 시 "/auth/edit" 계정 상태 화면으로 이동한다',
  platforms: ['desktop', 'mobile'],
  precondition: ['동결된 신규 로컬 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  let 계정: 만든계정 | undefined;
  let 창: Page | undefined;
  try {
    await test.step('동결된 신규 로컬 계정 로그인', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 확인된계정만들기(page);
      창 = await 새창로그인(page, 계정.이메일, 계정.암호);
      await 계정조치하기(page, 계정.번호, 'disable');
      await verify('신규 계정 로그인 창이 열린다', 창 !== undefined, true, { blocker: true });
    });

    await test.step('"/home" 주소 진입', async () => {
      const 설정 = new 계정설정화면계정(창 ?? page);
      await 설정.홈열기();
      await verify('"/auth/edit" 계정 상태 화면으로 이동한다', 설정.경로(), '/auth/edit');
    });
  } finally {
    if (창 !== undefined) await 창.context().close();
    if (계정 !== undefined) await 계정지우기(page, 계정.번호);
  }
});
