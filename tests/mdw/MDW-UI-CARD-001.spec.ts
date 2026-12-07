import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글올리기, 글지우기, 내글지우기, type 올린글 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-CARD-001',
  name: '글 카드 머리에 표시 이름 · @핸들 · 상대 시각 · 공개 범위 아이콘이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 글화면 = new 글보기화면(page);
  const 화면 = new 작성화면(page);
  const 머리 = 'MDW-UI-CARD-001 카드 머리';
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
      const 이름 = await verify('글 카드 머리에 표시 이름이 노출된다', await 글화면.카드표시이름(카드).isVisible(), true);
      const 핸들 = await verify('글 카드 머리에 @핸들이 노출된다', await 글화면.카드핸들(카드).isVisible(), true);
      const 시각 = await verify('글 카드 머리에 상대 시각이 노출된다', await 글화면.카드시각(카드).isVisible(), true);
      const 범위 = await verify('글 카드 머리에 공개 범위 아이콘이 노출된다', await 글화면.카드공개범위(카드).isVisible(), true);
      await verify('글 카드 머리에 표시 이름 · @핸들 · 상대 시각 · 공개 범위 아이콘이 노출된다', 이름 && 핸들 && 시각 && 범위, true);
    });

  } finally {
    if (글) await 글지우기(page, 글.id);
  }
});
