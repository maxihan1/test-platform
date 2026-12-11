import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-051',
  name: "없는 번호로 POST /api/v1/statuses/{id}/unreblog 호출 시 POST /api/v1/statuses/{id}/unreblog 응답 코드가 404 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유", "토큰 없음", "어드민 키 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ admin, request, params }) => {
  await test.step("없는 번호로 POST /api/v1/statuses/{id}/unreblog 호출", async () => {
    const 응답 = await request.post("/api/v1/statuses/999999999999999999/unreblog", { headers: 인증머리(params.user1Password) });
    await verify("POST /api/v1/statuses/{id}/unreblog 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 GET /api/v1/accounts/{id}/followers 호출", async () => {
    const 응답 = await request.get("/api/v1/accounts/999999999999999999/followers");
    await verify("GET /api/v1/accounts/{id}/followers 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 GET /api/v1/accounts/{id}/following 호출", async () => {
    const 응답 = await request.get("/api/v1/accounts/999999999999999999/following");
    await verify("GET /api/v1/accounts/{id}/following 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 POST /api/v1/accounts/{id}/unendorse 호출", async () => {
    const 응답 = await request.post("/api/v1/accounts/999999999999999999/unendorse", { headers: 인증머리(params.user1Password) });
    await verify("POST /api/v1/accounts/{id}/unendorse 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 POST /api/v1/conversations/{id}/read 호출", async () => {
    const 응답 = await request.post("/api/v1/conversations/999999999999999999/read", { headers: 인증머리(params.user1Password) });
    await verify("POST /api/v1/conversations/{id}/read 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 GET /api/v1/scheduled_statuses/{id} 호출", async () => {
    const 응답 = await request.get("/api/v1/scheduled_statuses/999999999999999999", { headers: 인증머리(params.user1Password) });
    await verify("GET /api/v1/scheduled_statuses/{id} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 PUT /api/v1/scheduled_statuses/{id} 호출", async () => {
    const 응답 = await request.put("/api/v1/scheduled_statuses/999999999999999999", { headers: 인증머리(params.user1Password) });
    await verify("PUT /api/v1/scheduled_statuses/{id} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 DELETE /api/v1/scheduled_statuses/{id} 호출", async () => {
    const 응답 = await request.delete("/api/v1/scheduled_statuses/999999999999999999", { headers: 인증머리(params.user1Password) });
    await verify("DELETE /api/v1/scheduled_statuses/{id} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 POST /api/v1/statuses/{id}/favourite 호출", async () => {
    const 응답 = await request.post("/api/v1/statuses/999999999999999999/favourite", { headers: 인증머리(params.user1Password) });
    await verify("POST /api/v1/statuses/{id}/favourite 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 GET /api/v1/admin/domain_allows/{id} 호출", async () => {
    const 응답 = await admin.get("/api/v1/admin/domain_allows/999999999999999999");
    await verify("GET /api/v1/admin/domain_allows/{id} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
});
