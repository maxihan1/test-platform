import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 한국어화면 } from './helpers/page-setup.helper.js';
import type { Page } from '@playwright/test';
import { 초대받은화면 } from './pages/invite.page.js';
import { 초대화면 } from './pages/invites.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-INVITE-004',
  name: '초대 링크 진입 시 가입 양식이 노출된다',
  precondition: ['가입이 닫힌 서버'],
  held: '보류 — 가입을 닫으려면 서버 가입 방식을 변경해야 한다',
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 초대받은화면(page);
  let 창: Page | undefined;
  let 링크 = '';

  try {
    await test.step('초대 링크 만들기', async () => {
      창 = await 다른계정새창(page, params.userId, params.userPassword);
      const 초대 = new 초대화면(창);
      await 초대.열기();
      링크 = await 초대.새초대만들기();
      await verify('초대 링크가 만들어진다', 링크.includes('/invite/'), true, { blocker: true });
    });

    await test.step('초대 링크 진입', async () => {
      await 한국어화면(page);
      await 화면.열기(링크);
      await verify('가입 양식이 노출된다', await 화면.가입양식.isVisible(), true);
    });
  } finally {
    if (창) {
      if (링크) {
        const 초대 = new 초대화면(창);
        await 초대.열기();
        await 초대.초대비활성화(링크);
      }
      await 창.context().close();
    }
  }
});
