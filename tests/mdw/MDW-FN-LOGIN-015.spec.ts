import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import type { 새계정 } from './helpers/account.helper.js';
import { 신규계정만들기 } from './helpers/account-admin.helper.js';
import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 로그인화면 } from './pages/sign-in.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-LOGIN-015',
  name: '[로그인] 화면 틀린 암호로 [로그인] 버튼 3회 선택 시 "계정이 잠겼습니다." 문구가 노출되지 않는다',
  precondition: ['비로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 로그인화면(page);
  let 계정: 새계정 | undefined;

  await test.step('신규 가입 계정 만들기', async () => {
    계정 = await 신규계정만들기(page, params.adminId, params.adminPassword);
  });

  await test.step('[로그인] 화면 진입', async () => {
    await 한국어화면(page);
    await 화면.열기();
    await verify('[로그인] 화면이 노출된다', await 화면.로그인.isVisible(), true, { blocker: true });
  });

  await test.step('틀린 암호로 [로그인] 버튼 3회 선택', async () => {
    if (!계정) throw new Error('신규 가입 계정이 없다');
    for (let 회 = 1; 회 <= 3; 회 += 1) {
      await 화면.로그인하고결과기다리기(계정.이메일, `${계정.암호}-wrong`);
    }
    await verify('"계정이 잠겼습니다." 문구가 노출되지 않는다', await 화면.문구('계정이 잠겼습니다.').isVisible(), false);
  });
});
