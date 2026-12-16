import { defineCase, test, verify } from '@platform/kit';
import type { Page } from '@playwright/test';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-COMPOSE-003',
  name: '"언어 검색..." 입력칸이 든 언어 목록이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

function 언어검색칸(page: Page) {
  return page.getByPlaceholder('언어 검색...', { exact: true });
}

test(spec, async ({ page, params }) => {
  const 화면 = new 작성화면(page);

  await test.step('일반 회원 로그인 후 [홈] 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 화면.열기();
    await verify('일반 회원 로그인 상태', await 화면.본문입력칸.isVisible(), true, { blocker: true });
  });

  await test.step('작성 상자 언어 버튼 선택', async () => {
    await 화면.언어누르기();
    const 떴다 = await 화면.언어목록.waitFor({ timeout: 10_000 }).then(() => true, () => false);
    const 목록 = await verify('언어 목록이 노출된다', 떴다, true);
    const 검색칸 = await verify('"언어 검색..." 입력칸이 노출된다', await 언어검색칸(page).isVisible(), true);
    await verify('"언어 검색..." 입력칸이 든 언어 목록이 노출된다', 목록 && 검색칸, true);
  });
});
