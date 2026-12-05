import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글올리기, 글지우기, 내글지우기, type 올린글 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COMPOSE-047',
  name: '다른 글의 [답장] 버튼 선택 시 "게시물 초안을 삭제할까요?" 창이 노출된다',
  precondition: ['본문을 입력 중인 작성 상자'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 작성화면(page);
  const 글화면 = new 글보기화면(page);
  const 머리 = 'MDW-FN-COMPOSE-047 답장할 글';
  let 글: 올린글 | undefined;

  try {
    await test.step('일반 회원 로그인 후 내 공개 글 게시', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 내글지우기(page, 머리);
      글 = await 글올리기(page, 머리, { 공개범위: 'public' });
      await 글화면.열기(글.url);
      await verify('내 공개 글이 노출된다', await 글화면.문구(머리).isVisible(), true, { blocker: true });
    });

    await test.step('작성 상자 본문 입력', async () => {
      await 화면.쓰기('작성 중인 초안');
      await verify('작성 상자 본문이 입력된다', await 화면.본문값(), '작성 중인 초안', { blocker: true });
    });

    await test.step('다른 글의 [답장] 버튼 선택', async () => {
      await 글화면.답장누르기();
      const 떴다 = await 화면.창제목('게시물 초안을 삭제할까요?').waitFor({ timeout: 10_000 }).then(() => true, () => false);
      await verify('"게시물 초안을 삭제할까요?" 창이 노출된다', 떴다, true);
    });

  } finally {
    if (글) await 글지우기(page, 글.id);
  }
});
