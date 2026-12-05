import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글올리기, 글지우기, 내글지우기, type 올린글 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 좋아요하기 } from './helpers/post-data.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';
import { 좋아요화면 } from './pages/favourites.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-FAV-002',
  name: '좋아요한 글 좋아요 버튼 다시 선택 후 [좋아요] 목록 진입 시 [좋아요] 목록에 그 글이 표시되지 않는다',
  precondition: ['좋아요한 글이 있는 일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 글화면 = new 글보기화면(page);
  const 머리 = 'MDW-FN-FAV-002 좋아요한 글';
  const 대조머리 = 'MDW-FN-FAV-002 대조 글';
  let 글: 올린글 | undefined;
  let 대조: 올린글 | undefined;

  try {
    await test.step('일반 회원 로그인 후 내 공개 글 게시', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 내글지우기(page, 'MDW-FN-FAV-002');
      대조 = await 글올리기(page, 대조머리, { 공개범위: 'public' });
      await 좋아요하기(page, 대조.id);
      글 = await 글올리기(page, 머리, { 공개범위: 'public' });
      await 좋아요하기(page, 글.id);
      await 글화면.열기(글.url);
      await verify('내 공개 글이 노출된다', await 글화면.문구(머리).isVisible(), true, { blocker: true });
    });

    await test.step('좋아요한 글 좋아요 버튼 다시 선택 후 [좋아요] 목록 진입', async () => {
      const 목록 = new 좋아요화면(page);
      await 글화면.좋아요누르기();
      await 목록.열기();
      await verify('[좋아요] 목록에 좋아요한 대조 글이 표시된다', await 나타났나(목록.문구(대조머리)), true, { blocker: true });
      await verify('[좋아요] 목록에 그 글이 표시되지 않는다', await 목록.문구(머리).isVisible(), false);
    });

  } finally {
    if (글) await 글지우기(page, 글.id);
    if (대조) await 글지우기(page, 대조.id);
  }
});
