import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 화면으로로그인 } from './helpers/login.helper.js';
import { 이단계인증화면 } from './pages/two-factor.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ACCOUNT-022',
  name: '2단계 인증 화면 진입 시 [비활성화]가 노출되지 않는다',
  precondition: ['2단계 인증을 필수로 하는 역할의 계정'],
  held: '보류 — 2단계 인증을 필수로 하는 역할 계정이 없다',
  params: z.object({
    역할계정아이디: z.string().describe('2단계 인증을 필수로 하는 역할 계정 아이디'),
    역할계정암호: z.string().describe('2단계 인증을 필수로 하는 역할 계정 암호').meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 이단계인증화면(page);

  await test.step('2단계 인증을 필수로 하는 역할의 계정 로그인', async () => {
    await 화면으로로그인(page, params.역할계정아이디, params.역할계정암호);
  });

  await test.step('2단계 인증 화면 진입', async () => {
    await 화면.방법화면열기();
    await verify('[비활성화]가 노출되지 않는다', await 화면.비활성화.isVisible(), false);
  });
});
