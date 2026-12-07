import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 리스트만들기화면 } from './pages/list-new.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-LIST-002',
  name: '리스트 이름에 30자 입력 시 리스트 이름 입력칸에 30자가 입력된다',
  precondition: ['일반 회원 로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    글자수: z.number().int().min(1).max(30).describe('리스트 이름 글자 수 — 30자 이하').default(30),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 만들기 = new 리스트만들기화면(page);

  await test.step('일반 회원 로그인 후 리스트 만들기 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 만들기.열기();
    await verify('리스트 이름 입력칸이 노출된다', await 만들기.이름칸.isVisible(), true, { blocker: true });
  });

  await test.step('리스트 이름에 30자 입력', async () => {
    await 만들기.이름입력('가'.repeat(params.글자수));
    await verify('리스트 이름 입력칸에 30자가 입력된다', await 만들기.이름길이(), params.글자수);
  });
});
