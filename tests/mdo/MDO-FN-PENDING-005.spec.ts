import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정지우기 } from './helpers/admin-api.helper.js';
import { 새창열기, 확인된승인대기계정만들기 } from './helpers/account-prep.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { type 만든계정 } from './helpers/signup.helper.js';
import { 계정설정화면계정 } from './pages/auth-edit-accounts.page.js';
import { 로그인화면계정 } from './pages/signin-accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-PENDING-005',
  name: '그 계정으로 로그인 시 "당신의 가입 신청은 스태프의 검사를 위해 대기 중입니다." 안내가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['케이스가 만든 이메일 확인된 승인 대기 계정'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  let 계정: 만든계정 | undefined;

  try {
    await test.step('이메일 확인된 승인 대기 계정 준비', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 확인된승인대기계정만들기(page);
      await verify('승인 대기 계정 번호가 만들어진다', 계정.번호 !== '', true, { blocker: true });
    });

    await test.step('그 계정으로 로그인', async () => {
      const 창 = await 새창열기(page);
      try {
        const 로그인 = new 로그인화면계정(창);
        const 설정 = new 계정설정화면계정(창);
        await 로그인.열기();
        await 로그인.로그인하기(계정?.이메일 ?? '', 계정?.암호 ?? '');
        await verify('"당신의 가입 신청은 스태프의 검사를 위해 대기 중입니다." 안내가 노출된다', await 설정.알림.글('당신의 가입 신청은 스태프의 검사를 위해 대기 중입니다.').isVisible(), true);
      } finally {
        await 창.context().close();
      }
    });
  } finally {
    if (계정 !== undefined) await 계정지우기(page, 계정.번호);
  }
});
