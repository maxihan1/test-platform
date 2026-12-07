import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내번호 } from './helpers/api.helper.js';
import { 알림권한모름 } from './helpers/mock.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 알림화면 } from './pages/notifications.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-NOTI-010',
  name: '[알림] 화면 진입 시 "아무것도 놓치지 마세요"와 [데스크탑 알림 활성화]가 노출된다',
  precondition: ['브라우저 알림 권한이 정해지지 않은 일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 알림 = new 알림화면(page);

  await test.step('일반 회원 로그인 후 브라우저 알림 권한 미정 상태', async () => {
    await 알림권한모름(page);
    await 로그인하기(page, params.userId, params.userPassword);
    await verify('로그인 계정 번호가 확인된다', (await 내번호(page)).length > 0, true, { blocker: true });
  });

  await test.step('[알림] 화면 진입', async () => {
    await 알림.열기();
    const 배너있음 = await 알림.권한배너.waitFor({ timeout: 10_000 }).then(() => true, () => false);
    const 배너 = await verify('"아무것도 놓치지 마세요"가 노출된다', 배너있음, true);
    const 버튼 = await verify('[데스크탑 알림 활성화]가 노출된다', await 알림.데스크탑알림활성화.isVisible(), true);
    await verify('"아무것도 놓치지 마세요"와 [데스크탑 알림 활성화]가 노출된다', 배너 && 버튼, true);
  });
});
