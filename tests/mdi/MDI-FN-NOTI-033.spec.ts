import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-NOTI-033',
  name: "GET /api/v1/notifications/requests 호출 시 알림 요청 배열이 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  await test.step("GET /api/v1/notifications/requests 호출", async () => {
    const 응답 = await request.get('/api/v1/notifications/requests', { headers: 인증머리(params.user1Password) });
    const 몸: unknown = await 응답.json().catch(() => null);
    await verify("알림 요청 배열이 반환된다", Array.isArray(몸), true);
  });
});
