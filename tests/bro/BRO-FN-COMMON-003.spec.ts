import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 유저화면 } from './pages/users.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-COMMON-003',
  name: '유저 · 제재 화면에서 "qa_player" 검색 후 새로 고침 시 검색 칸에 "qa_player"가 남고 주소에 ?q=qa_player 가 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 유저화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('유저 · 제재 화면 진입', async () => {
    await 화면.열기();
    await verify('유저 표가 노출된다', await 화면.유저표.isVisible(), true, { blocker: true });
  });
  await test.step('유저 · 제재 화면에서 "qa_player" 검색 후 새로 고침', async () => {
    await 화면.검색('qa_player');
    await 화면.다시불러오기();
    const 칸 = await verify('검색 칸에 "qa_player"가 남는다', await 화면.검색칸.inputValue(), 'qa_player');
    const 주소 = await verify('주소에 ?q=qa_player 가 남는다', 화면.주소글(), '/users?q=qa_player');
    await verify('검색 칸에 "qa_player"가 남고 주소에 ?q=qa_player 가 표시된다', 칸 && 주소, true);
  });
});
