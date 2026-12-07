import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인화면 } from './pages/login.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-COMMON-008',
  name: '/login?next=%2F%2Fexample.com 로그인 화면 맞는 운영자 아이디 · 비밀번호 입력 후 [로그인] 선택 시 / 대시보드 화면으로 이동한다',
  platforms: ['desktop', 'mobile'],
  precondition: ['/login?next=%2F%2Fexample.com 로그인 화면'],
  techniques: ['동등 분할'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 로그인화면(page);
  await test.step('/login?next=%2F%2Fexample.com 로그인 화면 진입', async () => {
    await 화면.로그아웃상태로열기('//example.com');
    await verify('[아이디] 입력칸이 노출된다', await 화면.아이디칸.isVisible(), true, { blocker: true });
  });
  await test.step('맞는 운영자 아이디 · 비밀번호 입력 후 [로그인] 선택', async () => {
    await 화면.입력(params.loginId ?? '', params.password ?? '');
    await 화면.로그인누르기();
    await verify('/ 대시보드 화면으로 이동한다', await 화면.떠난주소(), '/');
  });
});
