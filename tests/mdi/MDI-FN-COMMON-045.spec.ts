import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-045',
  name: "없는 글 주소를 url 로 GET /api/oembed 호출 시 GET /api/oembed 응답 코드가 404 로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음", "일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  await test.step("없는 글 주소를 url 로 GET /api/oembed 호출", async () => {
    const 응답 = await request.get("/api/oembed?url=https%3A%2F%2Fexample.com%2F%40nobody%2F1");
    await verify("GET /api/oembed 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 계정 번호를 account_id 로 POST /api/v1/reports 호출", async () => {
    const 응답 = await request.post("/api/v1/reports", { headers: 인증머리(params.user1Password), data: { account_id: '999999999999999999' } });
    await verify("POST /api/v1/reports 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 PUT /api/v1/lists/{id} 호출", async () => {
    const 응답 = await request.put("/api/v1/lists/999999999999999999", { headers: 인증머리(params.user1Password) });
    await verify("PUT /api/v1/lists/{id} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 DELETE /api/v1/lists/{id} 호출", async () => {
    const 응답 = await request.delete("/api/v1/lists/999999999999999999", { headers: 인증머리(params.user1Password) });
    await verify("DELETE /api/v1/lists/{id} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 DELETE /api/v1/media/{id} 호출", async () => {
    const 응답 = await request.delete("/api/v1/media/999999999999999999", { headers: 인증머리(params.user1Password) });
    await verify("DELETE /api/v1/media/{id} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 GET /api/v1/polls/{id} 호출", async () => {
    const 응답 = await request.get("/api/v1/polls/999999999999999999");
    await verify("GET /api/v1/polls/{id} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 GET /api/v1/filters/{id} 호출", async () => {
    const 응답 = await request.get("/api/v1/filters/999999999999999999", { headers: 인증머리(params.user1Password) });
    await verify("GET /api/v1/filters/{id} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 PUT /api/v1/filters/{id} 호출", async () => {
    const 응답 = await request.put("/api/v1/filters/999999999999999999", { headers: 인증머리(params.user1Password) });
    await verify("PUT /api/v1/filters/{id} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 DELETE /api/v1/filters/{id} 호출", async () => {
    const 응답 = await request.delete("/api/v1/filters/999999999999999999", { headers: 인증머리(params.user1Password) });
    await verify("DELETE /api/v1/filters/{id} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 PUT /api/v2/filters/{id} 호출", async () => {
    const 응답 = await request.put("/api/v2/filters/999999999999999999", { headers: 인증머리(params.user1Password) });
    await verify("PUT /api/v2/filters/{id} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
});
