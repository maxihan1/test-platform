import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 오류화면 } from './pages/error.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ERROR-018',
  name: '보안 검증 토큰 없이 로그인 폼 제출 시 422 화면 "보안 검증에 실패했습니다. 쿠키를 차단했나요?"가 노출된다',
  precondition: ['비로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 오류화면(page);

  await test.step('보안 검증 토큰 없이 로그인 폼 제출', async () => {
    await 한국어화면(page);
    const 상태 = await 화면.토큰없이로그인제출('tc-csrf-check@maxihan.com', 'tc-not-a-password');
    const 코드 = await verify('422 화면이 노출된다', 상태, 422);
    const 문구 = await verify('"보안 검증에 실패했습니다. 쿠키를 차단했나요?"가 노출된다', await 화면.문구('보안 검증에 실패했습니다. 쿠키를 차단했나요?').isVisible(), true);
    await verify('422 화면 "보안 검증에 실패했습니다. 쿠키를 차단했나요?"가 노출된다', 코드 && 문구, true);
  });
});
