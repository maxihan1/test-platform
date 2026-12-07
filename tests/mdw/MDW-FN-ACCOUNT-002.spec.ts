import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 관리자계정조치 } from './helpers/account-admin.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 계정설정화면 } from './pages/account-edit.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ACCOUNT-002',
  name: '계정 설정 진입 시 [내 계정에 대한 과거 중재 기록 보기]가 노출된다',
  precondition: ['관리자가 경고한 두 번째 사용자 로그인 상태'],
  params: z.object({
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 계정설정화면(page);
  const 사용자명 = (params.user2Id ?? '').split('@')[0] ?? '';

  await test.step('관리자가 두 번째 사용자에게 경고', async () => {
    await 관리자계정조치(page, params.adminId, params.adminPassword, 사용자명, 'none');
  });

  await test.step('두 번째 사용자 로그인', async () => {
    await 로그인하기(page, params.user2Id, params.user2Password);
  });

  await test.step('계정 설정 진입', async () => {
    await 화면.열기();
    await verify('[내 계정에 대한 과거 중재 기록 보기]가 노출된다', await 화면.중재기록.isVisible(), true);
  });
});
