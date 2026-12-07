import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정번호 } from './helpers/api.helper.js';
import { 신규계정만들기 } from './helpers/account-admin.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 컬렉션목록화면 } from './pages/collections.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COLLECT-002',
  name: '신규 가입 계정 컬렉션 화면 진입 시 "님은 아직 컬렉션을 생성하지 않았습니다." 문구가 노출된다',
  precondition: ['신규 가입 계정이 있는 일반 회원 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 목록 = new 컬렉션목록화면(page);
  let 사용자명 = '';

  await test.step('신규 가입 계정 생성 후 일반 회원 로그인', async () => {
    사용자명 = (await 신규계정만들기(page, params.adminId, params.adminPassword)).사용자명;
    await 로그인하기(page, params.userId, params.userPassword);
    await verify('신규 가입 계정이 있다', (await 계정번호(page, 사용자명)).length > 0, true, { blocker: true });
  });

  await test.step('신규 가입 계정 컬렉션 화면 진입', async () => {
    await 목록.열기(사용자명);
    await verify('"님은 아직 컬렉션을 생성하지 않았습니다." 문구가 노출된다', await 나타났나(목록.문구('님은 아직 컬렉션을 생성하지 않았습니다.')), true);
  });
});
