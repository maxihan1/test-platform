import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 가입이름 } from './helpers/account.helper.js';
import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 가입화면 } from './pages/sign-up.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-SIGNUP-023',
  name: '[가입] 화면 [이메일 주소]에 "tc_signup.maxihan.com" 입력 후 [등록하기] 선택 시 가입되지 않고 [가입] 화면에 남는다',
  precondition: ['비로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    이메일: z.string().describe('이메일 주소 — @ 가 없는 값').default('tc_signup.maxihan.com'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 가입화면(page);
  const 이름 = 가입이름();

  await test.step('[가입] 화면 진입', async () => {
    await 한국어화면(page);
    await 화면.열기();
    await verify('[가입] 화면이 노출된다', await 화면.등록하기.isVisible(), true, { blocker: true });
  });

  await test.step('[이메일 주소]에 "tc_signup.maxihan.com" 입력 후 [등록하기] 선택', async () => {
    const 안나감 = await verify('가입되지 않는다', await 화면.기다렸다등록하고요청없었나({ 사용자명: 이름, 이메일: params.이메일, 암호: 'Tc1!signup-ok', 암호확인: 'Tc1!signup-ok', 동의: true }), true);
    const 남음 = await verify('[가입] 화면에 남는다', 화면.경로(), '/auth/sign_up');
    await verify('가입되지 않고 [가입] 화면에 남는다', 안나감 && 남음, true);
  });
});
