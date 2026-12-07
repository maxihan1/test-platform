import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-053',
  name: "없는 번호로 POST /api/v1/admin/accounts/{id}/action 호출 시 POST /api/v1/admin/accounts/{id}/action 응답 코드가 404 로 반환된다",
  apiDoc: 1,
  precondition: ["어드민 키 보유", "일반 회원 토큰 보유", "토큰 없음"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ admin, request, params }) => {
  await test.step("없는 번호로 POST /api/v1/admin/accounts/{id}/action 호출", async () => {
    const 응답 = await admin.post("/api/v1/admin/accounts/999999999999999999/action");
    await verify("POST /api/v1/admin/accounts/{id}/action 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 POST /api/v1/admin/accounts/{id}/enable 호출", async () => {
    const 응답 = await admin.post("/api/v1/admin/accounts/999999999999999999/enable");
    await verify("POST /api/v1/admin/accounts/{id}/enable 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 POST /api/v1/admin/accounts/{id}/reject 호출", async () => {
    const 응답 = await admin.post("/api/v1/admin/accounts/999999999999999999/reject");
    await verify("POST /api/v1/admin/accounts/{id}/reject 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 POST /api/v1/admin/reports/{id}/resolve 호출", async () => {
    const 응답 = await admin.post("/api/v1/admin/reports/999999999999999999/resolve");
    await verify("POST /api/v1/admin/reports/{id}/resolve 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 POST /api/v1/announcements/{id}/dismiss 호출", async () => {
    const 응답 = await request.post("/api/v1/announcements/999999999999999999/dismiss", { headers: 인증머리(params.user1Password) });
    await verify("POST /api/v1/announcements/{id}/dismiss 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 POST /api/v1/annual_reports/{year}/read 호출", async () => {
    const 응답 = await request.post("/api/v1/annual_reports/2000/read", { headers: 인증머리(params.user1Password) });
    await verify("POST /api/v1/annual_reports/{year}/read 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 POST /api/v1/notifications/{id}/dismiss 호출", async () => {
    const 응답 = await request.post("/api/v1/notifications/999999999999999999/dismiss", { headers: 인증머리(params.user1Password) });
    await verify("POST /api/v1/notifications/{id}/dismiss 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 GET /api/v1/statuses/{id}/reblogged_by 호출", async () => {
    const 응답 = await request.get("/api/v1/statuses/999999999999999999/reblogged_by");
    await verify("GET /api/v1/statuses/{id}/reblogged_by 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 GET /api/v1_alpha/async_refreshes/{id} 호출", async () => {
    const 응답 = await request.get("/api/v1_alpha/async_refreshes/999999999999999999", { headers: 인증머리(params.user1Password) });
    await verify("GET /api/v1_alpha/async_refreshes/{id} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 GET /api/v1/accounts/{id}/featured_tags 호출", async () => {
    const 응답 = await request.get("/api/v1/accounts/999999999999999999/featured_tags");
    await verify("GET /api/v1/accounts/{id}/featured_tags 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
});
