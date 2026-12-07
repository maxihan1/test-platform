import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { type 다른계정글, 다른계정글올리기, 다른계정정리 } from './helpers/post-data.helper.js';
import { 개인멘션거르기 } from './helpers/settings-data.helper.js';
import { 신규계정로그인 } from './helpers/account.helper.js';
import { 걸러진알림화면 } from './pages/notification-requests.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-DM-005',
  name: '두 번째 사용자가 그 계정에 개인 멘션 시 개인 멘션이 걸러진 알림 목록에 표시된다',
  precondition: ['청하지 않은 개인 멘션 조건을 필터로 둔 신규 가입 계정'],
  params: z.object({
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 걸러진알림화면(page);
  let 남: 다른계정글 | undefined;

  try {
    await test.step('청하지 않은 개인 멘션을 거르는 신규 가입 계정 준비', async () => {
      const 계정 = await 신규계정로그인(page, params.adminId, params.adminPassword);
      await 개인멘션거르기(page);
      남 = await 다른계정글올리기(page, params.user2Id, params.user2Password, 'MDW-FN-DM-005', `@${계정.사용자명} MDW-FN-DM-005 청하지 않은 개인 멘션`, { visibility: 'direct' });
      await verify('두 번째 사용자 개인 멘션이 게시된다', 남.글.id !== '', true, { blocker: true });
    });

    await test.step('두 번째 사용자가 그 계정에 개인 멘션', async () => {
      await 화면.열기();
      const 보임 = await 화면.요청('qa_user2').waitFor({ timeout: 15_000 }).then(() => true, () => false);
      await verify('개인 멘션이 걸러진 알림 목록에 표시된다', 보임, true);
    });
  } finally {
    await 다른계정정리(남);
  }
});
