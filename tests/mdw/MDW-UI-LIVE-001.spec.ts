import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 실시간피드화면 } from './pages/live.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-LIVE-001',
  name: '/public/remote 화면으로 이동한다',
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 실시간피드화면(page);

  await test.step('[실시간 피드] 화면 진입', async () => {
    await 한국어화면(page);
    await 화면.열기();
    await verify('[다른 서버] 탭이 노출된다', await 화면.탭('다른 서버').isVisible(), true, { blocker: true });
  });

  await test.step('[실시간 피드] 화면 [다른 서버] 탭 선택', async () => {
    await 화면.탭선택하고기다리기('다른 서버');
    await verify('/public/remote 화면으로 이동한다', 화면.주소경로(), '/public/remote');
  });
});
