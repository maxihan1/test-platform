import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내글지우기, 표식 } from './helpers/api.helper.js';
import { 글생길때까지 } from './helpers/post-find.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COMPOSE-058',
  name: '본문 입력 후 [게시] 버튼 빠르게 두 번 선택 시 같은 글이 1건만 게시된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 작성화면(page);

  try {
    await test.step('일반 회원 로그인 후 [홈] 화면 진입', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 화면.열기();
      await verify('작성 상자가 노출된다', await 화면.본문입력칸.isVisible(), true, { blocker: true });
    });

    await test.step('본문 입력 후 [게시] 버튼 빠르게 두 번 선택', async () => {
      const 본문 = 표식('MDW-FN-COMPOSE-058 두 번 누르기');
      await 화면.쓰기(본문);
      await 화면.게시두번누르기();
      await 화면.알림('게시하였습니다.').waitFor({ timeout: 10_000 });
      await verify('같은 글이 1건만 게시된다', (await 글생길때까지(page, 본문)).length, 1);
    });
  } finally {
    await 내글지우기(page, 'MDW-FN-COMPOSE-058 두 번 누르기');
  }
});
