import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 개인정보처리방침화면 } from './pages/privacy-policy.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-ABOUT-006',
  name: '방침 본문과 "에 마지막으로 업데이트됨"이 노출된다',
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 개인정보처리방침화면(page);

  await test.step('/privacy-policy 진입', async () => {
    await 한국어화면(page);
    await 화면.열기();
    const 본문 = await verify('방침 본문이 노출된다', await 화면.방침본문.isVisible(), true);
    const 갱신일 = await verify('"에 마지막으로 업데이트됨"이 노출된다', await 화면.갱신일.isVisible(), true);
    await verify('방침 본문과 "에 마지막으로 업데이트됨"이 노출된다', 본문 && 갱신일, true);
  });
});
