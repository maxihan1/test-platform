import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정목록화면 } from './pages/accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACCT-002',
  name: '"/admin/accounts?origin=local" 주소 진입 시 사용자 관리 권한 없는 계정에게 403 화면이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['사용자 관리 없이 대시보드 보기만 가진 역할 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    dashId: z.string().describe('대시보드 보기만 가진 역할 계정 아이디').optional().meta({ secret: true, account: '사용자 관리 없이 대시보드 보기만 가진 역할' }),
    dashPassword: z.string().describe('대시보드 보기만 가진 역할 계정 비밀번호').optional().meta({ secret: true, account: '사용자 관리 없이 대시보드 보기만 가진 역할' }),
  }),
  expected: z.object({
    응답코드: z.number().describe('권한 없는 계정이 받는 응답 코드').default(403),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 계정목록화면(page);

  await test.step('"/admin/accounts?origin=local" 주소 진입', async () => {
    await 로그인하기(page, params.dashId, params.dashPassword);
    const 상태 = await 화면.주소열기('?origin=local');
    await verify('사용자 관리 권한 없는 계정에게 403 화면이 노출된다', 상태, expected.응답코드);
  });
});
