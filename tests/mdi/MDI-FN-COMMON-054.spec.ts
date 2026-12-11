import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-054',
  name: "없는 번호로 POST /api/v1/admin/accounts/{id}/approve 호출 시 POST /api/v1/admin/accounts/{id}/approve 응답 코드가 404 로 반환된다",
  apiDoc: 1,
  precondition: ["어드민 키 보유", "일반 회원 토큰 보유", "토큰 없음"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ admin, request, params }) => {
  await test.step("없는 번호로 POST /api/v1/admin/accounts/{id}/approve 호출", async () => {
    const 응답 = await admin.post("/api/v1/admin/accounts/999999999999999999/approve");
    await verify("POST /api/v1/admin/accounts/{id}/approve 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 POST /api/v1/admin/reports/{id}/unassign 호출", async () => {
    const 응답 = await admin.post("/api/v1/admin/reports/999999999999999999/unassign");
    await verify("POST /api/v1/admin/reports/{id}/unassign 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 GET /api/v1/notifications/requests/{id} 호출", async () => {
    const 응답 = await request.get("/api/v1/notifications/requests/999999999999999999", { headers: 인증머리(params.user1Password) });
    await verify("GET /api/v1/notifications/requests/{id} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 GET /api/v1/statuses/{id}/favourited_by 호출", async () => {
    const 응답 = await request.get("/api/v1/statuses/999999999999999999/favourited_by");
    await verify("GET /api/v1/statuses/{id}/favourited_by 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 GET /api/v2/filters/{filter_id}/keywords 호출", async () => {
    const 응답 = await request.get("/api/v2/filters/999999999999999999/keywords", { headers: 인증머리(params.user1Password) });
    await verify("GET /api/v2/filters/{filter_id}/keywords 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 POST /api/v2/filters/{filter_id}/keywords 호출", async () => {
    const 응답 = await request.post("/api/v2/filters/999999999999999999/keywords", { headers: 인증머리(params.user1Password) });
    await verify("POST /api/v2/filters/{filter_id}/keywords 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 GET /api/v2/filters/{filter_id}/statuses 호출", async () => {
    const 응답 = await request.get("/api/v2/filters/999999999999999999/statuses", { headers: 인증머리(params.user1Password) });
    await verify("GET /api/v2/filters/{filter_id}/statuses 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 POST /api/v2/filters/{filter_id}/statuses 호출", async () => {
    const 응답 = await request.post("/api/v2/filters/999999999999999999/statuses", { headers: 인증머리(params.user1Password) });
    await verify("POST /api/v2/filters/{filter_id}/statuses 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 GET /api/v1/accounts/{id}/identity_proofs 호출", async () => {
    const 응답 = await request.get("/api/v1/accounts/999999999999999999/identity_proofs", { headers: 인증머리(params.user1Password) });
    await verify("GET /api/v1/accounts/{id}/identity_proofs 응답 코드가 200 으로 반환된다", 응답.status(), 200);
  });
  await test.step("없는 번호로 POST /api/v1/admin/accounts/{id}/unsilence 호출", async () => {
    const 응답 = await admin.post("/api/v1/admin/accounts/999999999999999999/unsilence");
    await verify("POST /api/v1/admin/accounts/{id}/unsilence 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
});
