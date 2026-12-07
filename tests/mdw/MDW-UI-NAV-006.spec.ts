import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 정보화면 } from './pages/about.page.js';
import { 프로필책자화면 } from './pages/directory.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-NAV-006',
  name: '/directory 화면으로 이동한다',
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 정보 = new 정보화면(page);
  const 대상 = new 프로필책자화면(page);

  await test.step('[정보] 화면 진입', async () => {
    await 한국어화면(page);
    await 정보.열기();
    await verify('[정보] 화면 관리자 줄이 노출된다', await 정보.관리자줄.isVisible(), true, { blocker: true });
  });

  await test.step('왼쪽 하단 [프로필 책자] 선택', async () => {
    await 정보.왼쪽링크선택('프로필 책자');
    await 대상.제목.waitFor();
    await verify('/directory 화면으로 이동한다', 정보.주소경로(), '/directory');
  });
});
