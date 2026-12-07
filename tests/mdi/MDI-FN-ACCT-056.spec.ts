import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ACCT-056',
  name: "GET /api/v1/domain_blocks/preview?domain=spam.example 호출 시 응답에 영향받는 수가 숫자로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  await test.step("GET /api/v1/domain_blocks/preview?domain=spam.example 호출", async () => {
    const 응답 = await request.get('/api/v1/domain_blocks/preview?domain=spam.example', { headers: 인증머리(params.user1Password) });
    const 몸 = (await 응답.json()) as Record<string, unknown>;
    const 팔로잉 = await verify('following_count 가 숫자로 반환된다', typeof 몸.following_count, 'number');
    const 팔로워 = await verify('followers_count 가 숫자로 반환된다', typeof 몸.followers_count, 'number');
    await verify("응답에 영향받는 수가 숫자로 반환된다", 팔로잉 && 팔로워, true);
  });
});
