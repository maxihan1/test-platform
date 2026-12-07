import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 실시간피드화면 } from './pages/live.page.js';
import { 검색화면 } from './pages/search.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-SEARCH-001',
  name: '왼쪽 열 검색칸 placeholder 가 "검색"으로 노출된다',
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 피드 = new 실시간피드화면(page);
  const 검색 = new 검색화면(page);

  await test.step('[실시간 피드] 화면 진입', async () => {
    await 한국어화면(page);
    await 피드.열기();
    await verify('왼쪽 열 검색칸 placeholder 가 "검색"으로 노출된다', await 검색.비로그인검색칸안내글(), '검색');
  });
});
