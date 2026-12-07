import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 프로필책자화면 } from './pages/directory.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-EXPLORE-011',
  name: '[프로필 책자] 화면 진입 시 발견 가능으로 설정한 hana_photo 계정 카드가 표시된다',
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 프로필책자화면(page);

  await test.step('[프로필 책자] 화면 진입', async () => {
    await 한국어화면(page);
    await 화면.열기();
    await verify('발견 가능으로 설정한 hana_photo 계정 카드가 표시된다', await 화면.카드('hana_photo').isVisible(), true);
  });
});
