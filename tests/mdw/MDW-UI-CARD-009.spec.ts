import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';
import { 실시간피드화면 } from './pages/live.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-CARD-009',
  name: '글 카드의 북마크 버튼이 비활성화된다',
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 피드 = new 실시간피드화면(page);
  const 글화면 = new 글보기화면(page);

  await test.step('[실시간 피드] 화면 진입', async () => {
    await 한국어화면(page);
    await 피드.열기();
    const 카드 = 글화면.첫카드();
    await 카드.끌어오기();
    await verify('글 카드가 노출된다', await 카드.답장.isVisible(), true, { blocker: true });
    await verify('글 카드의 북마크 버튼이 비활성화된다', await 카드.북마크.isDisabled(), true);
  });
});
