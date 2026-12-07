import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글올리기, 글지우기, 내글지우기, type 올린글 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-BOOST-010',
  name: '메뉴에 [팔로워들에게 다시 공유]가 노출된다',
  precondition: ['내 팔로워만 글이 있는 일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 글화면 = new 글보기화면(page);
  const 머리 = 'MDW-UI-BOOST-010 팔로워만 글';
  let 글: 올린글 | undefined;

  try {
    await test.step('일반 회원 로그인 후 내 글 게시', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 내글지우기(page, 머리);
      글 = await 글올리기(page, 머리, { 공개범위: 'private' });
      await 글화면.열기(글.url);
      await verify('내 글이 노출된다', await 글화면.문구(머리).isVisible(), true, { blocker: true });
    });

    await test.step('내 팔로워만 글 부스트 아이콘 선택', async () => {
      await 글화면.부스트메뉴열기();
      await verify('메뉴에 [팔로워들에게 다시 공유]가 노출된다', await 글화면.메뉴항목('팔로워들에게 다시 공유').isVisible(), true);
    });

  } finally {
    if (글) await 글지우기(page, 글.id);
  }
});
