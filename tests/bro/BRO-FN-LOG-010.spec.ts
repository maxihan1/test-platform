import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 기록화면 } from './pages/logs.page.js';
import { 로그인화면 } from './pages/login.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-LOG-010',
  name: '로그인 화면 운영자로 로그인 후 기록 화면 진입 시 맨 위 줄이 메뉴 "로그인" · 작업 "LOGIN" · 대상 운영자 아이디 · 내용 빈 칸으로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['로그인 화면'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

test(spec, async ({ page, params }) => {
  const 화면 = new 기록화면(page);
  const 로그인 = new 로그인화면(page);
  const 아이디 = params.loginId ?? '';
  await test.step('로그인 화면 진입', async () => {
    await page.context().clearCookies();
    await 로그인.열기();
    await verify('[로그인] 버튼이 노출된다', await 로그인.로그인버튼.isVisible(), true, { blocker: true });
  });
  await test.step('운영자로 로그인 후 기록 화면 진입', async () => {
    await 로그인.입력(아이디, params.password ?? '');
    await 로그인.로그인누르기();
    await 화면.머리.로그아웃버튼.waitFor();
    await 화면.조건열기({ f: 'AUTH' });
    const 맨위 = await 화면.맨위줄();
    const 메뉴 = await verify('맨 위 줄 메뉴가 "로그인"로 표시된다', 맨위['메뉴'] ?? '', '로그인');
    const 작업 = await verify('맨 위 줄 작업이 "LOGIN"로 표시된다', 맨위['작업'] ?? '', 'LOGIN');
    const 대상 = await verify('맨 위 줄 대상이 운영자 아이디로 표시된다', 맨위['대상'] ?? '', 아이디);
    const 내용 = await verify('맨 위 줄 내용이 빈 칸로 표시된다', 맨위['내용'] ?? '', '');
    await verify('맨 위 줄이 메뉴 "로그인" · 작업 "LOGIN" · 대상 운영자 아이디 · 내용 빈 칸으로 표시된다', 메뉴 && 작업 && 대상 && 내용, true);
  });
});
