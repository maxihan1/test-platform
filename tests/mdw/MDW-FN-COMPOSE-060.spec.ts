import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COMPOSE-060',
  name: '본문에 "@qa_user" 입력 시 계정 자동완성 목록이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    멘션: z.string().regex(/^@qa_/).describe('입력할 멘션 — @qa_ 로 시작하는 계정 이름 앞부분').default('@qa_user'),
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

  await test.step('본문에 "@qa_user" 입력', async () => {
    await 화면.한글자씩쓰기(params.멘션);
    const 떴다 = await page.getByRole('button', { name: /@qa_user/ }).first().waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('계정 자동완성 목록이 노출된다', 떴다, true);
  });
});
