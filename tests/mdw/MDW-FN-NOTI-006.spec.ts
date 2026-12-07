import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 걸러진알림화면 } from './pages/notification-requests.page.js';
import { 알림화면 } from './pages/notifications.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-NOTI-006',
  name: '[걸러진 알림] 배너 선택 후 filt_hong 요청 [수락] 선택 시 걸러진 알림 목록에서 filt_hong 요청이 표시되지 않는다',
  precondition: ['filt_hong 걸러진 알림 요청이 있는 일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 알림 = new 알림화면(page);
  const 요청 = new 걸러진알림화면(page);

  await test.step('일반 회원 로그인 후 [알림] 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 알림.열기();
    await verify('[걸러진 알림] 배너가 노출된다', await 알림.걸러진배너.isVisible(), true, { blocker: true });
  });

  await test.step('[걸러진 알림] 배너 선택 후 filt_hong 요청 [수락] 선택', async () => {
    await 알림.걸러진배너선택();
    const 있음 = await 요청.요청('filt_hong').waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('걸러진 알림 목록에 filt_hong 요청이 노출된다', 있음, true, { blocker: true });
    await 요청.요청메뉴선택('filt_hong', '수락');
    const 사라짐 = await 요청.요청('filt_hong').waitFor({ state: 'detached', timeout: 10_000 }).then(() => true, () => false);
    await verify('걸러진 알림 목록에서 filt_hong 요청이 표시되지 않는다', 사라짐, true);
  });
});
