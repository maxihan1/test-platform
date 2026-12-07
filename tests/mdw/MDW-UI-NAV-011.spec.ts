import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 좁은화면 } from './helpers/page-setup.helper.js';
import { 홈화면 } from './pages/home.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-NAV-011',
  name: '/publish 화면으로 이동한다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 홈 = new 홈화면(page);

  await test.step('일반 회원 로그인 후 좁은 화면으로 [홈] 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 좁은화면(page);
    await 홈.열기();
    await verify('[홈] 화면 제목이 노출된다', await 홈.제목.isVisible(), true, { blocker: true });
  });

  await test.step('좁은 화면에서 [새 게시물] 버튼 선택', async () => {
    await 홈.하단새게시물선택();
    await verify('/publish 화면으로 이동한다', 홈.주소경로(), '/publish');
  });
});
