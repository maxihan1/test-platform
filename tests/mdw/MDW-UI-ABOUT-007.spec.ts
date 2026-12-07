import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 정보화면 } from './pages/about.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-ABOUT-007',
  name: '[이용 약관] 링크가 노출되지 않는다',
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 정보화면(page);

  await test.step('[정보] 화면 진입', async () => {
    await 한국어화면(page);
    await 화면.열기();
    await verify('[이용 약관] 링크가 노출되지 않는다', await 화면.이용약관.isVisible(), false);
  });
});
