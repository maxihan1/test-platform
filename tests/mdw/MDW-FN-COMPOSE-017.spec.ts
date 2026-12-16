import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 그림파일, 소리영상파일 } from './helpers/media-file.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COMPOSE-017',
  name: '이미지와 소리 있는 영상을 함께 첨부 후 [게시] · [그냥 게시하기] 선택 시 "이미 사진이 첨부된 게시물엔 동영상을 첨부할 수 없습니다." 문구가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 작성화면(page);

  await test.step('일반 회원 로그인 후 [홈] 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 화면.열기();
    await verify('작성 상자가 노출된다', await 화면.본문입력칸.isVisible(), true, { blocker: true });
  });

  await test.step('이미지와 소리 있는 영상을 함께 첨부 후 [게시] · [그냥 게시하기] 선택', async () => {
    await 화면.첨부하기([그림파일()]);
    await 화면.첨부될때까지(1);
    await 화면.첨부하기([소리영상파일()]);
    await 화면.첨부될때까지(2);
    await 화면.게시누르기();
    await 화면.창버튼으로게시('그냥 게시하기');
    const 떴다 = await 화면.화면문구('이미 사진이 첨부된 게시물엔 동영상을 첨부할 수 없습니다.').waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('"이미 사진이 첨부된 게시물엔 동영상을 첨부할 수 없습니다." 문구가 노출된다', 떴다, true);
  });
});
