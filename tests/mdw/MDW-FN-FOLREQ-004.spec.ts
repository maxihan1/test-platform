import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 관계바꾸기, 프로필값바꾸기 } from './helpers/profile-data.helper.js';
import { 사라졌나 } from './helpers/wait.helper.js';
import { 팔로우요청화면 } from './pages/follow-requests.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-FOLREQ-004',
  name: '두 번째 사용자 요청 [거부] 선택 시 [팔로우 요청] 목록에 두 번째 사용자가 표시되지 않는다',
  precondition: ['두 번째 사용자의 팔로우 요청을 받은 잠긴 신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 요청 = new 팔로우요청화면(page);

  await test.step('잠근 신규 가입 계정에 두 번째 사용자가 팔로우 요청 후 [팔로우 요청] 화면 진입', async () => {
    const 사용자명 = (await 신규계정로그인(page, params.adminId, params.adminPassword)).사용자명;
    await 프로필값바꾸기(page, { locked: true });
    const 둘째 = await 다른계정새창(page, params.user2Id, params.user2Password, true);
    try {
      await 관계바꾸기(둘째, 사용자명, 'follow');
    } finally {
      await 둘째.context().close();
    }
    await 요청.열기();
    await verify('두 번째 사용자 팔로우 요청이 노출된다', await 요청.요청('qa_user2').isVisible(), true, { blocker: true });
  });

  await test.step('두 번째 사용자 요청 [거부] 선택', async () => {
    await 요청.요청처리('qa_user2', '거부');
    await verify('[팔로우 요청] 목록에 두 번째 사용자가 표시되지 않는다', await 사라졌나(요청.요청('qa_user2')), true);
  });
});
