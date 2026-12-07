import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인화면 } from './pages/login.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-COMMON-006',
  name: '로그인하지 않은 상태로 /users 주소 진입 시 /login?next=%2Fusers 주소로 이동한다',
  platforms: ['desktop', 'mobile'],
  precondition: ['로그인하지 않은 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 로그인화면(page);
  await test.step('/users 주소 진입', async () => {
    await verify('/login?next=%2Fusers 주소로 이동한다', await 화면.로그인없이주소열기('/users'), '/login?next=%2Fusers');
  });
});
