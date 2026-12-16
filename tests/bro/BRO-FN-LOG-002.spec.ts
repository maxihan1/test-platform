import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 기록화면 } from './pages/logs.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-LOG-002',
  name: '기록 화면 운영자 작업 표 2쪽에서 [아이템 흐름] 탭 선택 시 쪽 표시가 "1 / N"으로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 작업 표 2쪽'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({
    쪽: z.string().describe('쪽 표시').default('1 / N'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 기록화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('기록 화면 운영자 작업 표 2쪽 진입', async () => {
    await 화면.열기();
    await 화면.다음쪽();
    await verify('운영자 작업 표가 2쪽으로 표시된다', (await 화면.쪽글()).replace(/\d+$/, 'N'), '2 / N', { blocker: true });
  });
  await test.step('[아이템 흐름] 탭 선택', async () => {
    await 화면.탭선택('아이템 흐름');
    await verify('쪽 표시가 "1 / N"으로 표시된다', (await 화면.쪽글()).replace(/\d+$/, 'N'), expected.쪽);
  });
});
