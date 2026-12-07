import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정번호 } from './helpers/api.helper.js';
import { 신규계정만들기 } from './helpers/account-admin.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PROFILE-015',
  name: '글이 없는 신규 가입 계정 프로필 진입 시 "이곳에는 게시물이 없습니다!" 문구가 노출된다',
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
  const 화면 = new 프로필동작화면(page);
  let 사용자명 = '';

  await test.step('신규 가입 계정 생성 후 일반 회원 로그인', async () => {
    사용자명 = (await 신규계정만들기(page, params.adminId, params.adminPassword)).사용자명;
    await 로그인하기(page, params.userId, params.userPassword);
    await verify('신규 가입 계정이 있다', (await 계정번호(page, 사용자명)).length > 0, true, { blocker: true });
  });

  await test.step('글이 없는 신규 가입 계정 프로필 진입', async () => {
    await 화면.열어보기(사용자명);
    await verify('"이곳에는 게시물이 없습니다!" 문구가 노출된다', await 나타났나(화면.빈글안내), true);
  });
});
