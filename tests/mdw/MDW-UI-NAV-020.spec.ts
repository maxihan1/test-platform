import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 유행중화면 } from './pages/explore.page.js';
import { 홈화면 } from './pages/home.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-NAV-020',
  name: '하단 [검색] 탭 선택 시 /explore 화면으로 이동한다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 홈 = new 홈화면(page);
  const 유행 = new 유행중화면(page);

  await test.step('일반 회원 로그인 후 630px 폭으로 [홈] 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await page.setViewportSize({ width: 630, height: 900 });
    await 홈.열기();
    await verify('[홈] 화면 제목이 노출된다', await 홈.제목.isVisible(), true, { blocker: true });
  });

  await test.step('630px 폭 화면에서 하단 [검색] 탭 선택', async () => {
    await 홈.하단검색선택();
    await 유행.제목.waitFor();
    await verify('하단 [검색] 탭 선택 시 /explore 화면으로 이동한다', 홈.주소경로(), '/explore');
  });
});
