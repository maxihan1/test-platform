import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-049',
  name: "없는 번호로 GET /api/v1/admin/ip_blocks/{id} 호출 시 GET /api/v1/admin/ip_blocks/{id} 응답 코드가 404 로 반환된다",
  apiDoc: 1,
  precondition: ["어드민 키 보유", "일반 회원 토큰 보유", "토큰 없음"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ admin, request, params }) => {
  await test.step("없는 번호로 GET /api/v1/admin/ip_blocks/{id} 호출", async () => {
    const 응답 = await admin.get("/api/v1/admin/ip_blocks/999999999999999999");
    await verify("GET /api/v1/admin/ip_blocks/{id} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 PUT /api/v1/admin/ip_blocks/{id} 호출", async () => {
    const 응답 = await admin.put("/api/v1/admin/ip_blocks/999999999999999999");
    await verify("PUT /api/v1/admin/ip_blocks/{id} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 DELETE /api/v1/admin/ip_blocks/{id} 호출", async () => {
    const 응답 = await admin.delete("/api/v1/admin/ip_blocks/999999999999999999");
    await verify("DELETE /api/v1/admin/ip_blocks/{id} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 GET /api/v1/statuses/{id}/quotes 호출", async () => {
    const 응답 = await request.get("/api/v1/statuses/999999999999999999/quotes", { headers: 인증머리(params.user1Password) });
    await verify("GET /api/v1/statuses/{id}/quotes 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 POST /api/v1/statuses/{id}/reblog 호출", async () => {
    const 응답 = await request.post("/api/v1/statuses/999999999999999999/reblog", { headers: 인증머리(params.user1Password) });
    await verify("POST /api/v1/statuses/{id}/reblog 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 GET /api/v1/statuses/{id}/source 호출", async () => {
    const 응답 = await request.get("/api/v1/statuses/999999999999999999/source", { headers: 인증머리(params.user1Password) });
    await verify("GET /api/v1/statuses/{id}/source 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 POST /api/v1/statuses/{id}/unmute 호출", async () => {
    const 응답 = await request.post("/api/v1/statuses/999999999999999999/unmute", { headers: 인증머리(params.user1Password) });
    await verify("POST /api/v1/statuses/{id}/unmute 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 POST /api/v1/tags/{name}/unfollow 호출", async () => {
    const 응답 = await request.post("/api/v1/tags/qa-형식-아님/unfollow", { headers: 인증머리(params.user1Password) });
    await verify("POST /api/v1/tags/{name}/unfollow 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 POST /api/v1/accounts/{id}/endorse 호출", async () => {
    const 응답 = await request.post("/api/v1/accounts/999999999999999999/endorse", { headers: 인증머리(params.user1Password) });
    await verify("POST /api/v1/accounts/{id}/endorse 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 POST /api/v1/accounts/{id}/unblock 호출", async () => {
    const 응답 = await request.post("/api/v1/accounts/999999999999999999/unblock", { headers: 인증머리(params.user1Password) });
    await verify("POST /api/v1/accounts/{id}/unblock 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
});
