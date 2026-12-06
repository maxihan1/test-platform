import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 사이드킥화면 } from './pages/sidekiq-nav-perm.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ROLE-014',
  name: '"/sidekiq" 주소 진입 시 Admin 에게 Sidekiq 화면이 열리지 않는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Admin 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    adminId: z.string().describe('Admin 아이디').optional().meta({ secret: true, account: 'Admin' }),
    adminPassword: z.string().describe('Admin 비밀번호').optional().meta({ secret: true, account: 'Admin' }),
  }),
  expected: z.object({
  }),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 사이드킥화면(page);

  await test.step('"/sidekiq" 주소 진입', async () => {
    await 로그인하기(page, params.adminId, params.adminPassword);
    await 화면.열기();
    await verify('주소를 연 화면이 노출된다', await 화면.응답화면.isVisible(), true, { blocker: true });
    await verify('Admin 에게 Sidekiq 화면이 열리지 않는다', await 화면.사이드킥머리.isVisible(), false);
  });
});
