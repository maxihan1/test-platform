import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내번호 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 알림화면 } from './pages/notifications.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-NOTI-011',
  name: '[알림] 화면 진입 시 "아무것도 놓치지 마세요"가 노출되지 않는다',
  precondition: ['브라우저 알림 권한을 허용한 일반 회원 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 알림 = new 알림화면(page);

  await test.step('일반 회원 로그인 후 브라우저 알림 권한 허용', async () => {
    await page.context().grantPermissions(['notifications']);
    await 로그인하기(page, params.userId, params.userPassword);
    await verify('로그인 계정 번호가 확인된다', (await 내번호(page)).length > 0, true, { blocker: true });
  });

  await test.step('[알림] 화면 진입', async () => {
    await 알림.열기();
    await verify('"아무것도 놓치지 마세요"가 노출되지 않는다', await 알림.권한배너.isVisible(), false);
  });
});
