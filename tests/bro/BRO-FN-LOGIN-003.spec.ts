import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 요청모으기 } from './helpers/data.helper.js';
import { 로그인화면 } from './pages/login.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-LOGIN-003',
  name: '로그인 화면 아이디 비움 · 비밀번호 입력 후 [로그인] 선택 시 "아이디와 비밀번호를 입력하세요" 문구가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['로그인 화면'],
  techniques: ['동등 분할'],
  params: z.object({
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 로그인화면(page);
  await test.step('로그인 화면 진입', async () => {
    await 화면.로그아웃상태로열기();
    await verify('[아이디] 입력칸이 노출된다', await 화면.아이디칸.isVisible(), true, { blocker: true });
  });
  await test.step('아이디 비움 · 비밀번호 입력 후 [로그인] 선택', async () => {
    await 화면.입력('', params.password ?? '');
    const 로그인요청 = 요청모으기(page, 'POST', /^\/api\/login$/);
    await 화면.로그인누르기();
    const 문구 = await 화면.오류뜨나('아이디와 비밀번호를 입력하세요');
    await verify('서버에 로그인 요청을 보내지 않는다', 로그인요청.수(), 0);
    await verify('"아이디와 비밀번호를 입력하세요" 문구가 노출된다', 문구, true);
  });
});
