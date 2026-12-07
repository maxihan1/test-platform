import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 인증이력화면 } from './pages/login-activities.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ACCOUNT-014',
  name: '/settings/login_activities 진입 시 "성공한 로그인 시도" 줄이 표시된다',
  precondition: ['로그인 기록이 있는 일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 인증이력화면(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
  });

  await test.step('/settings/login_activities 진입', async () => {
    await 화면.열기();
    await verify('"성공한 로그인 시도" 줄이 표시된다', await 화면.줄('성공한 로그인 시도').isVisible(), true);
  });
});
