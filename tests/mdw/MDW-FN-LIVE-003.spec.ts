import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 실시간피드화면 } from './pages/live.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-LIVE-003',
  name: '[실시간 피드] 화면 [이 서버] 탭 진입 시 실시간 피드 글이 1건 이상 표시된다',
  precondition: ['비로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 실시간피드화면(page);

  await test.step('[실시간 피드] 화면 [이 서버] 탭 진입', async () => {
    await 한국어화면(page);
    await 화면.열기();
    await verify('실시간 피드 글이 1건 이상 표시된다', (await 화면.글들.모두.count()) >= 1, true);
  });
});
