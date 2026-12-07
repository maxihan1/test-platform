import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STREAM-025',
  name: "profile 범위 토큰으로 GET /api/v1/streaming/user 호출 시 error 가 \"Access token does not have the required scopes\" 로 반환된다",
  apiDoc: 1,
  precondition: ["profile 범위 토큰 보유"],
  params: z.object({
    profilePassword: z.string().describe('profile 범위 토큰').optional().meta({ secret: true, account: 'profile 범위 토큰' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  await test.step("profile 범위 토큰으로 GET /api/v1/streaming/user 호출", async () => {
    const 응답 = await request.get('/api/v1/streaming/user', { headers: 인증머리(params.profilePassword), timeout: 10_000 });
    const 몸 = (await 응답.json()) as { error?: unknown };
    await verify("error 가 \"Access token does not have the required scopes\" 로 반환된다", 몸.error, 'Access token does not have the required scopes');
  });
});
