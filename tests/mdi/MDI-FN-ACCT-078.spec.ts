import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호, 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ACCT-078',
  name: "POST /api/v1/accounts/{id}/email_subscriptions 호출 시 응답 코드가 200 · 404 · 422 가운데 하나로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  let 계정 = '';
  await test.step('hana_photo 계정 번호 조회', async () => {
    계정 = await 계정번호(request, 'hana_photo');
    await verify('hana_photo 계정 번호가 조회된다', 계정 !== '', true, { blocker: true });
  });
  await test.step("POST /api/v1/accounts/{id}/email_subscriptions 호출", async () => {
    const 응답 = await request.post(`/api/v1/accounts/${계정}/email_subscriptions`, { headers: 인증머리(params.user1Password) });
    await verify("응답 코드가 200 · 404 · 422 가운데 하나로 반환된다", [200, 404, 422].includes(응답.status()), true);
  });
});
