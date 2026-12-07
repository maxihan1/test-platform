import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COMPOSE-003',
  name: '작성 상자 본문에 영어 문장 입력 시 언어 버튼이 [English]로 변경된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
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

  await test.step('작성 상자 본문에 영어 문장 입력', async () => {
    await 화면.한글자씩쓰기('This is a simple English sentence written for testing.');
    const 바뀜 = await 화면.언어버튼('English').waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('언어 버튼이 [English]로 변경된다', 바뀜, true);
  });
});
