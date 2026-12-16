import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인화면 } from './pages/login.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-LOGIN-007',
  name: '로그인 화면 맞는 아이디 · 틀린 비밀번호 입력 후 [로그인] 선택 시 "아이디 또는 비밀번호가 맞지 않습니다" 문구가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['로그인 화면'],
  techniques: ['동등 분할'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    틀린비밀번호: z.string().describe('틀린 비밀번호 — 운영자 비밀번호와 다른 글자').default('qa-wrong-0000'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 로그인화면(page);
  await test.step('로그인 화면 진입', async () => {
    await 화면.로그아웃상태로열기();
    await verify('[아이디] 입력칸이 노출된다', await 화면.아이디칸.isVisible(), true, { blocker: true });
  });
  await test.step('맞는 아이디 · 틀린 비밀번호 입력 후 [로그인] 선택', async () => {
    await 화면.입력(params.loginId ?? '', params.틀린비밀번호);
    await 화면.로그인누르기();
    await verify('"아이디 또는 비밀번호가 맞지 않습니다" 문구가 노출된다', await 화면.오류뜨나('아이디 또는 비밀번호가 맞지 않습니다'), true);
  });
});
