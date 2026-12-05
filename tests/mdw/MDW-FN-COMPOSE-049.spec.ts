import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 그림파일 } from './helpers/media-file.helper.js';
import { 글지우기 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COMPOSE-049',
  name: '본문 없이 이미지만 첨부 후 [게시] 선택 시 "게시하였습니다." 알림이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 작성화면(page);
  let 글번호 = '';

  try {
    await test.step('일반 회원 로그인 후 [홈] 화면 진입', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 화면.열기();
      await verify('작성 상자가 노출된다', await 화면.본문입력칸.isVisible(), true, { blocker: true });
    });

    await test.step('본문 없이 이미지만 첨부 후 [게시] 선택', async () => {
      await 화면.첨부하기([그림파일()]);
      await 화면.첨부될때까지(1);
      await 화면.게시누르기();
      글번호 = (await 화면.창버튼으로게시('그냥 게시하기')).id;
      const 떴다 = await 화면.알림('게시하였습니다.').waitFor({ timeout: 10_000 }).then(() => true, () => false);
      await verify('"게시하였습니다." 알림이 노출된다', 떴다, true);
    });
  } finally {
    if (글번호) await 글지우기(page, 글번호);
  }
});
