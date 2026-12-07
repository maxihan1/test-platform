import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 정보화면 } from './pages/about.page.js';
import { 가입화면 } from './pages/sign-up.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-NAV-005',
  name: '[계정 생성] 선택 시 /auth/sign_up 화면으로 이동한다',
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 정보 = new 정보화면(page);
  const 대상 = new 가입화면(page);

  await test.step('[정보] 화면 진입', async () => {
    await 한국어화면(page);
    await 정보.열기();
    await verify('[정보] 화면 관리자 줄이 노출된다', await 정보.관리자줄.isVisible(), true, { blocker: true });
  });

  await test.step('오른쪽 하단 [계정 생성] 선택', async () => {
    await 정보.메뉴.메뉴('계정 생성').click();
    await 대상.등록하기.waitFor();
    await verify('[계정 생성] 선택 시 /auth/sign_up 화면으로 이동한다', 정보.주소경로(), '/auth/sign_up');
  });
});
