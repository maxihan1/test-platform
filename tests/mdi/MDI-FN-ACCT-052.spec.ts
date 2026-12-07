import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름 } from './helpers/api.helper.js';
import { 도메인차단, 도메인차단풀기, 차단도메인목록 } from './helpers/account.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ACCT-052',
  name: "새 도메인으로 POST /api/v1/domain_blocks 호출 후 목록 조회 시 차단 도메인 목록에 차단한 도메인이 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  const 토큰 = params.user1Password;
  const 도메인 = `${고유이름('acct-052')}.example`;
  try {
    await test.step("새 도메인으로 POST /api/v1/domain_blocks 호출 후 목록 조회", async () => {
      await 도메인차단(request, 토큰, 도메인);
      const 목록 = await 차단도메인목록(request, 토큰);
      await verify("차단 도메인 목록에 차단한 도메인이 반환된다", 목록.includes(도메인), true);
    });
  } finally {
    await 도메인차단풀기(request, 토큰, 도메인);
  }
});
