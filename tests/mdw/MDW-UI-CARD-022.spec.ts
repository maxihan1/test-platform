import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글올리기, 글지우기, 내글지우기, type 올린글 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-CARD-022',
  name: '개인 멘션 글 메뉴에 [고정] 항목이 노출되지 않는다',
  precondition: ['내 개인 멘션 글이 있는 일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 글화면 = new 글보기화면(page);
  const 머리 = 'MDW-UI-CARD-022 개인 멘션 글';
  let 글: 올린글 | undefined;

  try {
    await test.step('일반 회원 로그인 후 내 글 게시', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 내글지우기(page, 머리);
      글 = await 글올리기(page, 머리, { 공개범위: 'direct' });
      await 글화면.열기(글.url);
      await verify('내 글이 게시된다', 글.id !== '', true, { blocker: true });
    });

    await test.step('개인 멘션 글 [자세히] 메뉴 선택', async () => {
      await 글화면.메뉴열기();
      await verify('개인 멘션 글 메뉴에 [고정] 항목이 노출되지 않는다', await 글화면.정확한메뉴항목('고정').isVisible(), false);
    });

  } finally {
    if (글) await 글지우기(page, 글.id);
  }
});
