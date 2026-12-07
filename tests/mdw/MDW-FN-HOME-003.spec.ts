import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 홈화면 } from './pages/home.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-HOME-003',
  name: '[홈] 화면 진입 시 "팔로우할 만한 사람" 카드가 노출되지 않는다',
  precondition: ['신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 홈 = new 홈화면(page);

  await test.step('신규 가입 계정으로 로그인', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await 홈.메뉴.그려질때까지();
    await verify('[메인] 메뉴가 노출된다', await 홈.메뉴.메인.isVisible(), true, { blocker: true });
  });

  await test.step('[홈] 화면 진입', async () => {
    await 홈.열기();
    await 홈.목록그려질때까지();
    await verify('"팔로우할 만한 사람" 카드가 노출되지 않는다', await 홈.팔로우추천.isVisible(), false);
  });
});
