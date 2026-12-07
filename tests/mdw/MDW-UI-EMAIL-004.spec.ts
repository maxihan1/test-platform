import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 암호재설정화면 } from './pages/password.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-EMAIL-004',
  name: '[이메일 주소] 입력칸과 [암호 재설정] 버튼이 노출된다',
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 암호재설정화면(page);

  await test.step('[암호 재설정] 화면 진입', async () => {
    await 한국어화면(page);
    await 화면.열기();
    const 칸 = await verify('[이메일 주소] 입력칸이 노출된다', await 화면.이메일.isVisible(), true);
    const 버튼 = await verify('[암호 재설정] 버튼이 노출된다', await 화면.재설정.isVisible(), true);
    await verify('[이메일 주소] 입력칸과 [암호 재설정] 버튼이 노출된다', 칸 && 버튼, true);
  });
});
