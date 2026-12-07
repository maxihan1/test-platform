import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 가입이름 } from './helpers/account.helper.js';
import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 로그인화면 } from './pages/sign-in.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-LOGIN-010',
  name: '[로그인] 화면 없는 이메일로 [로그인] 버튼 선택 시 "올바르지 않은 이메일 주소 혹은 암호입니다." 문구가 노출된다',
  precondition: ['비로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 로그인화면(page);

  await test.step('[로그인] 화면 진입', async () => {
    await 한국어화면(page);
    await 화면.열기();
    await verify('[로그인] 화면이 노출된다', await 화면.로그인.isVisible(), true, { blocker: true });
  });

  await test.step('없는 이메일로 [로그인] 버튼 선택', async () => {
    await 화면.로그인하고결과기다리기(`${가입이름()}@maxihan.com`, 'Tc1!nobody-here');
    await verify('"올바르지 않은 이메일 주소 혹은 암호입니다." 문구가 노출된다', await 화면.문구('올바르지 않은 이메일 주소 혹은 암호입니다.').isVisible(), true);
  });
});
