import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import type { Page } from '@playwright/test';

import { 로그인하기 } from './helpers/login.helper.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COMPOSE-061',
  name: '다른 주소로 이동 시 작성 중 이탈 확인 창이 노출된다',
  precondition: ['본문을 입력 중인 작성 상자'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

async function 떠나기(page: Page, 경로: string): Promise<{ 떴다: boolean; 종류: string }> {
  let 떴다 = false;
  let 종류 = '';
  page.once('dialog', async (창) => {
    떴다 = true;
    종류 = 창.type();
    await 창.dismiss();
  });
  await page.goto(경로).catch(() => null);
  return { 떴다, 종류 };
}

test(spec, async ({ page, params }) => {
  const 화면 = new 작성화면(page);

  await test.step('일반 회원 로그인 후 [홈] 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 화면.열기();
    await verify('작성 상자가 노출된다', await 화면.본문입력칸.isVisible(), true, { blocker: true });
  });

  await test.step('작성 상자 본문 입력', async () => {
    await 화면.한글자씩쓰기('떠나기 전 작성 중인 글');
    await verify('작성 상자 본문이 입력된다', await 화면.본문값(), '떠나기 전 작성 중인 글', { blocker: true });
  });

  await test.step('다른 주소로 이동', async () => {
    const 결과 = await 떠나기(page, '/about');
    const 창 = await verify('확인 창이 노출된다', 결과.떴다, true);
    const 종류 = await verify('확인 창이 beforeunload 창이다', 결과.종류, 'beforeunload');
    await verify('작성 중 이탈 확인 창이 노출된다', 창 && 종류, true);
  });
});
