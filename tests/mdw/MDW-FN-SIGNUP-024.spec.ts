import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 가입이름 } from './helpers/account.helper.js';
import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 가입화면 } from './pages/sign-up.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-SIGNUP-024',
  name: '[가입] 화면 [가입] 화면 진입 후 3초 안에 [등록하기] 선택 시 "너무 빠르게 양식이 제출되었습니다, 다시 시도하세요." 문구가 노출된다',
  precondition: ['비로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 가입화면(page);
  const 이름 = 가입이름();

  await test.step('[가입] 화면 진입', async () => {
    await 한국어화면(page);
    await 화면.열기();
    await verify('[가입] 화면이 노출된다', await 화면.등록하기.isVisible(), true, { blocker: true });
  });

  await test.step('[가입] 화면 진입 후 3초 안에 [등록하기] 선택', async () => {
    await 화면.바로등록({ 사용자명: 이름, 이메일: `${이름}@maxihan.com`, 암호: 'Tc1!signup-ok', 암호확인: 'Tc1!signup-ok', 동의: true });
    await verify('"너무 빠르게 양식이 제출되었습니다, 다시 시도하세요." 문구가 노출된다', await 화면.문구('너무 빠르게 양식이 제출되었습니다, 다시 시도하세요.').isVisible(), true);
  });
});
