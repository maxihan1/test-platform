import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 가입이름 } from './helpers/account.helper.js';
import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 가입화면 } from './pages/sign-up.page.js';
import { 수신함확인화면 } from './pages/auth-setup.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-SIGNUP-021',
  name: '[가입] 화면 320자 이메일로 가입 요청 시 이메일 칸 길이 오류 없이 "수신함 확인하기" 화면으로 이동한다',
  precondition: ['비로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    이메일길이: z.number().int().describe('이메일 글자 수 — 20~320자').default(320),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 가입화면(page);
  const 수신함 = new 수신함확인화면(page);
  const 이름 = 가입이름();
  const 뒤 = '@maxihan.com';
  const 이메일 = `${이름}_`.padEnd(params.이메일길이 - 뒤.length, 'x') + 뒤;

  await test.step('[가입] 화면 진입', async () => {
    await 한국어화면(page);
    await 화면.열기();
    await verify('[가입] 화면이 노출된다', await 화면.등록하기.isVisible(), true, { blocker: true });
  });

  await test.step('320자 이메일로 가입 요청', async () => {
    await 화면.기다렸다등록({ 사용자명: 이름, 이메일: 이메일, 암호: 'Tc1!signup-ok', 암호확인: 'Tc1!signup-ok', 동의: true });
    const 이동 = await 수신함.제목.waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('이메일 칸 길이 오류 없이 "수신함 확인하기" 화면으로 이동한다', 이동, true);
  });
});
