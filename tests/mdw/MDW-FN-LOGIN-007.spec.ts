import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 관리자계정되돌리기, 관리자계정조치 } from './helpers/account-admin.helper.js';
import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 계정설정화면 } from './pages/account-edit.page.js';
import { 로그인화면 } from './pages/sign-in.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-LOGIN-007',
  name: '[로그인] 화면 동결된 두 번째 사용자로 로그인 시 /auth/edit 화면으로 이동하고 계정 상태 안내가 노출된다',
  precondition: ['관리자가 동결한 두 번째 사용자 계정'],
  params: z.object({
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 로그인화면(page);
  const 계정 = new 계정설정화면(page);
  const 사용자명 = (params.user2Id ?? '').split('@')[0] ?? '';
  let 조치함 = false;

  try {
    await test.step('관리자가 두 번째 사용자 계정 동결', async () => {
      await 관리자계정조치(page, params.adminId, params.adminPassword, 사용자명, 'disable');
      조치함 = true;
    });

    await test.step('[로그인] 화면 진입', async () => {
      await 한국어화면(page);
      await 화면.열기();
      await verify('[로그인] 화면이 노출된다', await 화면.로그인.isVisible(), true, { blocker: true });
    });

    await test.step('두 번째 사용자로 로그인', async () => {
      await 화면.로그인하고결과기다리기(params.user2Id, params.user2Password);
      const 떴다 = await 계정.제목.waitFor({ timeout: 10_000 }).then(() => true, () => false);
      const 이동 = await verify('/auth/edit 화면으로 이동한다', 떴다 && 계정.경로() === '/auth/edit', true);
      const 안내 = await verify('계정 상태 안내가 노출된다', await 계정.계정상태().isVisible(), true);
      await verify('/auth/edit 화면으로 이동하고 계정 상태 안내가 노출된다', 이동 && 안내, true);
    });
  } finally {
    if (조치함) await 관리자계정되돌리기(page, params.adminId, params.adminPassword, 사용자명);
  }
});
