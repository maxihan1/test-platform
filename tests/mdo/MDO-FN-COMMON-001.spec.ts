import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정목록화면 } from './pages/accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-COMMON-001',
  name: '"/admin/accounts" 주소 진입 시 권한 없는 사용자에게 403 화면이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['역할 없는 사용자 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    userId: z.string().describe('역할 없는 사용자 아이디').optional().meta({ secret: true, account: '사용자' }),
    userPassword: z.string().describe('역할 없는 사용자 비밀번호').optional().meta({ secret: true, account: '사용자' }),
  }),
  expected: z.object({
    응답코드: z.number().describe('권한 없는 계정이 받는 응답 코드').default(403),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 계정목록화면(page);

  await test.step('"/admin/accounts" 주소 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    const 상태 = await 화면.주소열기();
    await verify('권한 없는 사용자에게 403 화면이 노출된다', 상태, expected.응답코드);
  });
});
