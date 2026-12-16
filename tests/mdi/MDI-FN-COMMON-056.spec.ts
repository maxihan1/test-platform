import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-056',
  name: "없는 번호로 POST /api/v1/notifications/requests/{id}/accept 호출 시 POST /api/v1/notifications/requests/{id}/accept 응답 코드가 404 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  await test.step("없는 번호로 POST /api/v1/notifications/requests/{id}/accept 호출", async () => {
    const 응답 = await request.post("/api/v1/notifications/requests/999999999999999999/accept", { headers: 인증머리(params.user1Password) });
    await verify("POST /api/v1/notifications/requests/{id}/accept 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 GET /api/v2/notifications/{group_key}/accounts 호출", async () => {
    const 응답 = await request.get("/api/v2/notifications/ungrouped-999999999999999999/accounts", { headers: 인증머리(params.user1Password) });
    const 몸 = 응답.status() === 200 ? ((await 응답.json()) as unknown) : null;
    await verify("GET /api/v2/notifications/{group_key}/accounts 응답 코드가 200 이고 빈 목록이 반환된다", Array.isArray(몸) && 몸.length === 0, true);
  });
  await test.step("없는 번호로 POST /api/v1/accounts/{id}/remove_from_followers 호출", async () => {
    const 응답 = await request.post("/api/v1/accounts/999999999999999999/remove_from_followers", { headers: 인증머리(params.user1Password) });
    await verify("POST /api/v1/accounts/{id}/remove_from_followers 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 PUT /api/v1/announcements/{id}/reactions/{name} 호출", async () => {
    const 응답 = await request.put("/api/v1/announcements/999999999999999999/reactions/qa-형식-아님", { headers: 인증머리(params.user1Password) });
    await verify("PUT /api/v1/announcements/{id}/reactions/{name} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 DELETE /api/v1/announcements/{id}/reactions/{name} 호출", async () => {
    const 응답 = await request.delete("/api/v1/announcements/999999999999999999/reactions/qa-형식-아님", { headers: 인증머리(params.user1Password) });
    await verify("DELETE /api/v1/announcements/{id}/reactions/{name} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 POST /api/v1/follow_requests/{account_id}/reject 호출", async () => {
    const 응답 = await request.post("/api/v1/follow_requests/999999999999999999/reject", { headers: 인증머리(params.user1Password) });
    await verify("POST /api/v1/follow_requests/{account_id}/reject 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 POST /api/v1/notifications/requests/{id}/dismiss 호출", async () => {
    const 응답 = await request.post("/api/v1/notifications/requests/999999999999999999/dismiss", { headers: 인증머리(params.user1Password) });
    await verify("POST /api/v1/notifications/requests/{id}/dismiss 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 GET /api/v1/accounts/{account_id}/in_collections 호출", async () => {
    const 응답 = await request.get("/api/v1/accounts/999999999999999999/in_collections", { headers: 인증머리(params.user1Password) });
    await verify("GET /api/v1/accounts/{account_id}/in_collections 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 DELETE /api/v1/collections/{collection_id}/items/{id} 호출", async () => {
    const 응답 = await request.delete("/api/v1/collections/999999999999999999/items/999999999999999999", { headers: 인증머리(params.user1Password) });
    await verify("DELETE /api/v1/collections/{collection_id}/items/{id} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 POST /api/v1/follow_requests/{account_id}/authorize 호출", async () => {
    const 응답 = await request.post("/api/v1/follow_requests/999999999999999999/authorize", { headers: 인증머리(params.user1Password) });
    await verify("POST /api/v1/follow_requests/{account_id}/authorize 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
});
