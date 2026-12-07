import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ME-027',
  name: "가입한 앱이 아닌 토큰으로 POST /api/v1/emails/confirmations 호출 시 응답의 error 가 \"This method is only available to the application the user originally signed-up with\" 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  await test.step("가입한 앱이 아닌 토큰으로 POST /api/v1/emails/confirmations 호출", async () => {
    const 응답 = await request.post('/api/v1/emails/confirmations', { headers: 인증머리(params.user1Password) });
    const 몸 = (await 응답.json()) as { error?: unknown };
    await verify("응답의 error 가 \"This method is only available to the application the user originally signed-up with\" 로 반환된다", 몸.error, 'This method is only available to the application the user originally signed-up with');
  });
});
