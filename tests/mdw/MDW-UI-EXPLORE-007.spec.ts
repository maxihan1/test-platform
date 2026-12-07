import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 프로필책자화면 } from './pages/directory.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-EXPLORE-007',
  name: '[최근 활동]과 [mastodon.maxihan.com에서만]이 선택된 상태로 노출된다',
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 프로필책자화면(page);

  await test.step('[프로필 책자] 화면 진입', async () => {
    await 한국어화면(page);
    await 화면.열기();
    const 최근활동 = await verify('[최근 활동]이 선택된 상태로 노출된다', await 화면.필터칸('최근 활동').isChecked(), true);
    const 이서버 = await verify('[mastodon.maxihan.com에서만]이 선택된 상태로 노출된다', await 화면.필터칸('mastodon.maxihan.com에서만').isChecked(), true);
    await verify('[최근 활동]과 [mastodon.maxihan.com에서만]이 선택된 상태로 노출된다', 최근활동 && 이서버, true);
  });
});
