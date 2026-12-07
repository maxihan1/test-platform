import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 공개글주소 } from './helpers/post-find.helper.js';
import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-NAV-002',
  name: '글에 [번역] 버튼이 노출되지 않는다',
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 글보기화면(page);

  await test.step('공개 글 상세 화면 진입', async () => {
    await 한국어화면(page);
    await 화면.열기(await 공개글주소(page, 'minjun_dev', 'Spent the weekend'));
    await verify('글에 [번역] 버튼이 노출되지 않는다', await 화면.번역.isVisible(), false);
  });
});
