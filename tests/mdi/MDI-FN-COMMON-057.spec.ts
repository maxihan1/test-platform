import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-057',
  name: "없는 번호로 POST /api/v1/collections/{collection_id}/items/{id}/revoke 호출 시 POST /api/v1/collections/{collection_id}/items/{id}/revoke 응답 코드가 404 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  await test.step("없는 번호로 POST /api/v1/collections/{collection_id}/items/{id}/revoke 호출", async () => {
    const 응답 = await request.post("/api/v1/collections/999999999999999999/items/999999999999999999/revoke", { headers: 인증머리(params.user1Password) });
    await verify("POST /api/v1/collections/{collection_id}/items/{id}/revoke 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 POST /api/v1/statuses/{id}/quotes/{quoting_status_id}/revoke 호출", async () => {
    const 응답 = await request.post("/api/v1/statuses/999999999999999999/quotes/999999999999999999/revoke", { headers: 인증머리(params.user1Password) });
    await verify("POST /api/v1/statuses/{id}/quotes/{quoting_status_id}/revoke 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
});
