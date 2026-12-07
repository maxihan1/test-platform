import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 알림화면 } from './pages/notifications.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ERROR-002',
  name: '주소창에 /notifications 입력 후 이동 시 "이 정보에 접근하려면 로그인을 해야 합니다." 문구가 노출된다',
  precondition: ['비로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 알림화면(page);

  await test.step('주소창에 /notifications 입력 후 이동', async () => {
    await 한국어화면(page);
    await 화면.비로그인열기();
    const 떴다 = await 화면.로그인안내.waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('"이 정보에 접근하려면 로그인을 해야 합니다." 문구가 노출된다', 떴다, true);
  });
});
