import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 유행중화면 } from './pages/explore.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-EXPLORE-001',
  name: '/explore/tags 화면으로 이동한다',
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 유행중화면(page);

  await test.step('[유행 중] 화면 진입', async () => {
    await 한국어화면(page);
    await 화면.비어도열기();
    await verify('[해시태그] 탭이 노출된다', await 화면.탭('해시태그').isVisible(), true, { blocker: true });
  });

  await test.step('[유행 중] 화면 [해시태그] 탭 선택', async () => {
    await 화면.탭선택('해시태그', '/explore/tags');
    await verify('/explore/tags 화면으로 이동한다', 화면.주소경로(), '/explore/tags');
  });
});
