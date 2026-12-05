import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { type 다른계정글, 다른계정글올리기, 다른계정정리 } from './helpers/post-data.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-CARD-019',
  name: '[중재 화면에서 이 게시물 열기] 항목이 노출된다',
  precondition: ['관리자 로그인 상태'],
  params: z.object({
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 글보기화면(page);
  const 머리 = 'MDW-UI-CARD-019 회원 글';
  let 남: 다른계정글 | undefined;

  try {
    await test.step('두 번째 사용자 글 게시 후 글 화면 진입', async () => {
      남 = await 다른계정글올리기(page, params.user2Id, params.user2Password, 머리, 머리);
      await 로그인하기(page, params.adminId, params.adminPassword);
      await 화면.열기(남.글.url);
      await verify('두 번째 사용자 글이 노출된다', await 화면.문구(머리).isVisible(), true, { blocker: true });
    });

    await test.step('일반 회원 글 [자세히] 메뉴 선택', async () => {
      await 화면.메뉴열기();
      await verify('[중재 화면에서 이 게시물 열기] 항목이 노출된다', await 화면.메뉴항목('중재 화면에서 이 게시물 열기').isVisible(), true);
    });

  } finally {
    await 다른계정정리(남);
  }
});
