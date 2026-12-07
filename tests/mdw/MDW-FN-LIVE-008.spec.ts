import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 실시간피드화면 } from './pages/live.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-LIVE-008',
  name: '[실시간 피드] 화면 진입 시 피드를 켠 서버에서는 "이 피드는 서버 관리자에 의해 비활성화되었습니다." 문구가 노출되지 않는다',
  precondition: ['비로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 실시간피드화면(page);

  await test.step('[실시간 피드] 화면 진입', async () => {
    await 한국어화면(page);
    await 화면.열기();
    await verify('피드를 켠 서버에서는 "이 피드는 서버 관리자에 의해 비활성화되었습니다." 문구가 노출되지 않는다', await 화면.비활성안내.isVisible(), false);
  });
});
