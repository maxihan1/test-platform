import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내계정 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ME-002',
  name: "GET /api/v1/accounts/verify_credentials 호출 시 응답에 source 와 role 이 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  await test.step("GET /api/v1/accounts/verify_credentials 호출", async () => {
    const 나 = await 내계정(request, params.user1Password);
    const 원본 = await verify('응답에 source 가 반환된다', typeof 나.body.source === 'object' && 나.body.source !== null, true);
    const 역할 = await verify('응답에 role 이 반환된다', typeof 나.body.role === 'object' && 나.body.role !== null, true);
    await verify("응답에 source 와 role 이 반환된다", 원본 && 역할, true);
  });
});
