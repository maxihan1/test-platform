import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 계정번호 } from './helpers/ops-api.helper.js';
import { 유저화면 } from './pages/users.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-USER-011',
  name: '유저 · 제재 검색 칸에 qa_player2 의 계정 번호 입력 시 그 계정 번호의 줄이 표시된다',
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
  let 계정 = 0;
  await test.step('유저 · 제재 화면 진입', async () => {
    계정 = await 계정번호(page, 'qa_player2');
    await 화면.열기();
    await verify('유저 표가 노출된다', await 화면.유저표.isVisible(), true, { blocker: true });
  });
  await test.step('유저 · 제재 검색 칸에 qa_player2 의 계정 번호 입력', async () => {
    await 화면.검색(String(계정));
    await 화면.보일때까지넘기기(화면.줄('qa_player2'));
    await verify('그 계정 번호의 줄이 표시된다', (await 화면.유저열글들('번호')).includes(String(계정)), true);
  });
});
