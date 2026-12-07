import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내번호 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 알림화면 } from './pages/notifications.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-NOTI-001',
  name: '목록 위에 [걸러진 알림] 배너와 빠른 필터 [모두] · [멘션]이 노출된다',
  precondition: ['걸러진 알림이 있는 일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 알림 = new 알림화면(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await verify('로그인 계정 번호가 확인된다', (await 내번호(page)).length > 0, true, { blocker: true });
  });

  await test.step('[알림] 화면 진입', async () => {
    const 정책 = page.waitForResponse((r) => r.request().method() === 'GET' && new URL(r.url()).pathname === '/api/v2/notifications/policy');
    await 알림.열기();
    await 정책;
    const 배너 = await verify('목록 위에 [걸러진 알림] 배너가 노출된다', await 나타났나(알림.걸러진배너), true);
    const 모두 = await verify('빠른 필터 [모두]가 노출된다', await 알림.빠른필터('모두').isVisible(), true);
    const 멘션 = await verify('빠른 필터 [멘션]이 노출된다', await 알림.빠른필터('멘션').isVisible(), true);
    await verify('목록 위에 [걸러진 알림] 배너와 빠른 필터 [모두] · [멘션]이 노출된다', 배너 && 모두 && 멘션, true);
  });
});
