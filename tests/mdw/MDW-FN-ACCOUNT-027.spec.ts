import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 신규계정만들기 } from './helpers/account-admin.helper.js';
import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';
import { 내앱화면 } from './pages/applications.page.js';
import { 승인된앱화면 } from './pages/authorized-apps.page.js';
import { 앱승인화면 } from './pages/oauth-authorize.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ACCOUNT-027',
  name: '승인 화면 [거부] 선택 시 앱이 승인되지 않고 승인된 애플리케이션 목록에 표시되지 않는다',
  precondition: ['신규 가입 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 웹 = new 계정확인웹화면(page);
  const 승인 = new 앱승인화면(page);
  const 목록 = new 승인된앱화면(page);
  const 앱이름 = 'MDW-FN-ACCOUNT-027 앱';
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

  await test.step('만든 앱의 승인 주소 진입', async () => {
    await 승인.열기(키);
    await verify('[거부] 버튼이 노출된다', await 승인.거부.isVisible(), true, { blocker: true });
  });

  await test.step('승인 화면 [거부] 선택', async () => {
    await 승인.거부누르기();
    await 목록.열기();
    await verify('앱이 승인되지 않고 승인된 애플리케이션 목록에 표시되지 않는다', await 목록.앱이름(앱이름).isVisible(), false);
  });
});
