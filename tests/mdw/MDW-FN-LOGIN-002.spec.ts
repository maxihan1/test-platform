import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 로그인화면 } from './pages/sign-in.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-LOGIN-002',
  name: '주소창에 /settings/preferences 입력 후 이동 시 "계속 하려면 로그인을 해야 합니다." 문구와 함께 로그인 화면으로 이동한다',
  precondition: ['비로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 로그인화면(page);

  await test.step('주소창에 /settings/preferences 입력 후 이동', async () => {
    await 한국어화면(page);
    await 화면.주소열기('/settings/preferences');
    const 떴다 = await 화면.로그인.waitFor({ timeout: 10_000 }).then(() => true, () => false);
    const 문구 = await verify('"계속 하려면 로그인을 해야 합니다." 문구가 노출된다', await 화면.문구('계속 하려면 로그인을 해야 합니다.').isVisible(), true);
    const 이동 = await verify('[로그인] 화면이 노출된다', 떴다 && 화면.경로() === '/auth/sign_in', true);
    await verify('"계속 하려면 로그인을 해야 합니다." 문구와 함께 로그인 화면으로 이동한다', 문구 && 이동, true);
  });
});
