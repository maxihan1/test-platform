import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-024',
  name: "limit 없이 GET /api/v1/notifications 호출 시 알림 40건 이하가 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  await test.step("limit 없이 GET /api/v1/notifications 호출", async () => {
    const 응답 = await request.get('/api/v1/notifications', { headers: 인증머리(params.user1Password) });
    const 목록 = (await 응답.json()) as Array<Record<string, unknown>>;
    await verify("알림 40건 이하가 반환된다", 목록.length <= 40, true);
  });
});
