import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정만들기 } from './helpers/account-admin.helper.js';
import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 내앱화면 } from './pages/applications.page.js';
import { 앱승인화면 } from './pages/oauth-authorize.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ACCOUNT-029',
  name: '앱 승인 주소 진입 시 로그인 화면으로 이동한다',
  precondition: ['비로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 승인 = new 앱승인화면(page);
  let 키 = '';

  await test.step('다른 계정으로 애플리케이션 만들기', async () => {
    const 계정 = await 신규계정만들기(page, params.adminId, params.adminPassword);
    const 창 = await 다른계정새창(page, 계정.이메일, 계정.암호);
    try {
      const 앱 = new 내앱화면(창);
      await 앱.만들고상세열기('MDW-FN-ACCOUNT-029 앱');
      키 = await 앱.클라이언트키값();
    } finally {
      await 창.context().close();
    }
    await verify('클라이언트 키가 발급된다', 키.length > 0, true, { blocker: true });
  });

  await test.step('앱 승인 주소 진입', async () => {
    await 한국어화면(page);
    await 승인.열기(키);
    await verify('로그인 화면으로 이동한다', 승인.경로(), '/auth/sign_in');
  });
});
