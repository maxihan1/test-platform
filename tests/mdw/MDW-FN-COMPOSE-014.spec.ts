import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글올리기, 글지우기, 내글지우기, type 올린글 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COMPOSE-014',
  name: '내 글 [수정] 중 공개 범위 버튼 선택 시 "공개범위는 게시한 다음 수정할 수 없습니다." 문구가 노출된다',
  precondition: ['내 공개 글이 있는 일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 작성화면(page);
  const 글화면 = new 글보기화면(page);
  const 머리 = 'MDW-FN-COMPOSE-014 수정할 글';
  let 글: 올린글 | undefined;

  try {
    await test.step('일반 회원 로그인 후 내 공개 글 게시', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 내글지우기(page, 머리);
      글 = await 글올리기(page, 머리, { 공개범위: 'public' });
      await 글화면.열기(글.url);
      await verify('내 공개 글이 노출된다', await 글화면.문구(머리).isVisible(), true, { blocker: true });
    });

    await test.step('내 글 [수정] 시작', async () => {
      await 글화면.메뉴열기();
      await 글화면.메뉴항목선택('수정');
      await 화면.수정될때까지();
      await verify('작성 상자에 [수정] 버튼이 노출된다', await 화면.수정제출.isVisible(), true, { blocker: true });
    });

    await test.step('내 글 [수정] 중 공개 범위 버튼 선택', async () => {
      await 화면.잠긴공개범위누르기();
      const 떴다 = await 화면.화면문구('공개범위는 게시한 다음 수정할 수 없습니다.').waitFor({ timeout: 10_000 }).then(() => true, () => false);
      await verify('"공개범위는 게시한 다음 수정할 수 없습니다." 문구가 노출된다', 떴다, true);
    });

  } finally {
    if (글) await 글지우기(page, 글.id);
  }
});
