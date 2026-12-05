import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 가입이름 } from './helpers/account.helper.js';
import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 가입화면 } from './pages/sign-up.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-SIGNUP-014',
  name: '[가입] 화면 [사용자명]에 "QA_USER1" 입력 후 [등록하기] 선택 시 사용자명 칸 아래 오류와 상단 오류 목록이 노출된다',
  precondition: ['비로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 가입화면(page);
  const 이름 = 가입이름();
  const 있는사용자명 = (params.userId ?? '').split('@')[0]?.toUpperCase() ?? '';

  await test.step('[가입] 화면 진입', async () => {
    await 한국어화면(page);
    await 화면.열기();
    await verify('[가입] 화면이 노출된다', await 화면.등록하기.isVisible(), true, { blocker: true });
    await verify('이미 가입된 사용자명이 준비된다', 있는사용자명 !== '', true, { blocker: true });
  });

  await test.step('[사용자명]에 "QA_USER1" 입력 후 [등록하기] 선택', async () => {
    await 화면.기다렸다검사없이등록({ 사용자명: 있는사용자명, 이메일: `${이름}@maxihan.com`, 암호: 'Tc1!signup-ok', 암호확인: 'Tc1!signup-ok', 동의: true });
    const 확인1 = await verify('사용자명 칸 아래 오류가 노출된다', await 화면.칸아래오류있음(화면.사용자명), true);
    const 확인2 = await verify('상단 오류 목록이 노출된다', await 화면.상단오류().isVisible(), true);
    await verify('사용자명 칸 아래 오류와 상단 오류 목록이 노출된다', 확인1 && 확인2, true);
  });
});
