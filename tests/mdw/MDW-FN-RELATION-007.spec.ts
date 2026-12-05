import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정번호 } from './helpers/api.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 걸러진알림화면 } from './pages/notification-requests.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-RELATION-007',
  name: '걸러진 알림 화면 진입 시 promo_lee 알림이 걸러진 알림 목록에 표시된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 걸러진 = new 걸러진알림화면(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await verify('promo_lee 계정이 있다', (await 계정번호(page, 'promo_lee')).length > 0, true, { blocker: true });
  });

  await test.step('걸러진 알림 화면 진입', async () => {
    await 걸러진.열기();
    await verify('promo_lee 알림이 걸러진 알림 목록에 표시된다', await 나타났나(걸러진.요청('promo_lee')), true);
  });
});
