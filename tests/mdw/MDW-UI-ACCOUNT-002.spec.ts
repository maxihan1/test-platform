import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 신규계정만들기 } from './helpers/account-admin.helper.js';
import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';
import { 내앱화면 } from './pages/applications.page.js';
import { 앱승인화면 } from './pages/oauth-authorize.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-ACCOUNT-002',
  name: '범위 문구 목록이 노출된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 웹 = new 계정확인웹화면(page);
  const 승인 = new 앱승인화면(page);
  const 앱이름 = 'MDW-UI-ACCOUNT-002 앱';
  let 키 = '';

  await test.step('신규 가입 계정으로 로그인', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await verify('신규 가입 계정으로 로그인된다', 웹.경로().startsWith('/auth/'), false, { blocker: true });
  });

  await test.step('다른 계정으로 애플리케이션 만들기', async () => {
    const 주인 = await 신규계정만들기(page, params.adminId, params.adminPassword);
    const 창 = await 다른계정새창(page, 주인.이메일, 주인.암호);
    try {
      const 앱 = new 내앱화면(창);
      await 앱.만들고상세열기(앱이름);
      키 = await 앱.클라이언트키값();
    } finally {
      await 창.context().close();
    }
    await verify('클라이언트 키가 발급된다', 키.length > 0, true, { blocker: true });
  });

  await test.step('앱 승인 화면 [권한 검토] 진입', async () => {
    await 승인.열기(키);
    await 승인.권한검토.waitFor();
    await verify('범위 문구 목록이 노출된다', await 승인.권한목록.first().isVisible(), true);
  });
});
