import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { type 다른계정글, 다른계정글올리기, 다른계정정리 } from './helpers/post-data.helper.js';
import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 글상세화면 } from './pages/status-detail.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-DETAIL-006',
  name: '조용한 공개 글 상세 주소 진입 시 조용한 공개 글 본문이 표시된다',
  precondition: ['비로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 글상세화면(page);
  const 머리 = 'MDW-FN-DETAIL-006 조용한 공개 글';
  let 남: 다른계정글 | undefined;

  try {
    await test.step('일반 회원이 글을 게시한 뒤 비로그인 창 준비', async () => {
      남 = await 다른계정글올리기(page, params.userId, params.userPassword, 머리, 머리, { visibility: 'unlisted' });
      await 한국어화면(page);
      await verify('게시한 글 주소가 조회된다', 남.글.url !== '', true, { blocker: true });
    });

    await test.step('조용한 공개 글 상세 주소 진입', async () => {
      if (!남) throw new Error('게시한 글이 없다');
      await 화면.열기(남.글.url);
      await verify('조용한 공개 글 본문이 표시된다', await 화면.중심글문구(머리).isVisible(), true);
    });
  } finally {
    await 다른계정정리(남);
  }
});
