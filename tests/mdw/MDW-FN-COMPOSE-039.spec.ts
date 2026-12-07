import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COMPOSE-039',
  name: '본문에 30자 넘는 https:// 주소 하나 입력 시 남은 글자 수가 "477"로 표시된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    주소: z.string().regex(/^https:\/\/\S{23,}$/).describe('입력할 주소 — https:// 로 시작하고 공백 없는 30자 넘는 주소').default('https://example.com/mastodon/compose-length-check'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 작성화면(page);

  await test.step('일반 회원 로그인 후 [홈] 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 화면.열기();
    await verify('작성 상자가 노출된다', await 화면.본문입력칸.isVisible(), true, { blocker: true });
  });

  await test.step('본문에 30자 넘는 https:// 주소 하나 입력', async () => {
    await 화면.쓰기(params.주소);
    await 화면.남은글자수기다리기('\\d+');
    await verify('남은 글자 수가 "477"로 표시된다', await 화면.남은글자수.innerText(), '477');
  });
});
