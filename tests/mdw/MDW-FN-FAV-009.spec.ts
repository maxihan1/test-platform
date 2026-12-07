import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고정하기 } from './helpers/post-data.helper.js';
import { 글올리기, 글지우기, 내글지우기, type 올린글 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 고정글화면 } from './pages/pinned.page.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-FAV-009',
  name: '/pinned 화면 진입 시 프로필에 고정한 글이 표시된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 글화면 = new 글보기화면(page);
  const 머리 = 'MDW-FN-FAV-009 고정할 글';
  let 글: 올린글 | undefined;

  try {
    await test.step('일반 회원 로그인 후 내 공개 글 게시', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 내글지우기(page, 머리);
      글 = await 글올리기(page, 머리, { 공개범위: 'public' });
      await 고정하기(page, 글.id);
      await 글화면.열기(글.url);
      await verify('내 공개 글이 노출된다', await 글화면.문구(머리).isVisible(), true, { blocker: true });
    });

    await test.step('/pinned 화면 진입', async () => {
      const 목록 = new 고정글화면(page);
      await 목록.열기();
      const 보임 = await 목록.문구(머리).waitFor({ timeout: 10_000 }).then(() => true, () => false);
      await verify('프로필에 고정한 글이 표시된다', 보임, true);
    });

  } finally {
    if (글) await 글지우기(page, 글.id);
  }
});
