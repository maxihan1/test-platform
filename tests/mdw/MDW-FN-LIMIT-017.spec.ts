import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { IP헤더, 시험IP, 한도까지보내기 } from './helpers/rate-limit.helper.js';
import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 로그인화면 } from './pages/sign-in.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-LIMIT-017',
  name: '로그인 한도를 넘긴 IP 로 [로그인] 화면 [로그인] 버튼 선택 시 "요청 횟수 제한에 도달했습니다" 문구가 노출된다',
  precondition: ['같은 IP 로 5분 안에 로그인 요청 25번을 보낸 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 로그인화면(page);
  const 머리 = IP헤더(시험IP());

  await test.step('같은 IP 로 로그인 요청 25번 보내기', async () => {
    const 결과 = await 한도까지보내기(24, 300, () => page.request.post('/auth/sign_in', { headers: 머리, form: { 'user[password]': 'wrong-password' }, maxRedirects: 0 }), 15);
    await verify('25번째 로그인 요청까지 제한되지 않는다', 결과.안에서제한된수 === 0 && 결과.넘긴상태 !== 429, true, { blocker: true });
  });

  await test.step('로그인 한도를 넘긴 IP 로 [로그인] 화면 [로그인] 버튼 선택', async () => {
    await page.context().setExtraHTTPHeaders(머리);
    await 한국어화면(page);
    await 화면.열기();
    await 화면.로그인하고결과기다리기(`mdw-limit-${Date.now().toString(36)}@maxihan.com`, 'wrong-password');
    await verify('"요청 횟수 제한에 도달했습니다" 문구가 노출된다', await 화면.화면글(), '요청 횟수 제한에 도달했습니다');
  });
});
