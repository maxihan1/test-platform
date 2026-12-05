import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정응답고치기 } from './helpers/mock.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PROFILE-001',
  name: '고인의 계정 프로필 진입 시 "고인의 계정입니다." 배너가 노출된다',
  precondition: ['일반 회원 로그인 상태', '고인 계정 응답 모킹'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 프로필동작화면(page);
  let 풀기: (() => Promise<void>) | undefined;

  try {
    await test.step('일반 회원 로그인 후 고인 계정 응답 모킹', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
      풀기 = await 계정응답고치기(page, 'jiho_cafe', { memorial: true });
      await verify('고인 계정 응답 모킹이 걸린다', 풀기 !== undefined, true, { blocker: true });
    });

    await test.step('고인의 계정 프로필 진입', async () => {
      await 화면.열어보기('jiho_cafe');
      await verify('"고인의 계정입니다." 배너가 노출된다', await 나타났나(화면.문구('고인의 계정입니다.')), true);
    });
  } finally {
    if (풀기) await 풀기();
  }
});
