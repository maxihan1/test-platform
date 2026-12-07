import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-048',
  name: "없는 번호로 POST /api/v1/accounts/{id}/unpin 호출 시 POST /api/v1/accounts/{id}/unpin 응답 코드가 404 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유", "어드민 키 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ admin, request, params }) => {
  await test.step("없는 번호로 POST /api/v1/accounts/{id}/unpin 호출", async () => {
    const 응답 = await request.post("/api/v1/accounts/999999999999999999/unpin", { headers: 인증머리(params.user1Password) });
    await verify("POST /api/v1/accounts/{id}/unpin 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 GET /api/v1/admin/accounts/{id} 호출", async () => {
    const 응답 = await admin.get("/api/v1/admin/accounts/999999999999999999");
    await verify("GET /api/v1/admin/accounts/{id} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 DELETE /api/v1/admin/accounts/{id} 호출", async () => {
    const 응답 = await admin.delete("/api/v1/admin/accounts/999999999999999999");
    await verify("DELETE /api/v1/admin/accounts/{id} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 GET /api/v1/lists/{id}/accounts 호출", async () => {
    const 응답 = await request.get("/api/v1/lists/999999999999999999/accounts", { headers: 인증머리(params.user1Password) });
    await verify("GET /api/v1/lists/{id}/accounts 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 POST /api/v1/lists/{id}/accounts 호출", async () => {
    const 응답 = await request.post("/api/v1/lists/999999999999999999/accounts", { headers: 인증머리(params.user1Password) });
    await verify("POST /api/v1/lists/{id}/accounts 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 DELETE /api/v1/lists/{id}/accounts 호출", async () => {
    const 응답 = await request.delete("/api/v1/lists/999999999999999999/accounts", { headers: 인증머리(params.user1Password) });
    await verify("DELETE /api/v1/lists/{id}/accounts 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 POST /api/v1/statuses/{id}/unpin 호출", async () => {
    const 응답 = await request.post("/api/v1/statuses/999999999999999999/unpin", { headers: 인증머리(params.user1Password) });
    await verify("POST /api/v1/statuses/{id}/unpin 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 POST /api/v1/tags/{id}/unfeature 호출", async () => {
    const 응답 = await request.post("/api/v1/tags/999999999999999999/unfeature", { headers: 인증머리(params.user1Password) });
    await verify("POST /api/v1/tags/{id}/unfeature 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 POST /api/v1/accounts/{id}/follow 호출", async () => {
    const 응답 = await request.post("/api/v1/accounts/999999999999999999/follow", { headers: 인증머리(params.user1Password) });
    await verify("POST /api/v1/accounts/{id}/follow 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 POST /api/v1/accounts/{id}/unmute 호출", async () => {
    const 응답 = await request.post("/api/v1/accounts/999999999999999999/unmute", { headers: 인증머리(params.user1Password) });
    await verify("POST /api/v1/accounts/{id}/unmute 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
});
