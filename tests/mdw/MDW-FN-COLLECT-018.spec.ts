import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 신규계정만들기 } from './helpers/account-admin.helper.js';
import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 컬렉션지우기 } from './helpers/list-data.helper.js';
import { 프로필값바꾸기 } from './helpers/profile-data.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 컬렉션만들기화면 } from './pages/collection-new.page.js';
import { 컬렉션화면 } from './pages/collection.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COLLECT-018',
  name: '일반 회원이 발견하기 추천을 켠 신규 가입 계정을 컬렉션에 추가 시 컬렉션 계정 목록에 그 계정이 표시된다',
  precondition: ['발견하기 추천을 켠 신규 가입 계정'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 만들기 = new 컬렉션만들기화면(page);
  const 컬렉션 = new 컬렉션화면(page);
  const 머리 = 'MDW-FN-COLLECT-018';
  let 사용자명 = '';

  try {
    await test.step('신규 가입 계정의 발견하기 추천 켜기', async () => {
      const 계정 = await 신규계정만들기(page, params.adminId, params.adminPassword);
      사용자명 = 계정.사용자명;
      const 새창 = await 다른계정새창(page, 계정.이메일, 계정.암호, true);
      try {
        const 바뀐 = await 프로필값바꾸기(새창, { discoverable: true });
        await verify('발견하기 추천이 켜진다', 바뀐.discoverable, true, { blocker: true });
      } finally {
        await 새창.context().close();
      }
    });

    await test.step('일반 회원이 그 계정을 컬렉션에 추가', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
      await 컬렉션지우기(page, 머리);
      await 만들기.열기();
      await 만들기.계정추가(사용자명, 사용자명);
      await 만들기.다음단계로();
      await 만들기.칸채우기(만들기.이름칸, 머리);
      await 만들기.만들기누르기();
      await verify('컬렉션 계정 목록에 그 계정이 표시된다', await 나타났나(컬렉션.계정(사용자명)), true);
    });
  } finally {
    await 컬렉션지우기(page, 머리);
  }
});
