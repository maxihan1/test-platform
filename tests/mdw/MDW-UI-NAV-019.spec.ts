import { defineCase, test, verify } from '@platform/kit';
import type { Locator } from '@playwright/test';
import { z } from 'zod';

import { 내번호 } from './helpers/api.helper.js';
import { 응답붙잡기 } from './helpers/mock.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 홈화면 } from './pages/home.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-NAV-019',
  name: '불러오는 중 원형 표시가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 홈 = new 홈화면(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await verify('로그인 계정 번호가 확인된다', (await 내번호(page)).length > 0, true, { blocker: true });
  });

  await test.step('목록을 불러오는 중 [홈] 화면 진입', async () => {
    const 붙잡기 = await 응답붙잡기(page, (주소) => 주소.pathname === '/api/v1/timelines/home');
    try {
      await 홈.열기();
      const 떴다 = await 불러오는중표시(홈).waitFor({ timeout: 10_000 }).then(() => true, () => false);
      await verify('불러오는 중 원형 표시가 노출된다', 떴다, true);
    } finally {
      await 붙잡기.풀기();
    }
  });
});

function 불러오는중표시(홈: 홈화면): Locator {
  return 홈.본문.getByRole('progressbar', { name: '불러오는 중...' }).first();
}
