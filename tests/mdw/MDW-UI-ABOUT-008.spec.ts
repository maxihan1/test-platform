import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 단축키화면 } from './pages/keyboard-shortcuts.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-ABOUT-008',
  name: '"핫키" · "설명" 표와 r · f · b 단축키 줄이 노출된다',
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 단축키화면(page);

  await test.step('/keyboard-shortcuts 진입', async () => {
    await 한국어화면(page);
    await 화면.열기();
    const 핫키 = await verify('"핫키" 머리칸이 노출된다', await 화면.머리칸('핫키').isVisible(), true);
    const 설명 = await verify('"설명" 머리칸이 노출된다', await 화면.머리칸('설명').isVisible(), true);
    const r = await verify('r 단축키 줄이 노출된다', await 화면.단축키줄('r').isVisible(), true);
    const f = await verify('f 단축키 줄이 노출된다', await 화면.단축키줄('f').isVisible(), true);
    const b = await verify('b 단축키 줄이 노출된다', await 화면.단축키줄('b').isVisible(), true);
    await verify('"핫키" · "설명" 표와 r · f · b 단축키 줄이 노출된다', 핫키 && 설명 && r && f && b, true);
  });
});
