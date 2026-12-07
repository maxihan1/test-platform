import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글올리기, 글지우기, 내글지우기, type 올린글 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-CARD-021',
  name: '"삭제하고 다시 작성할까요?" 창이 노출된다',
  precondition: ['내 공개 글이 있는 일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 글화면 = new 글보기화면(page);
  const 머리 = 'MDW-UI-CARD-021 다시 쓸 글';
  let 글: 올린글 | undefined;

  try {
    await test.step('일반 회원 로그인 후 내 글 게시', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 내글지우기(page, 머리);
      글 = await 글올리기(page, 머리, { 공개범위: 'public' });
      await 글화면.열기(글.url);
      await verify('내 글이 게시된다', 글.id !== '', true, { blocker: true });
    });

    await test.step('내 글 [자세히] 메뉴 [지우고 다시 쓰기] 선택', async () => {
      await 글화면.메뉴열기();
      await 글화면.메뉴항목선택('지우고 다시 쓰기');
      const 떴다 = await 글화면.창제목('삭제하고 다시 작성할까요?').waitFor({ timeout: 10_000 }).then(() => true, () => false);
      await verify('"삭제하고 다시 작성할까요?" 창이 노출된다', 떴다, true);
    });

  } finally {
    if (글) await 글지우기(page, 글.id);
  }
});
