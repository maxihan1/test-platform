import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 유행중화면 } from './pages/explore.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-EXPLORE-003',
  name: '[유행 중] 화면 진입 시 유행 글이 1건 이상 표시된다',
  precondition: ['비로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 유행중화면(page);

  await test.step('[유행 중] 화면 진입', async () => {
    await 한국어화면(page);
    await 화면.비어도열기();
    await verify('유행 글이 1건 이상 표시된다', (await 화면.글들.모두.count()) >= 1, true);
  });
});
