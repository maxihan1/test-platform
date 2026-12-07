import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 응답바꾸기 } from './helpers/mock.helper.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COMPOSE-054',
  name: '글 게시 응답 500 상태에서 [게시] 버튼 선택 시 화면이 깨지지 않고 오류 알림이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  techniques: ['오류 추정'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 작성화면(page);
  let 풀기: (() => Promise<void>) | undefined;

  try {
    await test.step('일반 회원 로그인 후 [홈] 화면 진입', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 화면.열기();
      await verify('작성 상자가 노출된다', await 화면.본문입력칸.isVisible(), true, { blocker: true });
    });

    await test.step('글 게시 응답 500 상태에서 [게시] 버튼 선택', async () => {
      풀기 = await 응답바꾸기(page, (주소, 메서드) => 메서드 === 'POST' && /^\/api\/v1\/statuses$/.test(주소.pathname), { 상태: 500, json: { error: 'Internal Server Error' } });
      await 화면.쓰기('MDW-FN-COMPOSE-054 서버 실패');
      await 화면.게시누르기();
      const 알림뜸 = await 화면.알림뜰때까지(10_000);
      const 화면유지 = await verify('화면이 깨지지 않는다', await 화면.본문입력칸.isVisible(), true);
      const 알림 = await verify('오류 알림이 노출된다', 알림뜸, true);
      await verify('화면이 깨지지 않고 오류 알림이 노출된다', 화면유지 && 알림, true);
    });
  } finally {
    if (풀기) await 풀기();
  }
});
