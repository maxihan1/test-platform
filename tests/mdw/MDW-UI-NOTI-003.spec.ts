import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 알림화면 } from './pages/notifications.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-NOTI-003',
  name: '"알림을 모두 지울까요?" 확인 창이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 알림 = new 알림화면(page);

  await test.step('일반 회원 로그인 후 [알림] 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 알림.열기();
    await verify('[알림] 머리말 설정 버튼이 노출된다', await 알림.설정버튼.isVisible(), true, { blocker: true });
  });

  await test.step('알림 설정 [알림 비우기] 선택', async () => {
    await 알림.설정열기();
    await 알림.알림비우기선택();
    const 떴다 = await 알림.확인창.글('알림을 모두 지울까요?').waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('"알림을 모두 지울까요?" 확인 창이 노출된다', 떴다, true);
    if (떴다) await 알림.확인창.버튼('취소').click();
  });
});
