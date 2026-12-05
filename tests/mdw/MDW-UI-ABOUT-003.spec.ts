import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 정보화면 } from './pages/about.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-ABOUT-003',
  name: '"이 정보는 이 서버에서 사용할 수 없습니다." 문구가 노출된다',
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

  await test.step('[제한된 서버들] 펼침 선택', async () => {
    await 화면.제한된서버만펼치기();
    await verify('"이 정보는 이 서버에서 사용할 수 없습니다." 문구가 노출된다', await 화면.사용불가안내.isVisible(), true);
  });
});
