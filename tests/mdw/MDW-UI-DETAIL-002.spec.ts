import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글올리기, 글지우기, 내글지우기, type 올린글 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글상세화면 } from './pages/status-detail.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-DETAIL-002',
  name: '정확한 게시 일시와 공개 범위가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 글상세화면(page);
  const 머리 = 'MDW-UI-DETAIL-002 상세 글';
  let 글: 올린글 | undefined;

  try {
    await test.step('일반 회원 로그인 후 내 글 게시', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 내글지우기(page, 머리);
      글 = await 글올리기(page, 머리, { 공개범위: 'public' });
      await 화면.열기(글.url);
      await verify('내 글 상세 화면이 노출된다', await 화면.중심글.isVisible(), true, { blocker: true });
    });

    await test.step('글 상세 화면 진입', async () => {
      if (!글) throw new Error('게시한 글이 없다');
      await 화면.열기(글.url);
      const 일시 = await verify('정확한 게시 일시가 노출된다', await 화면.게시일시.isVisible(), true);
      const 범위 = await verify('공개 범위가 노출된다', await 화면.공개범위.isVisible(), true);
      await verify('정확한 게시 일시와 공개 범위가 노출된다', 일시 && 범위, true);
    });

  } finally {
    if (글) await 글지우기(page, 글.id);
  }
});
