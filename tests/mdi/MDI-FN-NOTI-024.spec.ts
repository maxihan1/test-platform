import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 알림정책조회 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-NOTI-024',
  name: "GET /api/v2/notifications/policy 호출 시 응답에 for_not_following 이 accept · filter · drop 가운데 하나로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  await test.step("GET /api/v2/notifications/policy 호출", async () => {
    const 받은 = await 알림정책조회(request, params.user1Password);
    await verify("응답에 for_not_following 이 accept · filter · drop 가운데 하나로 반환된다", ['accept', 'filter', 'drop'].includes(String(받은.body.for_not_following)), true);
  });
});
