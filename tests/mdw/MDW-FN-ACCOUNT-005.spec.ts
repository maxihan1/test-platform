import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 관리자계정되돌리기, 관리자계정조치 } from './helpers/account-admin.helper.js';
import { 화면으로로그인 } from './helpers/login.helper.js';
import { 계정설정화면 } from './pages/account-edit.page.js';
import { 환경설정화면 } from './pages/preferences.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ACCOUNT-005',
  name: '/settings/preferences 주소 진입 시 /auth/edit 계정 설정 화면으로 이동한다',
  precondition: ['관리자가 동결한 두 번째 사용자 로그인 상태'],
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
  let 조치함 = false;

  try {
    await test.step('관리자가 두 번째 사용자 계정 동결', async () => {
      await 관리자계정조치(page, params.adminId, params.adminPassword, 사용자명, 'disable');
      조치함 = true;
    });

    await test.step('두 번째 사용자 로그인', async () => {
      await 화면으로로그인(page, params.user2Id, params.user2Password);
      await verify('로그인 화면을 벗어난다', 화면.경로().startsWith('/auth/sign_in'), false, { blocker: true });
    });

    await test.step('/settings/preferences 주소 진입', async () => {
      await new 환경설정화면(page).주소로열기();
      const 떴다 = await 화면.제목.waitFor({ timeout: 10_000 }).then(() => true, () => false);
      await verify('/auth/edit 계정 설정 화면으로 이동한다', 떴다 && 화면.경로() === '/auth/edit', true);
    });
  } finally {
    if (조치함) await 관리자계정되돌리기(page, params.adminId, params.adminPassword, 사용자명);
  }
});
