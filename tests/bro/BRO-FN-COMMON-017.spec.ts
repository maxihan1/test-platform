import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 기록화면 } from './pages/logs.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-COMMON-017',
  name: '기록 화면 진입 시 [시각] 칸이 "YYYY-MM-DD HH:MM" 형식으로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

test(spec, async ({ page, params }) => {
  const 화면 = new 기록화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('기록 화면 진입', async () => {
    await 화면.열기();
    const 시각들 = await 화면.열글('시각');
    await verify('운영자 작업 표에 줄이 표시된다', 시각들.length > 0, true, { blocker: true });
    await verify('[시각] 칸이 "YYYY-MM-DD HH:MM" 형식으로 표시된다', 시각들.filter((t) => !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(t)).join(', '), '');
  });
});
