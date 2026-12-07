import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 가입이름 } from './helpers/account.helper.js';
import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 로그인화면 } from './pages/sign-in.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-LOGIN-016',
  name: '[로그인] 화면 [암호] 입력칸을 비우고 [로그인] 버튼 선택 시 로그인되지 않고 [로그인] 화면에 남는다',
  precondition: ['비로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 로그인화면(page);

  await test.step('[로그인] 화면 진입', async () => {
    await 한국어화면(page);
    await 화면.열기();
    await verify('[로그인] 화면이 노출된다', await 화면.로그인.isVisible(), true, { blocker: true });
  });

  await test.step('[암호] 입력칸을 비우고 [로그인] 버튼 선택', async () => {
    await 화면.이메일만입력(`${가입이름()}@maxihan.com`);
    await 화면.로그인시도();
    const 안됨 = await verify('로그인되지 않는다', await 화면.로그인.isVisible(), true);
    const 남음 = await verify('[로그인] 화면에 남는다', 화면.경로(), '/auth/sign_in');
    await verify('로그인되지 않고 [로그인] 화면에 남는다', 안됨 && 남음, true);
  });
});
