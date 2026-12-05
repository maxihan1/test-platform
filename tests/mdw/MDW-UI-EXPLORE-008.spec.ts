import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 프로필책자화면 } from './pages/directory.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-EXPLORE-008',
  name: '주소에 order=new 가 붙는다',
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 프로필책자화면(page);

  await test.step('[프로필 책자] 화면 진입', async () => {
    await 한국어화면(page);
    await 화면.열기();
    await verify('[새로운 사람들] 필터가 노출된다', await 화면.필터글('새로운 사람들').isVisible(), true, { blocker: true });
  });

  await test.step('[프로필 책자] [새로운 사람들] 필터 선택', async () => {
    await 화면.필터선택('새로운 사람들');
    await verify('주소에 order=new 가 붙는다', 화면.현재주소().searchParams.get('order'), 'new');
  });
});
