import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글지우기 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COMPOSE-048',
  name: '본문에 공백만 입력 후 [게시] 선택 시 "빈 게시물은 게시할 수 없습니다." 알림이 노출되고 게시되지 않는다',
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

  await test.step('본문에 공백만 입력 후 [게시] 선택', async () => {
    await 화면.쓰기('     ');
    await 화면.남은글자수기다리기('495');
    const 알림 = 화면.알림('빈 게시물은 게시할 수 없습니다.').waitFor({ timeout: 10_000 }).then(() => true, () => false);
    const 결과 = await 화면.게시하고응답기다리기(5_000);
    if (결과?.id) await 글지우기(page, 결과.id);
    await verify('"빈 게시물은 게시할 수 없습니다." 알림이 노출되고 게시되지 않는다', (await 알림) && 결과 === null, true);
  });
});
