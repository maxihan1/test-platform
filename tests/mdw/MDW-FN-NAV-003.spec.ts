import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 화면으로로그인 } from './helpers/login.helper.js';
import { 홈화면 } from './pages/home.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-NAV-003',
  name: '[더 보기] 메뉴 [로그아웃] 선택 시 로그아웃되어 로그인 전 화면이 노출된다',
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
    await 화면으로로그인(page, params.userId, params.userPassword);
    await 홈.열기();
    await verify('[홈] 화면 제목이 노출된다', await 홈.제목.isVisible(), true, { blocker: true });
  });

  await test.step('[더 보기] 메뉴 [로그아웃] 선택', async () => {
    await 홈.더보기항목선택('로그아웃');
    await 홈.확인창.버튼('로그아웃').click();
    const 떴다 = await 홈.로그인전.waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('로그아웃되어 로그인 전 화면이 노출된다', 떴다, true);
  });
});
