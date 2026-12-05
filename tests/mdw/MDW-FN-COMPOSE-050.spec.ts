import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COMPOSE-050',
  name: '본문 없이 설문만 채운 뒤 [게시] 선택 시 "빈 게시물은 게시할 수 없습니다." 문구가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  held: '보류 — Test timeout of 30000ms exceeded. (첫 옵션을 채우면 [2번째 옵션] 칸이 사라져 설문을 채울 수 없다)',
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

  await test.step('본문 없이 설문만 채운 뒤 [게시] 선택', async () => {
    await 화면.설문켜기();
    await 화면.설문채우기('가', '나');
    await 화면.게시억지로누르기();
    const 떴다 = await 화면.알림('빈 게시물은 게시할 수 없습니다.').waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('"빈 게시물은 게시할 수 없습니다." 문구가 노출된다', 떴다, true);
  });
});
