import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 응답바꾸기 } from './helpers/mock.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 걸러진알림화면 } from './pages/notification-requests.page.js';
import { 알림화면 } from './pages/notifications.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-NOTI-001',
  name: '알림 설정에서 걸러진 알림 배너 최소화 시 [알림] 머리말에 걸러진 알림 아이콘이 표시된다',
  precondition: ['걸러진 알림이 있는 일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 요청 = new 걸러진알림화면(page);
  const 알림 = new 알림화면(page);
  let 풀기: (() => Promise<void>) | undefined;

  try {
    await test.step('일반 회원 로그인 후 [걸러진 알림] 화면 진입', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      풀기 = await 응답바꾸기(page, (주소, 메서드) => 메서드 === 'PUT' && 주소.pathname === '/api/web/settings', { json: {} });
      await 요청.열기();
      await verify('[걸러진 알림] 화면 제목이 노출된다', await 요청.제목.isVisible(), true, { blocker: true });
    });

    await test.step('알림 설정에서 걸러진 알림 배너 최소화', async () => {
      await 요청.설정열기();
      await 요청.배너최소화켜기();
      await 알림.메뉴.메뉴('알림').click();
      await 알림.제목.waitFor();
      const 떴다 = await 알림.걸러진아이콘.waitFor({ timeout: 10_000 }).then(() => true, () => false);
      await verify('[알림] 머리말에 걸러진 알림 아이콘이 표시된다', 떴다, true);
    });
  } finally {
    if (풀기) await 풀기();
  }
});
