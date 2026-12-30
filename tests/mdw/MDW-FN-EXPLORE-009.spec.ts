import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 넓은화면 } from './helpers/page-setup.helper.js';
import { 내번호 } from './helpers/api.helper.js';
import { 응답바꾸기 } from './helpers/mock.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 홈화면 } from './pages/home.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-EXPLORE-009',
  name: '[홈] 화면 진입 시 "지금 유행 중" 해시태그 상자가 노출되지 않는다',
  precondition: ['유행 해시태그가 없는 일반 회원 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 홈 = new 홈화면(page);
  let 풀기: (() => Promise<void>) | undefined;

  try {
    await test.step('일반 회원 로그인 후 유행 해시태그 0건 응답 모킹', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      풀기 = await 응답바꾸기(page, (주소) => 주소.pathname === '/api/v1/trends/tags', { json: [] });
      await verify('로그인 계정 번호가 확인된다', (await 내번호(page)).length > 0, true, { blocker: true });
    });

    await test.step('[홈] 화면 진입', async () => {
      await 넓은화면(page);
      await 홈.열고유행응답기다리기();
      await verify('"지금 유행 중" 해시태그 상자가 노출되지 않는다', await 홈.유행상자.isVisible(), false);
    });
  } finally {
    if (풀기) await 풀기();
  }
});
