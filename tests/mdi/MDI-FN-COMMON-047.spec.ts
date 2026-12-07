import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-047',
  name: "없는 번호로 POST /api/v1/accounts/{id}/note 호출 시 POST /api/v1/accounts/{id}/note 응답 코드가 404 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유", "어드민 키 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ admin, request, params }) => {
  await test.step("없는 번호로 POST /api/v1/accounts/{id}/note 호출", async () => {
    const 응답 = await request.post("/api/v1/accounts/999999999999999999/note", { headers: 인증머리(params.user1Password) });
    await verify("POST /api/v1/accounts/{id}/note 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 GET /api/v1/admin/reports/{id} 호출", async () => {
    const 응답 = await admin.get("/api/v1/admin/reports/999999999999999999");
    await verify("GET /api/v1/admin/reports/{id} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 PUT /api/v1/admin/reports/{id} 호출", async () => {
    const 응답 = await admin.put("/api/v1/admin/reports/999999999999999999");
    await verify("PUT /api/v1/admin/reports/{id} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 DELETE /api/v1/conversations/{id} 호출", async () => {
    const 응답 = await request.delete("/api/v1/conversations/999999999999999999", { headers: 인증머리(params.user1Password) });
    await verify("DELETE /api/v1/conversations/{id} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 DELETE /api/v1/featured_tags/{id} 호출", async () => {
    const 응답 = await request.delete("/api/v1/featured_tags/999999999999999999", { headers: 인증머리(params.user1Password) });
    await verify("DELETE /api/v1/featured_tags/{id} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 GET /api/v1/notifications/{id} 호출", async () => {
    const 응답 = await request.get("/api/v1/notifications/999999999999999999", { headers: 인증머리(params.user1Password) });
    await verify("GET /api/v1/notifications/{id} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 POST /api/v1/statuses/{id}/mute 호출", async () => {
    const 응답 = await request.post("/api/v1/statuses/999999999999999999/mute", { headers: 인증머리(params.user1Password) });
    await verify("POST /api/v1/statuses/{id}/mute 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 POST /api/v1/tags/{name}/follow 호출", async () => {
    const 응답 = await request.post("/api/v1/tags/qa-형식-아님/follow", { headers: 인증머리(params.user1Password) });
    await verify("POST /api/v1/tags/{name}/follow 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 POST /api/v1/accounts/{id}/block 호출", async () => {
    const 응답 = await request.post("/api/v1/accounts/999999999999999999/block", { headers: 인증머리(params.user1Password) });
    await verify("POST /api/v1/accounts/{id}/block 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 GET /api/v1/accounts/{id}/lists 호출", async () => {
    const 응답 = await request.get("/api/v1/accounts/999999999999999999/lists", { headers: 인증머리(params.user1Password) });
    await verify("GET /api/v1/accounts/{id}/lists 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
});
