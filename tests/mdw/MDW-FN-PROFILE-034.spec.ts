import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정번호 } from './helpers/api.helper.js';
import { 신규계정만들기 } from './helpers/account-admin.helper.js';
import { 팔로워목록화면 } from './pages/follow-list.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PROFILE-034',
  name: '신규 가입 계정 팔로워 목록 진입 시 "아직 아무도 이 사용자를 팔로우하고 있지 않습니다." 문구가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 목록 = new 팔로워목록화면(page);
  let 사용자명 = '';

  await test.step('신규 가입 계정 생성 후 일반 회원 로그인', async () => {
    사용자명 = (await 신규계정만들기(page, params.adminId, params.adminPassword)).사용자명;
    await 로그인하기(page, params.userId, params.userPassword);
    await verify('신규 가입 계정이 있다', (await 계정번호(page, 사용자명)).length > 0, true, { blocker: true });
  });

  await test.step('신규 가입 계정 팔로워 목록 진입', async () => {
    await 목록.팔로워열기(사용자명);
    await verify('"아직 아무도 이 사용자를 팔로우하고 있지 않습니다." 문구가 노출된다', await 목록.빈안내.isVisible(), true);
  });
});
