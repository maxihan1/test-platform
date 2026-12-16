import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 대시보드화면 } from './pages/dashboard.page.js';
import { 로그인화면 } from './pages/login.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-LOGIN-001',
  name: '로그인 상태에서 /login 주소 진입 시 로그인 화면이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 로그인화면(page);
  const 대시보드 = new 대시보드화면(page);
  await test.step('로그인 화면에서 운영자 로그인', async () => {
    await 화면.로그인하고떠날때까지(params.loginId ?? '', params.password ?? '');
    await 대시보드.그려질때까지();
    await verify('[대시보드] 제목이 노출된다', await 대시보드.제목.isVisible(), true, { blocker: true });
  });
  await test.step('/login 주소 진입', async () => {
    await verify('로그인 화면이 노출된다', await 화면.열고뜨나(), true);
  });
});
