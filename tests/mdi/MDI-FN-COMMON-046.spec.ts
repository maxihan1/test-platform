import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-046',
  name: "없는 번호로 DELETE /api/v2/filters/{id} 호출 시 DELETE /api/v2/filters/{id} 응답 코드가 404 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유", "토큰 없음"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  await test.step("없는 번호로 DELETE /api/v2/filters/{id} 호출", async () => {
    const 응답 = await request.delete("/api/v2/filters/999999999999999999", { headers: 인증머리(params.user1Password) });
    await verify("DELETE /api/v2/filters/{id} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 GET /api/v1/accounts/{id} 호출", async () => {
    const 응답 = await request.get("/api/v1/accounts/999999999999999999");
    await verify("GET /api/v1/accounts/{id} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("인기 링크가 아닌 url 로 GET /api/v1/timelines/link 호출", async () => {
    const 응답 = await request.get("/api/v1/timelines/link?url=https%3A%2F%2Fexample.com%2Fqa-not-trending", { headers: 인증머리(params.user1Password) });
    await verify("GET /api/v1/timelines/link 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("acct 에 없는 이름을 담아 GET /api/v1/accounts/lookup 호출", async () => {
    const 응답 = await request.get("/api/v1/accounts/lookup?acct=qa-none-999999999999999999");
    await verify("GET /api/v1/accounts/lookup 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 DELETE /api/v1/collections/{id} 호출", async () => {
    const 응답 = await request.delete("/api/v1/collections/999999999999999999", { headers: 인증머리(params.user1Password) });
    await verify("DELETE /api/v1/collections/{id} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 PATCH /api/v1/collections/{id} 호출", async () => {
    const 응답 = await request.patch("/api/v1/collections/999999999999999999", { headers: 인증머리(params.user1Password) });
    await verify("PATCH /api/v1/collections/{id} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 POST /api/v1/accounts/{id}/pin 호출", async () => {
    const 응답 = await request.post("/api/v1/accounts/999999999999999999/pin", { headers: 인증머리(params.user1Password) });
    await verify("POST /api/v1/accounts/{id}/pin 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 POST /api/v1/statuses/{id}/pin 호출", async () => {
    const 응답 = await request.post("/api/v1/statuses/999999999999999999/pin", { headers: 인증머리(params.user1Password) });
    await verify("POST /api/v1/statuses/{id}/pin 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 POST /api/v1/tags/{id}/feature 호출", async () => {
    const 응답 = await request.post("/api/v1/tags/999999999999999999/feature", { headers: 인증머리(params.user1Password) });
    await verify("POST /api/v1/tags/{id}/feature 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 POST /api/v1/accounts/{id}/mute 호출", async () => {
    const 응답 = await request.post("/api/v1/accounts/999999999999999999/mute", { headers: 인증머리(params.user1Password) });
    await verify("POST /api/v1/accounts/{id}/mute 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
});
