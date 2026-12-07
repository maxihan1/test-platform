import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-050',
  name: "없는 번호로 GET /api/v1/statuses/{id}/context 호출 시 GET /api/v1/statuses/{id}/context 응답 코드가 404 로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음", "일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  await test.step("없는 번호로 GET /api/v1/statuses/{id}/context 호출", async () => {
    const 응답 = await request.get("/api/v1/statuses/999999999999999999/context");
    await verify("GET /api/v1/statuses/{id}/context 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 GET /api/v1/statuses/{id}/history 호출", async () => {
    const 응답 = await request.get("/api/v1/statuses/999999999999999999/history");
    await verify("GET /api/v1/statuses/{id}/history 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 GET /api/v2/filters/keywords/{id} 호출", async () => {
    const 응답 = await request.get("/api/v2/filters/keywords/999999999999999999", { headers: 인증머리(params.user1Password) });
    await verify("GET /api/v2/filters/keywords/{id} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 PUT /api/v2/filters/keywords/{id} 호출", async () => {
    const 응답 = await request.put("/api/v2/filters/keywords/999999999999999999", { headers: 인증머리(params.user1Password) });
    await verify("PUT /api/v2/filters/keywords/{id} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 DELETE /api/v2/filters/keywords/{id} 호출", async () => {
    const 응답 = await request.delete("/api/v2/filters/keywords/999999999999999999", { headers: 인증머리(params.user1Password) });
    await verify("DELETE /api/v2/filters/keywords/{id} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 GET /api/v2/filters/statuses/{id} 호출", async () => {
    const 응답 = await request.get("/api/v2/filters/statuses/999999999999999999", { headers: 인증머리(params.user1Password) });
    await verify("GET /api/v2/filters/statuses/{id} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 DELETE /api/v2/filters/statuses/{id} 호출", async () => {
    const 응답 = await request.delete("/api/v2/filters/statuses/999999999999999999", { headers: 인증머리(params.user1Password) });
    await verify("DELETE /api/v2/filters/statuses/{id} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 GET /api/v1/accounts/{id}/statuses 호출", async () => {
    const 응답 = await request.get("/api/v1/accounts/999999999999999999/statuses");
    await verify("GET /api/v1/accounts/{id}/statuses 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 POST /api/v1/accounts/{id}/unfollow 호출", async () => {
    const 응답 = await request.post("/api/v1/accounts/999999999999999999/unfollow", { headers: 인증머리(params.user1Password) });
    await verify("POST /api/v1/accounts/{id}/unfollow 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 POST /api/v1/statuses/{id}/bookmark 호출", async () => {
    const 응답 = await request.post("/api/v1/statuses/999999999999999999/bookmark", { headers: 인증머리(params.user1Password) });
    await verify("POST /api/v1/statuses/{id}/bookmark 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
});
