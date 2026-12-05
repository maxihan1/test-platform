import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정만들기 } from './helpers/account-admin.helper.js';
import { 화면으로로그인 } from './helpers/login.helper.js';
import { 계정설정화면 } from './pages/account-edit.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ACCOUNT-001',
  name: '계정 설정 진입 시 "계정이 완벽히 작동합니다." 문구가 노출된다',
  precondition: ['가입 승인 대기 계정'],
  held: '보류 — 가입 승인 대기 계정을 만들려면 서버 가입 방식을 변경해야 한다',
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 계정설정화면(page);

  await test.step('승인 대기 계정 로그인', async () => {
    const 계정 = await 신규계정만들기(page, params.adminId, params.adminPassword);
    await 화면으로로그인(page, 계정.이메일, 계정.암호);
  });

  await test.step('계정 설정 진입', async () => {
    await 화면.열기();
    await verify('"계정이 완벽히 작동합니다." 문구가 노출된다', await 화면.문구('계정이 완벽히 작동합니다.').isVisible(), true);
  });
});
