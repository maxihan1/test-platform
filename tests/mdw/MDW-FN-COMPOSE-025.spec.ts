import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 그림파일 } from './helpers/media-file.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COMPOSE-025',
  name: '대체 텍스트에 10,001자 입력 시 대체 텍스트 입력칸에 10,000자까지만 입력된다',
  precondition: ['이미지를 첨부한 작성 상자'],
  techniques: ['경계값 분석'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    글자수: z.number().int().describe('대체 텍스트 글자 수 — 10,001~12,000자').default(10001),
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

  await test.step('이미지 첨부', async () => {
    await 화면.첨부하기([그림파일()]);
    await 화면.첨부될때까지(1);
    await verify('첨부가 작성 상자에 표시된다', await 화면.첨부수정들.count(), 1, { blocker: true });
  });

  await test.step('대체 텍스트에 10,001자 입력', async () => {
    await 화면.대체텍스트창열기();
    await 화면.대체텍스트쓰기('가'.repeat(params.글자수));
    await verify('대체 텍스트 입력칸에 10,000자까지만 입력된다', await 화면.대체텍스트길이(), 10000);
  });
});
