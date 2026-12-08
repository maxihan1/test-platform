import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 대시보드화면 } from './pages/dashboard.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-COMMON-002',
  name: '없는 주소 /zzzz 진입 시 응답 상태가 404 로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 대시보드화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('대시보드 화면 진입', async () => {
    await 화면.열기();
    await verify('[대시보드] 제목이 노출된다', await 화면.제목.isVisible(), true, { blocker: true });
  });
  await test.step('없는 주소 /zzzz 진입', async () => {
    const 응답 = await page.request.get('/zzzz', { maxRedirects: 0 });
    await verify('응답 상태가 404 로 표시된다', 응답.status(), 404);
  });
});
