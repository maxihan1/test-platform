import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-052',
  name: "없는 번호로 DELETE /api/v1/admin/domain_allows/{id} 호출 시 DELETE /api/v1/admin/domain_allows/{id} 응답 코드가 404 로 반환된다",
  apiDoc: 1,
  precondition: ["어드민 키 보유", "일반 회원 토큰 보유", "토큰 없음"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ admin, request, params }) => {
  await test.step("없는 번호로 DELETE /api/v1/admin/domain_allows/{id} 호출", async () => {
    const 응답 = await admin.delete("/api/v1/admin/domain_allows/999999999999999999");
    await verify("DELETE /api/v1/admin/domain_allows/{id} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 PUT /api/v1/admin/domain_blocks/{id} 호출", async () => {
    const 응답 = await admin.put("/api/v1/admin/domain_blocks/999999999999999999");
    await verify("PUT /api/v1/admin/domain_blocks/{id} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 DELETE /api/v1/admin/domain_blocks/{id} 호출", async () => {
    const 응답 = await admin.delete("/api/v1/admin/domain_blocks/999999999999999999");
    await verify("DELETE /api/v1/admin/domain_blocks/{id} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 POST /api/v1/statuses/{id}/unbookmark 호출", async () => {
    const 응답 = await request.post("/api/v1/statuses/999999999999999999/unbookmark", { headers: 인증머리(params.user1Password) });
    await verify("POST /api/v1/statuses/{id}/unbookmark 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 DELETE /api/v1/suggestions/{account_id} 호출", async () => {
    const 응답 = await request.delete("/api/v1/suggestions/999999999999999999", { headers: 인증머리(params.user1Password) });
    await verify("DELETE /api/v1/suggestions/{account_id} 응답 코드가 200 으로 반환된다", 응답.status(), 200);
  });
  await test.step("없는 번호로 GET /api/v1/timelines/list/{list_id} 호출", async () => {
    const 응답 = await request.get("/api/v1/timelines/list/999999999999999999", { headers: 인증머리(params.user1Password) });
    await verify("GET /api/v1/timelines/list/{list_id} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 POST /api/v1/admin/reports/{id}/reopen 호출", async () => {
    const 응답 = await admin.post("/api/v1/admin/reports/999999999999999999/reopen");
    await verify("POST /api/v1/admin/reports/{id}/reopen 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 POST /api/v1/statuses/{id}/unfavourite 호출", async () => {
    const 응답 = await request.post("/api/v1/statuses/999999999999999999/unfavourite", { headers: 인증머리(params.user1Password) });
    await verify("POST /api/v1/statuses/{id}/unfavourite 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 GET /api/v2/notifications/{group_key} 호출", async () => {
    const 응답 = await request.get("/api/v2/notifications/ungrouped-999999999999999999", { headers: 인증머리(params.user1Password) });
    await verify("GET /api/v2/notifications/{group_key} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 GET /api/v1/accounts/{id}/endorsements 호출", async () => {
    const 응답 = await request.get("/api/v1/accounts/999999999999999999/endorsements");
    await verify("GET /api/v1/accounts/{id}/endorsements 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
});
