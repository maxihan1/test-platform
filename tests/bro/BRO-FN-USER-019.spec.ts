import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 요약숫자 } from './helpers/ops-api.helper.js';
import { 유저화면 } from './pages/users.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-USER-019',
  name: '유저 · 제재 검색 칸 비움 시 [총 N명]이 전체 계정 수로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['q 값 있는 검색'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 유저화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  let 전체 = 0;
  await test.step('유저 · 제재 화면에서 "qa_player2" 검색', async () => {
    전체 = (await 요약숫자(page)).users;
    await 화면.열기({ q: 'qa_player2' });
    await verify('검색 칸에 "qa_player2"가 표시된다', await 화면.검색칸.inputValue(), 'qa_player2', { blocker: true });
  });
  await test.step('유저 · 제재 검색 칸 비움', async () => {
    await 화면.검색('');
    await verify('[총 N명]이 전체 계정 수로 표시된다', Number((await 화면.총인원.innerText()).replace(/\D/g, '')), 전체);
  });
});
