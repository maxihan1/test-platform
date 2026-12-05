import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 공개글주소 } from './helpers/post-find.helper.js';
import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 로그인안내창 } from './pages/login-box.page.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-LOGINBOX-003',
  name: '로그인 안내 창에 제목 "로그인해서 계속하기"와 서버 주소 칸 · [이동] 버튼이 노출된다',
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
    await 안내창.상자.waitFor();
    const 제목 = await verify('제목 "로그인해서 계속하기"가 노출된다', await 안내창.제목.isVisible(), true);
    const 주소칸 = await verify('서버 주소 칸이 노출된다', await 안내창.서버주소칸.isVisible(), true);
    const 이동 = await verify('[이동] 버튼이 노출된다', await 안내창.이동.isVisible(), true);
    await verify('로그인 안내 창에 제목 "로그인해서 계속하기"와 서버 주소 칸 · [이동] 버튼이 노출된다', 제목 && 주소칸 && 이동, true);
  });
});
