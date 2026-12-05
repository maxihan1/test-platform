import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 알림화면 } from './pages/notifications.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-NAV-012',
  name: '/notifications 화면으로 이동한다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 홈 = new 홈화면(page);
  const 알림 = new 알림화면(page);
  await test.step('일반 회원 로그인 후 [홈] 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 홈.열기();
    await verify('[홈] 화면 제목이 노출된다', await 홈.제목.isVisible(), true, { blocker: true });
  });

  await test.step('오른쪽 메뉴 [알림] 선택', async () => {
    await 홈.메뉴선택('알림');
    await 알림.제목.waitFor();
    await verify('/notifications 화면으로 이동한다', 홈.주소경로(), '/notifications');
  });
});
