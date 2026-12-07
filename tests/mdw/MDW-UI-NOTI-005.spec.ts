import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 걸러진알림화면 } from './pages/notification-requests.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-NOTI-005',
  name: '"2 개의 요청 수락하기" 확인 창이 노출된다',
  precondition: ['걸러진 알림이 2건인 일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 요청 = new 걸러진알림화면(page);

  await test.step('일반 회원 로그인 후 [걸러진 알림] 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 요청.열기();
    await 요청.요청그려질때까지('spam_shop');
    await verify('걸러진 알림이 2건 표시된다', await 요청.요청들.count(), 2, { blocker: true });
  });

  await test.step('걸러진 알림 [편집]에서 2건 선택 후 [수락] 선택', async () => {
    await 요청.편집선택();
    await 요청.요청선택('spam_shop');
    await 요청.요청선택('promo_lee');
    await 요청.선택한요청메뉴선택(/개의 요청 수락하기/);
    const 떴다 = await 요청.확인창.글('2 개의 요청 수락하기').waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('"2 개의 요청 수락하기" 확인 창이 노출된다', 떴다, true);
    if (떴다) await 요청.확인창.버튼('취소').click();
  });
});
