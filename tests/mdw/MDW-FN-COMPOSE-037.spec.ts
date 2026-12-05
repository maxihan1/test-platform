import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 그림파일 } from './helpers/media-file.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COMPOSE-037',
  name: '이미지 첨부 후 [설문 추가] 선택 시 첨부와 설문이 함께 작성 상자에 표시된다',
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

  await test.step('이미지 첨부 후 [설문 추가] 선택', async () => {
    await 화면.첨부하기([그림파일()]);
    await 화면.첨부될때까지(1);
    await 화면.설문억지로누르기();
    const 설문 = await verify('설문이 작성 상자에 표시된다', await 화면.첫옵션.waitFor({ timeout: 10_000 }).then(() => true, () => false), true);
    const 첨부 = await verify('첨부가 작성 상자에 표시된다', await 화면.첨부수정들.count(), 1);
    await verify('첨부와 설문이 함께 작성 상자에 표시된다', 설문 && 첨부, true);
  });
});
