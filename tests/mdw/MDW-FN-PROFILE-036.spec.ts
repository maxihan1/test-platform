import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PROFILE-036',
  name: 'hana_photo 프로필 [⋯] 선택 시 로그인 안내 창 없이 [링크 복사하기] 항목이 노출된다',
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 프로필동작화면(page);

  await test.step('비로그인으로 hana_photo 프로필 진입', async () => {
    await 한국어화면(page);
    await 화면.열기('hana_photo');
    await verify('[⋯] 메뉴 버튼이 노출된다', await 화면.메뉴.isVisible(), true, { blocker: true });
  });

  await test.step('hana_photo 프로필 [⋯] 선택', async () => {
    await 화면.메뉴열기();
    const 안내 = await verify('로그인 안내 창이 노출되지 않는다', await 화면.로그인안내창.isVisible(), false);
    const 복사 = await verify('[링크 복사하기] 항목이 노출된다', await 화면.메뉴항목('링크 복사하기').isVisible(), true);
    await verify('로그인 안내 창 없이 [링크 복사하기] 항목이 노출된다', 안내 && 복사, true);
  });
});
