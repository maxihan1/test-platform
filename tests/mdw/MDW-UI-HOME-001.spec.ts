import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 홈화면 } from './pages/home.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-HOME-001',
  name: '[부스트 표시] · [답글 표시] · [인용 보기] 체크가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 홈 = new 홈화면(page);

  await test.step('일반 회원 로그인 후 [홈] 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 홈.열기();
    await verify('[홈] 머리말 설정 버튼이 노출된다', await 홈.설정버튼.isVisible(), true, { blocker: true });
  });

  await test.step('[홈] 머리말 설정 버튼 선택', async () => {
    await 홈.설정열기();
    const 부스트 = await verify('[부스트 표시] 체크가 노출된다', await 홈.부스트표시.isVisible(), true);
    const 답글 = await verify('[답글 표시] 체크가 노출된다', await 홈.답글표시.isVisible(), true);
    const 인용 = await verify('[인용 보기] 체크가 노출된다', await 홈.인용보기.isVisible(), true);
    await verify('[부스트 표시] · [답글 표시] · [인용 보기] 체크가 노출된다', 부스트 && 답글 && 인용, true);
  });
});
