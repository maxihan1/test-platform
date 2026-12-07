import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 화면으로로그인 } from './helpers/login.helper.js';
import type { Page } from '@playwright/test';
import { 계정설정화면 } from './pages/account-edit.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ACCOUNT-013',
  name: '계정 설정 [세션]의 다른 세션 [삭제] 선택 시 "세션을 성공적으로 취소하였습니다" 문구가 노출된다',
  precondition: ['다른 브라우저에도 로그인한 일회용 · 암호 변경 계정 로그인 상태'],
  params: z.object({
    changeId: z.string().describe('일회용 · 암호 변경 아이디').optional().meta({ secret: true, account: '일회용 · 암호 변경' }),
    changePassword: z.string().describe('일회용 · 암호 변경 비밀번호').optional().meta({ secret: true, account: '일회용 · 암호 변경' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 계정설정화면(page);
  let 창: Page | undefined;

  try {
    await test.step('다른 브라우저 로그인', async () => {
      창 = await 다른계정새창(page, params.changeId, params.changePassword);
      const 다른화면 = new 계정설정화면(창);
      await 다른화면.열기();
      await verify('다른 브라우저에 [계정 설정] 화면이 노출된다', await 다른화면.제목.isVisible(), true, { blocker: true });
    });

    await test.step('일회용 · 암호 변경 계정 로그인', async () => {
      await 화면으로로그인(page, params.changeId, params.changePassword);
      await 화면.열기();
      await verify('[계정 설정] 화면이 노출된다', await 화면.제목.isVisible(), true, { blocker: true });
    });

    await test.step('계정 설정 [세션]의 다른 세션 [삭제] 선택', async () => {
      await 화면.다른세션삭제();
      await verify('"세션을 성공적으로 취소하였습니다" 문구가 노출된다', await 화면.알림('세션을 성공적으로 취소하였습니다').isVisible(), true);
    });
  } finally {
    if (창) await 창.context().close();
  }
});
