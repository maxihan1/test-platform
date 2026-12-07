import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 가입이름 } from './helpers/account.helper.js';
import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 가입화면 } from './pages/sign-up.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-SIGNUP-012',
  name: '[가입] 화면 [사용자명]에 "admin" 입력 후 [등록하기] 선택 시 "예약되어 있습니다" 문구가 노출된다',
  precondition: ['비로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    사용자명: z.string().describe('사용자명 — 서버가 예약해 둔 이름').default('admin'),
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

  await test.step('[사용자명]에 "admin" 입력 후 [등록하기] 선택', async () => {
    await 화면.기다렸다등록({ 사용자명: params.사용자명, 이메일: `${이름}@maxihan.com`, 암호: 'Tc1!signup-ok', 암호확인: 'Tc1!signup-ok', 동의: true });
    await verify('"예약되어 있습니다" 문구가 노출된다', await 화면.문구('예약되어 있습니다').isVisible(), true);
  });
});
