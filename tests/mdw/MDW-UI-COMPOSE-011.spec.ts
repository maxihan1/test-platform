import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-COMPOSE-011',
  name: '"사람들에게 인용된 경우, 인용한 게시물도 유행 타임라인에서 감추게 됩니다." 문구가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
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

  await test.step('[공개범위와 반응] 창에서 [조용한 공개] 선택', async () => {
    await 화면.공개범위창열기();
    await 화면.공개범위고르기('조용한 공개');
    await verify('"사람들에게 인용된 경우, 인용한 게시물도 유행 타임라인에서 감추게 됩니다." 문구가 노출된다', await 화면.창문구('사람들에게 인용된 경우, 인용한 게시물도 유행 타임라인에서 감추게 됩니다.').isVisible(), true);
  });
});
