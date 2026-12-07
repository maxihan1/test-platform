import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 그림파일, 무음영상파일 } from './helpers/media-file.helper.js';
import { 글읽기 } from './helpers/post-data.helper.js';
import { 글지우기 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COMPOSE-018',
  name: '소리 없는 짧은 영상과 이미지 첨부 후 [게시] 선택 시 영상과 이미지가 든 글이 게시된다',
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

    await test.step('소리 없는 짧은 영상과 이미지 첨부 후 [게시] 선택', async () => {
      await 화면.첨부하기([그림파일()]);
      await 화면.첨부될때까지(1);
      await 화면.첨부하기([무음영상파일()]);
      await 화면.첨부될때까지(2);
      await 화면.쓰기('MDW-FN-COMPOSE-018 영상과 이미지');
      await 화면.게시누르기();
      const 결과 = await 화면.창버튼으로게시('그냥 게시하기');
      글번호 = 결과.id;
      const 게시됨 = await verify('글이 게시된다', 결과.상태, 200);
      const 종류들 = 게시됨 ? (await 글읽기(page, 글번호)).media_attachments.map((첨부) => (첨부 as { type: string }).type) : [];
      const 영상 = await verify('글에 영상이 든다', 종류들.some((종류) => 종류 === 'video' || 종류 === 'gifv'), true);
      const 이미지 = await verify('글에 이미지가 든다', 종류들.includes('image'), true);
      await verify('영상과 이미지가 든 글이 게시된다', 게시됨 && 영상 && 이미지, true);
    });
  } finally {
    if (글번호) await 글지우기(page, 글번호);
  }
});
