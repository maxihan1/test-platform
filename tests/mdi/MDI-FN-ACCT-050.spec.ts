import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 차단도메인목록 } from './helpers/account.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ACCT-050',
  name: "일반 회원 토큰으로 GET /api/v1/domain_blocks 호출 시 차단 도메인 목록에 spam.example 이 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  await test.step("일반 회원 토큰으로 GET /api/v1/domain_blocks 호출", async () => {
    const 목록 = await 차단도메인목록(request, params.user1Password);
    await verify("차단 도메인 목록에 spam.example 이 반환된다", 목록.includes('spam.example'), true);
  });
});
