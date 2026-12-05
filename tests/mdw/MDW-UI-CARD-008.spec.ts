import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글올리기, 글지우기, 내글지우기, type 올린글 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-CARD-008',
  name: '글 카드 작업 막대에 답장 · 부스트 · 좋아요 · 북마크 · [자세히] 버튼이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 작성화면(page);
  const 머리 = 'MDW-UI-CARD-008 작업 막대';
  let 글: 올린글 | undefined;

  try {
    await test.step('일반 회원 로그인 후 내 글 게시', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 내글지우기(page, 머리);
      글 = await 글올리기(page, 머리, { 공개범위: 'public' });
      await 화면.열기();
      await verify('내 글이 게시된다', 글.id !== '', true, { blocker: true });
    });

    await test.step('[홈] 화면 진입', async () => {
      const 카드 = 화면.홈글들.글(머리);
      await 카드.끌어오기();
      const 답장 = await verify('답장 버튼이 노출된다', await 카드.답장.isVisible(), true);
      const 부스트 = await verify('부스트 버튼이 노출된다', await 카드.부스트.isVisible(), true);
      const 좋아요 = await verify('좋아요 버튼이 노출된다', await 카드.좋아요.isVisible(), true);
      const 북마크 = await verify('북마크 버튼이 노출된다', await 카드.북마크.isVisible(), true);
      const 자세히 = await verify('[자세히] 버튼이 노출된다', await 카드.자세히.isVisible(), true);
      await verify('글 카드 작업 막대에 답장 · 부스트 · 좋아요 · 북마크 · [자세히] 버튼이 노출된다', 답장 && 부스트 && 좋아요 && 북마크 && 자세히, true);
    });

  } finally {
    if (글) await 글지우기(page, 글.id);
  }
});
