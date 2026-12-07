import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-COMPOSE-005',
  name: '본문 placeholder "지금 무슨 생각을 하고 있나요?"와 남은 글자 수 "500"이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 작성화면(page);

  await test.step('[홈] 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 화면.열기();
    await verify('작성 상자가 노출된다', await 화면.본문입력칸.isVisible(), true, { blocker: true });
    const 안내 = await verify('본문 placeholder "지금 무슨 생각을 하고 있나요?"가 노출된다', await 화면.본문입력칸.getAttribute('placeholder'), '지금 무슨 생각을 하고 있나요?');
    const 글자수 = await verify('남은 글자 수 "500"이 노출된다', await 화면.남은글자수.innerText(), '500');
    await verify('본문 placeholder "지금 무슨 생각을 하고 있나요?"와 남은 글자 수 "500"이 노출된다', 안내 && 글자수, true);
  });
});
