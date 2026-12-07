import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 해시태그화면 } from './pages/tag.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-EXPLORE-003',
  name: '임베드 코드 창이 노출된다',
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 해시태그화면(page);

  await test.step('#오늘의사진 해시태그 화면 진입', async () => {
    await 한국어화면(page);
    await 화면.열기('오늘의사진');
    await 화면.글들.글('남산 야경').끌어오기();
    await verify('hana_photo 글이 노출된다', await 화면.글들.글('남산 야경').답장.isVisible(), true, { blocker: true });
  });

  await test.step('글 [자세히] 메뉴 [임베드 코드 받기] 선택', async () => {
    await 화면.글메뉴항목선택('남산 야경', '임베드 코드 받기');
    const 떴다 = await 화면.뜬창.상자.waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('임베드 코드 창이 노출된다', 떴다, true);
  });
});
