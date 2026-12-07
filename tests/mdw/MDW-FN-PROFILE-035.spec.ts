import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PROFILE-035',
  name: 'hana_photo 프로필 주소 진입 시 hana_photo 프로필이 로그인 없이 표시된다',
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 프로필동작화면(page);

  await test.step('hana_photo 프로필 주소 진입', async () => {
    await 한국어화면(page);
    await 화면.열어보기('hana_photo');
    await verify('hana_photo 프로필이 로그인 없이 표시된다', await 화면.이름.isVisible(), true);
  });
});
