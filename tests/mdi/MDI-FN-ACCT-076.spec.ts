import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호, 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ACCT-076',
  name: "제한된 promo_lee 의 GET /api/v1/accounts/{id} 호출 시 계정 객체의 limited 가 true 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 계정 = '';
  await test.step('promo_lee 계정 번호 조회', async () => {
    계정 = await 계정번호(request, 'promo_lee');
    await verify('promo_lee 계정 번호가 조회된다', 계정 !== '', true, { blocker: true });
  });
  await test.step("제한된 promo_lee 의 GET /api/v1/accounts/{id} 호출", async () => {
    const 응답 = await request.get(`/api/v1/accounts/${계정}`, { headers: 인증머리(params.user1Password) });
    const 몸 = (await 응답.json()) as { limited?: unknown };
    await verify("계정 객체의 limited 가 true 로 반환된다", 몸.limited, true);
  });
});
