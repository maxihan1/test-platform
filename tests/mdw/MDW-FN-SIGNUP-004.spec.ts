import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 가입화면 } from './pages/sign-up.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-SIGNUP-004',
  name: '[가입] 화면 [암호] · [암호 다시 입력]에 73자 입력 시 [암호] 칸에 72자까지만 입력된다',
  precondition: ['비로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    암호길이: z.number().int().describe('암호 글자 수 — 72자를 넘는 값').default(73),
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

  await test.step('[암호] · [암호 다시 입력]에 73자 입력', async () => {
    const 암호 = 'Tc1!'.padEnd(params.암호길이, 'x');
    await 화면.채우기({ 암호, 암호확인: 암호 });
    await verify('[암호] 칸에 72자까지만 입력된다', await 화면.남은길이(화면.암호), 72);
  });
});
