import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';
import { 내앱화면 } from './pages/applications.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ACCOUNT-030',
  name: '[새로운 애플리케이션] 폼 제출 시 앱 상세에 "클라이언트 키" · "클라이언트 비밀키" · "액세스 토큰"과 [토큰 재생성]이 노출된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 웹 = new 계정확인웹화면(page);
  const 앱 = new 내앱화면(page);

  await test.step('신규 가입 계정으로 로그인', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await verify('신규 가입 계정으로 로그인된다', 웹.경로().startsWith('/auth/'), false, { blocker: true });
  });

  await test.step('[새로운 애플리케이션] 폼 제출', async () => {
    await 앱.만들고상세열기('MDW-FN-ACCOUNT-030 앱');
    const 키 = await verify('"클라이언트 키"가 노출된다', await 앱.클라이언트키.isVisible(), true);
    const 비밀키 = await verify('"클라이언트 비밀키"가 노출된다', await 앱.클라이언트비밀키.isVisible(), true);
    const 토큰 = await verify('"액세스 토큰"이 노출된다', await 앱.액세스토큰.isVisible(), true);
    const 재생성 = await verify('[토큰 재생성]이 노출된다', await 앱.토큰재생성.isVisible(), true);
    await verify('앱 상세에 "클라이언트 키" · "클라이언트 비밀키" · "액세스 토큰"과 [토큰 재생성]이 노출된다', 키 && 비밀키 && 토큰 && 재생성, true);
  });
});
