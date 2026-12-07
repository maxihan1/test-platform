import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-017',
  name: "limit=80 으로 GET /api/v1/blocks 호출 시 Link 헤더에 rel=\"next\" 가 반환되지 않는다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  await test.step("limit=80 으로 GET /api/v1/blocks 호출", async () => {
    const 응답 = await request.get('/api/v1/blocks?limit=80', { headers: 인증머리(params.user1Password) });
    await verify("Link 헤더에 rel=\"next\" 가 반환되지 않는다", (응답.headers()['link'] ?? '').includes('rel="next"'), false);
  });
});
