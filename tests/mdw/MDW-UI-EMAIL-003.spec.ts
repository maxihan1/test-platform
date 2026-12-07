import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 확인링크화면 } from './pages/confirmation.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-EMAIL-003',
  name: '[등록하기] 링크 선택 시 /auth/sign_up 화면으로 이동한다',
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 확인링크화면(page);

  await test.step('확인 링크 다시 보내기 화면 진입', async () => {
    await 한국어화면(page);
    await 화면.열기();
    await verify('[확인 링크 다시 보내기] 버튼이 노출된다', await 화면.다시보내기.isVisible(), true, { blocker: true });
  });

  await test.step('확인 링크 다시 보내기 화면 [등록하기] 링크 선택', async () => {
    await 화면.등록하기누르기();
    await verify('[등록하기] 링크 선택 시 /auth/sign_up 화면으로 이동한다', 화면.경로(), '/auth/sign_up');
  });
});
