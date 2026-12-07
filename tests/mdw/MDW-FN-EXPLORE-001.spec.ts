import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내번호 } from './helpers/api.helper.js';
import { 시작상태바꾸기 } from './helpers/mock.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 홈화면 } from './pages/home.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-EXPLORE-001',
  name: '[홈] 화면 진입 시 오른쪽 메뉴에 [유행 중] 메뉴가 노출되지 않는다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 홈 = new 홈화면(page);
  let 풀기: (() => Promise<void>) | undefined;

  try {
    await test.step('일반 회원 로그인 후 유행 끔 설정 모킹', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      풀기 = await 시작상태바꾸기(page, { trends_enabled: false });
      await verify('로그인 계정 번호가 확인된다', (await 내번호(page)).length > 0, true, { blocker: true });
    });

    await test.step('[홈] 화면 진입', async () => {
      await 홈.열기();
      await verify('오른쪽 메뉴에 [유행 중] 메뉴가 노출되지 않는다', await 홈.메뉴.메뉴('유행 중').isVisible(), false);
    });
  } finally {
    if (풀기) await 풀기();
  }
});
