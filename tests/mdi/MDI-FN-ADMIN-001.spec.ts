import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ADMIN-001',
  name: "두 번째 사용자 토큰으로 GET /api/v1/admin/accounts 호출 시 응답 코드가 403 으로 반환된다",
  apiDoc: 1,
  precondition: ["두 번째 사용자 토큰 보유"],
  params: z.object({
    user2Password: z.string().describe('두 번째 사용자 토큰').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  await test.step("두 번째 사용자 토큰으로 GET /api/v1/admin/accounts 호출", async () => {
    const 응답 = await request.get('/api/v1/admin/accounts', { headers: 인증머리(params.user2Password) });
    await verify("응답 코드가 403 으로 반환된다", 응답.status(), 403);
  });
});
