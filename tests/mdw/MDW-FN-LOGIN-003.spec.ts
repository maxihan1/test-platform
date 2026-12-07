import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';
import { 로그인화면 } from './pages/sign-in.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-LOGIN-003',
  name: '[로그인] 화면 맞는 이메일과 암호로 [로그인] 버튼 선택 시 /home 화면으로 이동한다',
  precondition: ['비로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 로그인화면(page);
  const 웹 = new 계정확인웹화면(page);

  await test.step('[로그인] 화면 진입', async () => {
    await 한국어화면(page);
    await 화면.열기();
    await verify('[로그인] 화면이 노출된다', await 화면.로그인.isVisible(), true, { blocker: true });
  });

  await test.step('맞는 이메일과 암호로 [로그인] 버튼 선택', async () => {
    await 화면.로그인하고결과기다리기(params.userId, params.userPassword);
    await 웹.메뉴.그려질때까지();
    await verify('/home 화면으로 이동한다', 화면.경로(), '/home');
  });
});
