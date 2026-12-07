import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글올리기, 글지우기, 내글지우기, type 올린글 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COMPOSE-063',
  name: '내용 경고 글의 [답장] 버튼 선택 시 답장 작성 상자 내용 경고 칸에 부모 글 경고 문구가 입력된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 작성화면(page);
  const 글화면 = new 글보기화면(page);
  const 머리 = 'MDW-FN-COMPOSE-063 경고 글';
  let 글: 올린글 | undefined;

  try {
    await test.step('일반 회원 로그인 후 내용 경고 글 게시', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 내글지우기(page, 머리);
      글 = await 글올리기(page, 머리, { 내용경고: 'MDW-063 부모 경고' });
      await 글화면.열기(글.url);
      await verify('내용 경고 글이 노출된다', await 글화면.문구('MDW-063 부모 경고').isVisible(), true, { blocker: true });
    });

    await test.step('내용 경고 글의 [답장] 버튼 선택', async () => {
      await 글화면.답장누르기();
      await 화면.답장될때까지();
      await verify('답장 작성 상자 내용 경고 칸에 부모 글 경고 문구가 입력된다', await 화면.경고값(), 'MDW-063 부모 경고');
    });

  } finally {
    if (글) await 글지우기(page, 글.id);
  }
});
