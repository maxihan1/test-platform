import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 로그인화면 } from './pages/sign-in.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-LOGIN-001',
  name: '제목 "mastodon.maxihan.com에 로그인"과 [이메일 주소] · [암호] 입력칸 · [로그인] 버튼이 노출된다',
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 로그인화면(page);

  await test.step('[로그인] 화면 진입', async () => {
    await 한국어화면(page);
    await 화면.열기();
    const 제목 = await verify('제목 "mastodon.maxihan.com에 로그인"이 노출된다', (await 화면.제목.innerText()).trim(), 'mastodon.maxihan.com에 로그인');
    const 이메일 = await verify('[이메일 주소] 입력칸이 노출된다', await 화면.이메일.isVisible(), true);
    const 암호 = await verify('[암호] 입력칸이 노출된다', await 화면.암호.isVisible(), true);
    const 버튼 = await verify('[로그인] 버튼이 노출된다', await 화면.로그인.isVisible(), true);
    await verify('제목 "mastodon.maxihan.com에 로그인"과 [이메일 주소] · [암호] 입력칸 · [로그인] 버튼이 노출된다', 제목 && 이메일 && 암호 && 버튼, true);
  });
});
