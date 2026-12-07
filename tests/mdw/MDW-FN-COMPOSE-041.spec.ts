import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글올리기, 글지우기, 내글지우기, type 올린글 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COMPOSE-041',
  name: '[설문 추가] 버튼 선택 시 "인용과 투표를 함께 사용할 수 없습니다." 문구가 노출된다',
  precondition: ['인용 중인 작성 상자'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 작성화면(page);
  const 글화면 = new 글보기화면(page);
  const 머리 = 'MDW-FN-COMPOSE-041 인용할 글';
  let 글: 올린글 | undefined;

  try {
    await test.step('일반 회원 로그인 후 내 공개 글 게시', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 내글지우기(page, 머리);
      글 = await 글올리기(page, 머리, { 공개범위: 'public' });
      await 글화면.열기(글.url);
      await verify('내 공개 글이 노출된다', await 글화면.문구(머리).isVisible(), true, { blocker: true });
    });

    await test.step('내 공개 글 인용 시작', async () => {
      await 글화면.부스트메뉴열기();
      await 글화면.메뉴항목선택('인용');
      await 화면.인용될때까지();
      await verify('작성 상자에 [인용 취소]가 노출된다', await 화면.인용취소.isVisible(), true, { blocker: true });
    });

    await test.step('[설문 추가] 버튼 선택', async () => {
      await 화면.설문억지로누르기();
      const 떴다 = await 화면.화면문구('인용과 투표를 함께 사용할 수 없습니다.').waitFor({ timeout: 10_000 }).then(() => true, () => false);
      await verify('"인용과 투표를 함께 사용할 수 없습니다." 문구가 노출된다', 떴다, true);
    });

  } finally {
    if (글) await 글지우기(page, 글.id);
  }
});
