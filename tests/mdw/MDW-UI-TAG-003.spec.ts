import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 해시태그화면 } from './pages/tag.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-TAG-003',
  name: '머리말에 [해시태그 팔로우] 단추가 노출되지 않는다',
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 해시태그화면(page);

  await test.step('#카페 해시태그 화면 진입', async () => {
    await 한국어화면(page);
    await 화면.열기('카페');
    await 화면.머리그려질때까지('카페');
    await verify('머리말에 [해시태그 팔로우] 단추가 노출되지 않는다', await 화면.팔로우.isVisible(), false);
  });
});
