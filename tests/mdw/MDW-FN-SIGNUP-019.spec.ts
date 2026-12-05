import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 가입이름 } from './helpers/account.helper.js';
import { 이메일도메인차단, 이메일도메인차단풀기 } from './helpers/account-admin.helper.js';
import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 가입화면 } from './pages/sign-up.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-SIGNUP-019',
  name: '[가입] 화면 차단된 도메인 이메일로 [등록하기] 선택 시 "허용되지 않은 이메일 제공자입니다" 문구가 노출된다',
  precondition: ['관리자가 차단한 이메일 도메인'],
  techniques: ['동등 분할'],
  params: z.object({
    차단도메인: z.string().describe('차단할 이메일 도메인 — 메일 서버가 있고 테스트 계정이 쓰지 않는 도메인').default('gmail.com'),
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 가입화면(page);
  const 이름 = 가입이름();
  const 도메인 = params.차단도메인;
  let 차단함 = false;

  try {
    await test.step('관리자가 이메일 도메인 차단', async () => {
      await 이메일도메인차단(page, params.adminId, params.adminPassword, 도메인);
      차단함 = true;
    });

    await test.step('[가입] 화면 진입', async () => {
      await 한국어화면(page);
      await 화면.열기();
      await verify('[가입] 화면이 노출된다', await 화면.등록하기.isVisible(), true, { blocker: true });
    });

    await test.step('차단된 도메인 이메일로 [등록하기] 선택', async () => {
      await 화면.기다렸다등록({ 사용자명: 이름, 이메일: `${이름}@${도메인}`, 암호: 'Tc1!signup-ok', 암호확인: 'Tc1!signup-ok', 동의: true });
      await verify('"허용되지 않은 이메일 제공자입니다" 문구가 노출된다', await 화면.문구('허용되지 않은 이메일 제공자입니다').isVisible(), true);
    });
  } finally {
    if (차단함) await 이메일도메인차단풀기(page, params.adminId, params.adminPassword, 도메인);
  }
});
