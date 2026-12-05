import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 실시간피드화면 } from './pages/live.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-LIVE-005',
  name: '열 설정에 [미디어만] 항목 하나만 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 실시간피드화면(page);

  await test.step('일반 회원 로그인 후 [실시간 피드] 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 화면.열기();
    await verify('[실시간 피드] 머리말 설정 버튼이 노출된다', await 화면.설정버튼.isVisible(), true, { blocker: true });
  });

  await test.step('[실시간 피드] 머리말 설정 버튼 선택', async () => {
    await 화면.설정열기();
    const 미디어만 = await verify('열 설정에 [미디어만] 항목이 노출된다', await 화면.미디어만.isVisible(), true);
    const 하나 = await verify('열 설정 항목이 1건 표시된다', await 화면.설정항목들.count(), 1);
    await verify('열 설정에 [미디어만] 항목 하나만 노출된다', 미디어만 && 하나, true);
  });
});
