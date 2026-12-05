import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 암호재설정화면 } from './pages/password.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-EMAIL-005',
  name: '틀린 토큰의 [새 암호 설정] 주소 진입 시 "암호 리셋 토큰이 올바르지 못하거나 기간이 만료되었습니다. 다시 요청해주세요." 문구가 노출된다',
  precondition: ['비로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 암호재설정화면(page);

  await test.step('틀린 토큰의 [새 암호 설정] 주소 진입', async () => {
    await 한국어화면(page);
    await 화면.새암호주소열기(`tc-wrong-${Date.now().toString(36)}`);
    await verify('"암호 리셋 토큰이 올바르지 못하거나 기간이 만료되었습니다. 다시 요청해주세요." 문구가 노출된다', await 화면.문구('암호 리셋 토큰이 올바르지 못하거나 기간이 만료되었습니다. 다시 요청해주세요.').isVisible(), true);
  });
});
