import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 기록화면 } from './pages/logs.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-LOG-006',
  name: '기록 화면 운영자 작업 [종류]에서 [공지] 선택 시 표 [메뉴] 칸이 모두 "공지"로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({
    메뉴: z.string().describe('표 메뉴 칸').default('공지'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 기록화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('기록 화면 진입', async () => {
    await 화면.열기();
    await verify('기록 화면 [총 N건]이 노출된다', await 화면.총건수.isVisible(), true, { blocker: true });
  });
  await test.step('운영자 작업 [종류]에서 [공지] 선택', async () => {
    await 화면.종류선택('공지');
    await verify('표 [메뉴] 칸이 모두 "공지"로 표시된다', [...new Set(await 화면.열글('메뉴'))].join(', '), expected.메뉴);
  });
});
