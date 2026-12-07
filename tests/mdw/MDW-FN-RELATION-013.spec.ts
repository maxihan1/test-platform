import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 프로필책자화면 } from './pages/directory.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-RELATION-013',
  name: '비로그인으로 [프로필 책자] 진입 시 promo_lee 계정 카드가 표시되지 않는다',
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 책자 = new 프로필책자화면(page);

  await test.step('[프로필 책자] 진입', async () => {
    await 한국어화면(page);
    await 책자.열기();
    await verify('promo_lee 계정 카드가 표시되지 않는다', await 책자.카드('promo_lee').isVisible(), false);
  });
});
