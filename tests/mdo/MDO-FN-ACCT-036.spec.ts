import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정지우기 } from './helpers/admin-api.helper.js';
import { 새창열기, 확인된계정만들기 } from './helpers/account-prep.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 확인창답하기 } from './helpers/page-setup.helper.js';
import { type 만든계정 } from './helpers/signup.helper.js';
import { 계정상세화면 } from './pages/account-detail.page.js';
import { 로그인화면계정 } from './pages/signin-accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACCT-036',
  name: '그 계정의 원래 암호로 로그인 시도 시 로그인되지 않고 로그인 화면에 머문다',
  platforms: ['desktop', 'mobile'],
  precondition: ['케이스가 만든 신규 로컬 계정의 암호 초기화 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 상세 = new 계정상세화면(page);
  let 계정: 만든계정 | undefined;

  try {
    await test.step('신규 로컬 계정 암호 초기화', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 확인된계정만들기(page);
      await 상세.열기(계정.번호);
      await 확인창답하기(page, true);
      await 상세.조치누르기('암호 초기화');
      await verify('그 계정 상세 제목이 노출된다', (await 상세.틀.제목.innerText()).trim(), 계정.아이디, { blocker: true });
    });

    await test.step('그 계정의 원래 암호로 로그인 시도', async () => {
      const 창 = await 새창열기(page);
      try {
        const 로그인 = new 로그인화면계정(창);
        await 로그인.열기();
        await 로그인.로그인하기(계정?.이메일 ?? '', 계정?.암호 ?? '');
        await verify('로그인되지 않고 로그인 화면에 머문다', 로그인.경로(), '/auth/sign_in');
      } finally {
        await 창.context().close();
      }
    });
  } finally {
    if (계정 !== undefined) await 계정지우기(page, 계정.번호);
  }
});
