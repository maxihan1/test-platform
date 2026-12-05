import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 공개글주소 } from './helpers/post-find.helper.js';
import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 로그인안내창 } from './pages/login-box.page.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-LOGINBOX-006',
  name: '로그인 안내 창에 [이 서버에서] · [다른 서버에] 선택이 노출되지 않는다',
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 상세 = new 글보기화면(page);
  const 안내창 = new 로그인안내창(page);

  await test.step('hana_photo 공개 글 상세 화면 진입', async () => {
    await 한국어화면(page);
    await 상세.열기(await 공개글주소(page, 'hana_photo', '남산 야경'));
    await verify('글 답장 버튼이 노출된다', await 상세.답장.isVisible(), true, { blocker: true });
  });

  await test.step('글 답장 버튼 선택', async () => {
    await 상세.답장.click();
    await 안내창.제목.waitFor();
    const 이서버 = await verify('[이 서버에서] 선택이 노출되지 않는다', await 안내창.이서버에서.isVisible(), false);
    const 다른서버 = await verify('[다른 서버에] 선택이 노출되지 않는다', await 안내창.다른서버에.isVisible(), false);
    await verify('로그인 안내 창에 [이 서버에서] · [다른 서버에] 선택이 노출되지 않는다', 이서버 && 다른서버, true);
  });
});
