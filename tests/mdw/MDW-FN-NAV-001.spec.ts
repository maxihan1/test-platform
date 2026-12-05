import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 정보화면 } from './pages/about.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-NAV-001',
  name: '주소창에 /about 입력 후 이동 시 [정보] 화면이 로그인 화면으로 이동하지 않고 노출된다',
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 정보화면(page);

  await test.step('주소창에 /about 입력 후 이동', async () => {
    await 한국어화면(page);
    await 화면.열기();
    await verify('[정보] 화면이 로그인 화면으로 이동하지 않고 노출된다', await 화면.관리자줄.isVisible(), true);
  });
});
