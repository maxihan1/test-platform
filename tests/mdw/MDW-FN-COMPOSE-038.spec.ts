import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글올리기, 글지우기, 내글지우기, type 올린글 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COMPOSE-038',
  name: '내용 경고 글 [더 보기] 선택 시 경고로 접혀 있던 본문이 표시된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 글화면 = new 글보기화면(page);
  const 머리 = 'MDW-FN-COMPOSE-038 접힌 본문';
  let 글: 올린글 | undefined;

  try {
    await test.step('일반 회원 로그인 후 내용 경고 글 게시', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 내글지우기(page, 머리);
      글 = await 글올리기(page, 머리, { 내용경고: 'MDW 내용 경고' });
      await 글화면.열기(글.url);
      await verify('내용 경고 글이 노출된다', await 글화면.문구('MDW 내용 경고').isVisible(), true, { blocker: true });
    });

    await test.step('내용 경고 글 [더 보기] 선택', async () => {
      await 글화면.더보기누르기();
      const 펼침 = await 글화면.문구(머리).waitFor({ timeout: 10_000 }).then(() => true, () => false);
      await verify('경고로 접혀 있던 본문이 표시된다', 펼침, true);
    });

  } finally {
    if (글) await 글지우기(page, 글.id);
  }
});
