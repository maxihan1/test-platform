import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어로보기 } from './helpers/page-setup.helper.js';
import { IP헤더, 시험IP, 한도까지보내기, 한도문구 } from './helpers/rate-limit.helper.js';
import { 로그인화면계정 } from './pages/signin-accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ERROR-012',
  name: '로그인 한도를 넘긴 IP 로 [로그인] 버튼 선택 시 429 "요청 횟수 제한에 도달했습니다"가 노출된다',
  platforms: ['desktop'],
  precondition: ['같은 IP 로 5분 안에 로그인 요청 25번을 보낸 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 로그인화면계정(page);
  const 머리 = IP헤더(시험IP());

  await test.step('같은 IP 로 로그인 요청 25번 보내기', async () => {
    const 결과 = await 한도까지보내기(24, 300, () => page.request.post('/auth/sign_in', { headers: 머리, form: { 'user[password]': 'wrong-password' }, maxRedirects: 0 }), 15);
    await verify('25번째 로그인 요청까지 제한되지 않는다', 결과.안에서제한된수 === 0 && 결과.넘긴상태 !== 429, true, { blocker: true });
  });

  await test.step('로그인 한도를 넘긴 IP 로 [로그인] 버튼 선택', async () => {
    await 한국어로보기(page);
    await page.context().setExtraHTTPHeaders({ 'Accept-Language': 'ko-KR,ko;q=0.9', ...머리 });
    await 화면.열기();
    const 응답 = page.waitForResponse((r) => r.request().method() === 'POST' && new URL(r.url()).pathname === 로그인화면계정.주소);
    await 화면.로그인하기(`mdo-limit-${Date.now().toString(36)}@maxihan.com`, 'wrong-password');
    const 상태 = await verify('응답 코드가 429 다', (await 응답).status(), 429);
    const 문구 = await verify('"요청 횟수 제한에 도달했습니다" 문구가 노출된다', await 화면.화면글(), 한도문구);
    await verify('429 "요청 횟수 제한에 도달했습니다"가 노출된다', 상태 && 문구, true);
  });
});
