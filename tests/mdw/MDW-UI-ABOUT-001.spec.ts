import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 정보화면 } from './pages/about.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-ABOUT-001',
  name: '서버 이름 "mastodon.maxihan.com"과 "관리자:"의 @qa_admin 계정이 노출된다',
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 정보화면(page);

  await test.step('[정보] 화면 진입', async () => {
    await 한국어화면(page);
    await 화면.열기();
    const 관리자있음 = await 화면.관리자계정.waitFor({ timeout: 10_000 }).then(() => true, () => false);
    const 이름 = await verify('서버 이름 "mastodon.maxihan.com"이 노출된다', (await 화면.서버이름.innerText()).trim(), 'mastodon.maxihan.com');
    const 관리자 = await verify('"관리자:"의 @qa_admin 계정이 노출된다', 관리자있음, true);
    await verify('서버 이름 "mastodon.maxihan.com"과 "관리자:"의 @qa_admin 계정이 노출된다', 이름 && 관리자, true);
  });
});
