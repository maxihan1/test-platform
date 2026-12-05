import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-COMPOSE-014',
  name: '작성 상자에 예약 게시 버튼과 임시 저장 목록이 노출되지 않는다',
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
    const 예약 = await verify('작성 상자에 예약 게시 버튼이 노출되지 않는다', await 화면.예약게시.isVisible(), false);
    const 임시 = await verify('작성 상자에 임시 저장 목록이 노출되지 않는다', await 화면.임시저장목록.isVisible(), false);
    await verify('작성 상자에 예약 게시 버튼과 임시 저장 목록이 노출되지 않는다', 예약 && 임시, true);
  });
});
