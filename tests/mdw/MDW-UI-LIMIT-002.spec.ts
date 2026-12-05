import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 글올리기, 글지우기, 내글지우기, type 올린글 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import type { Page } from '@playwright/test';
import { 계정확인웹화면 } from './pages/account-web.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-LIMIT-002',
  name: '[mastodon.maxihan.com에 대한 중재 화면 열기] 항목이 노출된다',
  precondition: ['관리자 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 웹 = new 계정확인웹화면(page);
  const 머리 = 'MDW-UI-LIMIT-002 일반 회원 글';
  const 회원 = (params.userId ?? '').split('@')[0] ?? '';
  let 창: Page | undefined;
  let 글: 올린글 | undefined;

  try {
    await test.step('일반 회원 글 게시', async () => {
      창 = await 다른계정새창(page, params.userId, params.userPassword);
      await 내글지우기(창, 머리);
      글 = await 글올리기(창, 머리);
      await verify('일반 회원 글이 게시된다', 글.id.length > 0, true, { blocker: true });
    });

    await test.step('관리자 로그인', async () => {
      await 로그인하기(page, params.adminId, params.adminPassword);
      await 웹.홈열기();
      await verify('작성 상자가 노출된다', await 웹.작성.입력칸.isVisible(), true, { blocker: true });
    });

    await test.step('일반 회원 글 [자세히] 메뉴 선택', async () => {
      await 웹.프로필열기(회원);
      await 웹.글메뉴열기(웹.글들.글(머리));
      await verify('[mastodon.maxihan.com에 대한 중재 화면 열기] 항목이 노출된다', await 웹.펼침.항목('mastodon.maxihan.com에 대한 중재 화면 열기').isVisible(), true);
    });
  } finally {
    if (창) {
      if (글) await 글지우기(창, 글.id);
      await 창.context().close();
    }
  }
});
