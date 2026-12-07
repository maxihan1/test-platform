import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-OAUTH-031',
  name: "profile 범위 토큰으로 GET /api/v1/accounts/verify_credentials 호출 시 내 계정 응답 코드가 200 으로 반환된다",
  apiDoc: 1,
  precondition: ["profile 범위 토큰 보유"],
  params: z.object({
    profilePassword: z.string().describe('profile 범위 토큰').optional().meta({ secret: true, account: 'profile 범위 토큰' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  await test.step("profile 범위 토큰으로 GET /api/v1/accounts/verify_credentials 호출", async () => {
    const 응답 = await request.get('/api/v1/accounts/verify_credentials', { headers: 인증머리(params.profilePassword) });
    await verify("내 계정 응답 코드가 200 으로 반환된다", 응답.status(), 200);
  });
});
