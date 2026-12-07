import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ME-028',
  name: "GET /api/v1/emails/check_confirmation 호출 시 응답 본문이 true 하나로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  await test.step("GET /api/v1/emails/check_confirmation 호출", async () => {
    const 응답 = await request.get('/api/v1/emails/check_confirmation', { headers: 인증머리(params.user1Password) });
    await verify("응답 본문이 true 하나로 반환된다", (await 응답.text()).trim(), 'true');
  });
});
