import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 가입화면 } from './pages/sign-up.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-SIGNUP-002',
  name: '[가입] 화면 로고 선택 시 /explore 화면으로 이동한다',
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 가입화면(page);

  await test.step('[가입] 화면 진입', async () => {
    await 한국어화면(page);
    await 화면.열기();
    await verify('[가입] 화면이 노출된다', await 화면.등록하기.isVisible(), true, { blocker: true });
  });

  await test.step('[가입] 화면 머리 로고 선택', async () => {
    await 화면.로고누르기();
    await verify('[가입] 화면 로고 선택 시 /explore 화면으로 이동한다', 화면.경로().startsWith('/explore'), true);
  });
});
