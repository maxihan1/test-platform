import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';
import { 자동삭제화면 } from './pages/statuses-cleanup.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-CLEANUP-001',
  name: '좋아요 유지 숫자 칸 비우고 저장 시 "정상적으로 변경되었습니다!" 문구가 노출된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 웹 = new 계정확인웹화면(page);
  const 화면 = new 자동삭제화면(page);

  await test.step('신규 가입 계정으로 로그인', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await verify('신규 가입 계정으로 로그인된다', 웹.경로().startsWith('/auth/'), false, { blocker: true });
  });

  await test.step('/statuses_cleanup 화면 진입', async () => {
    await 화면.열기();
    await verify('[게시물 자동 삭제] 화면이 노출된다', await 화면.사용.isVisible(), true, { blocker: true });
  });

  await test.step('좋아요 유지 숫자 칸 비우고 저장', async () => {
    await 화면.좋아요유지비우고저장();
    await verify('"정상적으로 변경되었습니다!" 문구가 노출된다', await 화면.알림('정상적으로 변경되었습니다!').isVisible(), true);
  });
});
