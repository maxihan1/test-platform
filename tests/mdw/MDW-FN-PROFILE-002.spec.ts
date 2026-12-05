import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 신규계정만들기 } from './helpers/account-admin.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PROFILE-002',
  name: '자기소개 없는 신규 가입 계정 프로필 진입 시 프로필에 "제공된 설명이 없습니다." 문구가 노출되지 않는다',
  precondition: ['신규 가입 계정이 있는 일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 프로필동작화면(page);
  let 사용자명 = '';

  await test.step('신규 가입 계정 생성 후 일반 회원 로그인', async () => {
    사용자명 = (await 신규계정만들기(page, params.adminId, params.adminPassword)).사용자명;
    await 로그인하기(page, params.userId, params.userPassword);
    await 화면.열기(사용자명);
    await verify('신규 가입 계정 프로필 화면이 노출된다', await 화면.이름.isVisible(), true, { blocker: true });
  });

  await test.step('자기소개 없는 신규 가입 계정 프로필 진입', async () => {
    await 화면.글그려질때까지();
    await verify('프로필에 "제공된 설명이 없습니다." 문구가 노출되지 않는다', await 화면.문구('제공된 설명이 없습니다.').isVisible(), false);
  });
});
