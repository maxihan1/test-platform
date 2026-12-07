import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 기록화면 } from './pages/logs.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-COMMON-011',
  name: '기록 화면 진입 시 운영자 작업 표가 50건 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({
    줄수: z.number().describe('한 쪽 줄 수').default(50),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 기록화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('기록 화면 진입', async () => {
    await 화면.열기();
    await verify('[총 N건]이 50건보다 많게 표시된다', Number((await 화면.총건수.innerText()).replace(/[^\d]/g, '')) > 50, true, { blocker: true });
    await verify('운영자 작업 표가 50건 표시된다', (await 화면.표읽기()).length, expected.줄수);
  });
});
