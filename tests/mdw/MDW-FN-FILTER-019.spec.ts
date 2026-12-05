import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 한국어화면 } from './helpers/page-setup.helper.js';
import type { Page } from '@playwright/test';
import { 로그인화면 } from './pages/sign-in.page.js';
import { 필터목록화면 } from './pages/filters.page.js';
import { 필터편집화면 } from './pages/filter-edit.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-FILTER-019',
  name: '일반 회원 필터 편집 주소 진입 시 로그인 화면으로 이동하고 필터 내용이 노출되지 않는다',
  precondition: ['비로그인 상태'],
  techniques: ['오류 추정'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 편집 = new 필터편집화면(page);
  const 로그인 = new 로그인화면(page);
  let 창: Page | undefined;
  let 주소 = '';

  try {
    await test.step('일반 회원 필터 편집 주소 가져오기', async () => {
      창 = await 다른계정새창(page, params.userId, params.userPassword);
      const 회원목록 = new 필터목록화면(창);
      await 회원목록.열기();
      주소 = await 회원목록.필터주소('스포일러');
      await verify('일반 회원 필터 편집 주소가 있다', 주소.includes('/filters/'), true, { blocker: true });
    });

    await test.step('일반 회원 필터 편집 주소 진입', async () => {
      await 한국어화면(page);
      await 로그인.주소열기(주소);
      const 이동 = await verify('[로그인] 화면이 노출된다', 로그인.경로(), '/auth/sign_in');
      const 숨김 = await verify('필터 내용이 노출되지 않는다', (await 편집.제목값()) === '스포일러', false);
      await verify('로그인 화면으로 이동하고 필터 내용이 노출되지 않는다', 이동 && 숨김, true);
    });
  } finally {
    if (창) await 창.context().close();
  }
});
