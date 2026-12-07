import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내번호 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 넓은화면 } from './helpers/page-setup.helper.js';
import { 홈화면 } from './pages/home.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-NAV-010',
  name: '왼쪽 열에 게시물 작성 상자가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 홈 = new 홈화면(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await verify('로그인 계정 번호가 확인된다', (await 내번호(page)).length > 0, true, { blocker: true });
  });

  await test.step('넓은 화면으로 [홈] 화면 진입', async () => {
    await 넓은화면(page);
    await 홈.열기();
    await verify('왼쪽 열에 게시물 작성 상자가 노출된다', await 홈.작성.입력칸.isVisible(), true);
  });
});
