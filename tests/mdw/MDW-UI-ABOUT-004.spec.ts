import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 정보화면 } from './pages/about.page.js';
import { 실시간피드화면 } from './pages/live.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-ABOUT-004',
  name: '/about 화면으로 이동한다',
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 피드 = new 실시간피드화면(page);
  const 정보 = new 정보화면(page);

  await test.step('[실시간 피드] 화면 진입', async () => {
    await 한국어화면(page);
    await 피드.열기();
    await verify('서버 배너 [이 서버에 대한 더 많은 정보] 링크가 노출된다', await 정보.서버배너정보링크.isVisible(), true, { blocker: true });
  });

  await test.step('서버 배너 [이 서버에 대한 더 많은 정보] 선택', async () => {
    await 정보.서버배너정보선택();
    await verify('/about 화면으로 이동한다', 정보.주소경로(), '/about');
  });
});
