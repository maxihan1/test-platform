import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 가입화면 } from './pages/sign-up.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-SIGNUP-009',
  name: '[가입] 화면 [암호]에 72자 입력 시 [암호] 입력칸에 72자가 입력된다',
  precondition: ['비로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    암호길이: z.number().int().describe('[암호]에 넣을 글자 수 — 1~72자').default(72),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 가입화면(page);

  await test.step('[가입] 화면 진입', async () => {
    await 한국어화면(page);
    await 화면.열기();
    await verify('[가입] 화면이 노출된다', await 화면.등록하기.isVisible(), true, { blocker: true });
  });

  await test.step('[암호]에 72자 입력', async () => {
    await 화면.암호.fill('a'.repeat(params.암호길이));
    await verify('[암호] 입력칸에 72자가 입력된다', await 화면.남은길이(화면.암호), params.암호길이);
  });
});
