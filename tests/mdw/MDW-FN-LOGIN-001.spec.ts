import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';
import { 환경설정화면 } from './pages/preferences.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-LOGIN-001',
  name: '주소창에 /settings/preferences 입력 후 이동 시 로그인 화면으로 이동하지 않고 [환경설정] 화면이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 웹 = new 계정확인웹화면(page);
  const 화면 = new 환경설정화면(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 웹.홈열기();
    await verify('작성 상자가 노출된다', await 웹.작성.입력칸.isVisible(), true, { blocker: true });
  });

  await test.step('주소창에 /settings/preferences 입력 후 이동', async () => {
    await 화면.주소로열기();
    const 떴다 = await 화면.저장들.first().waitFor({ timeout: 10_000 }).then(() => true, () => false);
    const 안감 = await verify('로그인 화면으로 이동하지 않는다', 화면.경로().startsWith('/auth/sign_in'), false);
    const 노출 = await verify('[환경설정] 화면이 노출된다', 떴다, true);
    await verify('로그인 화면으로 이동하지 않고 [환경설정] 화면이 노출된다', 안감 && 노출, true);
  });
});
