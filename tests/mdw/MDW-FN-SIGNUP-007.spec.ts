import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 가입화면 } from './pages/sign-up.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-SIGNUP-007',
  name: '[가입] 화면 [사용자명]에 30자 입력 시 [사용자명] 입력칸에 30자가 입력된다',
  precondition: ['비로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    사용자명길이: z.number().int().describe('[사용자명]에 넣을 글자 수 — 1~30자').default(30),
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

  await test.step('[사용자명]에 30자 입력', async () => {
    await 화면.사용자명.fill('a'.repeat(params.사용자명길이));
    await verify('[사용자명] 입력칸에 30자가 입력된다', await 화면.남은길이(화면.사용자명), params.사용자명길이);
  });
});
