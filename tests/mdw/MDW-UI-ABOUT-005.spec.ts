import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 정보화면 } from './pages/about.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-ABOUT-005',
  name: '[정보] 펼침 내용이 접힌다',
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 정보화면(page);

  await test.step('[정보] 화면 진입', async () => {
    await 한국어화면(page);
    await 화면.열기();
    await verify('[정보] 화면 관리자 줄이 노출된다', await 화면.관리자줄.isVisible(), true, { blocker: true });
  });

  await test.step('[정보] 펼침 선택', async () => {
    await 화면.정보펼침선택();
    const 접힘 = await 화면.사용불가안내.waitFor({ state: 'hidden', timeout: 10_000 }).then(() => true, () => false);
    await verify('[정보] 펼침 내용이 접힌다', 접힘, true);
  });
});
