import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 로그인안내창 } from './pages/login-box.page.js';
import { 해시태그화면 } from './pages/tag.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-LOGINBOX-001',
  name: '좋아요 버튼 선택 시 로그인 안내 창이 노출된다',
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 해시태그화면(page);
  const 안내창 = new 로그인안내창(page);

  await test.step('#오늘의사진 해시태그 화면 진입', async () => {
    await 한국어화면(page);
    await 화면.열기('오늘의사진');
    await 화면.글들.글('남산 야경').끌어오기();
    await verify('hana_photo 글이 노출된다', await 화면.글들.글('남산 야경').좋아요.isVisible(), true, { blocker: true });
  });

  await test.step('글 좋아요 버튼 선택', async () => {
    await 화면.글들.글('남산 야경').좋아요.click();
    const 떴다 = await 안내창.상자.waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('좋아요 버튼 선택 시 로그인 안내 창이 노출된다', 떴다, true);
  });
});
