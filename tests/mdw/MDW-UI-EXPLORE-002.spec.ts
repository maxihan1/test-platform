import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 유행중화면 } from './pages/explore.page.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-EXPLORE-002',
  name: '글 상세 화면으로 이동한다',
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 유행중화면(page);
  const 상세 = new 글보기화면(page);

  await test.step('[유행 중] 화면 진입', async () => {
    await 한국어화면(page);
    await 화면.열기();
    const 있음 = await 화면.글들.글('[유행 글]').답장.waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('유행 글이 노출된다', 있음, true, { blocker: true });
  });

  await test.step('[유행 중] 화면 글 시각 링크 선택', async () => {
    await 화면.글들.글('[유행 글]').시각링크.click();
    await 상세.그려질때까지();
    await verify('글 상세 화면으로 이동한다', /^\/@[^/]+\/\d+$/.test(상세.주소경로()), true);
  });
});
