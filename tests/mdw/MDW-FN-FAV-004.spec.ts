import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글올리기, 글지우기, 내글지우기, type 올린글 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 알림생겼나 } from './helpers/post-find.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-FAV-004',
  name: '내 글 좋아요 버튼 선택 시 내 [알림]에 좋아요 알림이 추가되지 않는다',
  precondition: ['내 공개 글이 있는 일반 회원 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 글화면 = new 글보기화면(page);
  const 머리 = 'MDW-FN-FAV-004 내 글';
  let 글: 올린글 | undefined;

  try {
    await test.step('일반 회원 로그인 후 내 공개 글 게시', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 내글지우기(page, 머리);
      글 = await 글올리기(page, 머리, { 공개범위: 'public' });
      await 글화면.열기(글.url);
      await verify('내 공개 글이 노출된다', await 글화면.문구(머리).isVisible(), true, { blocker: true });
    });

    await test.step('내 글 좋아요 버튼 선택', async () => {
      if (!글) throw new Error('게시한 글이 없다');
      await 글화면.좋아요누르기();
      await verify('내 [알림]에 좋아요 알림이 추가되지 않는다', await 알림생겼나(page, 글.id, 'favourite', 12), false);
    });

  } finally {
    if (글) await 글지우기(page, 글.id);
  }
});
