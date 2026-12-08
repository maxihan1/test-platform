import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 이메일에만숫자든계정 } from './helpers/ops-query.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 유저화면 } from './pages/users.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-USER-013',
  name: '유저 · 제재 검색 칸에 그 숫자 입력 시 이메일에만 그 숫자가 든 계정 줄이 표시되지 않는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['이메일에만 숫자가 든 계정 있음'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 유저화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  let 찾은 = { 아이디: '', 숫자: '' };
  await test.step('이메일에만 숫자가 든 계정 조회 후 유저 · 제재 화면 진입', async () => {
    const 결과 = await 이메일에만숫자든계정(page);
    찾은 = { 아이디: 결과.계정.userName, 숫자: 결과.숫자 };
    await 화면.열기();
    await verify('유저 표가 노출된다', await 화면.유저표.isVisible(), true, { blocker: true });
  });
  await test.step('유저 · 제재 검색 칸에 그 숫자 입력', async () => {
    await 화면.검색(찾은.숫자);
    await verify('이메일에만 그 숫자가 든 계정 줄이 표시되지 않는다', await 화면.줄(찾은.아이디).isVisible(), false);
  });
});
