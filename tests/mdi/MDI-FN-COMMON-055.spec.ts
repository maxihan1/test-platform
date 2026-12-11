import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-055',
  name: "없는 번호로 POST /api/v1/admin/accounts/{id}/unsuspend 호출 시 POST /api/v1/admin/accounts/{id}/unsuspend 응답 코드가 404 로 반환된다",
  apiDoc: 1,
  precondition: ["어드민 키 보유", "일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ admin, request, params }) => {
  await test.step("없는 번호로 POST /api/v1/admin/accounts/{id}/unsuspend 호출", async () => {
    const 응답 = await admin.post("/api/v1/admin/accounts/999999999999999999/unsuspend");
    await verify("POST /api/v1/admin/accounts/{id}/unsuspend 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 GET /api/v1/admin/email_domain_blocks/{id} 호출", async () => {
    const 응답 = await admin.get("/api/v1/admin/email_domain_blocks/999999999999999999");
    await verify("GET /api/v1/admin/email_domain_blocks/{id} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 DELETE /api/v1/admin/email_domain_blocks/{id} 호출", async () => {
    const 응답 = await admin.delete("/api/v1/admin/email_domain_blocks/999999999999999999");
    await verify("DELETE /api/v1/admin/email_domain_blocks/{id} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 POST /api/v1/admin/accounts/{id}/unsensitive 호출", async () => {
    const 응답 = await admin.post("/api/v1/admin/accounts/999999999999999999/unsensitive");
    await verify("POST /api/v1/admin/accounts/{id}/unsensitive 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 PUT /api/v1/statuses/{id}/interaction_policy 호출", async () => {
    const 응답 = await request.put("/api/v1/statuses/999999999999999999/interaction_policy", { headers: 인증머리(params.user1Password) });
    await verify("PUT /api/v1/statuses/{id}/interaction_policy 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 GET /api/v1/admin/canonical_email_blocks/{id} 호출", async () => {
    const 응답 = await admin.get("/api/v1/admin/canonical_email_blocks/999999999999999999");
    await verify("GET /api/v1/admin/canonical_email_blocks/{id} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 DELETE /api/v1/admin/canonical_email_blocks/{id} 호출", async () => {
    const 응답 = await admin.delete("/api/v1/admin/canonical_email_blocks/999999999999999999");
    await verify("DELETE /api/v1/admin/canonical_email_blocks/{id} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 POST /api/v1/admin/reports/{id}/assign_to_self 호출", async () => {
    const 응답 = await admin.post("/api/v1/admin/reports/999999999999999999/assign_to_self");
    await verify("POST /api/v1/admin/reports/{id}/assign_to_self 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 POST /api/v1/collections/{collection_id}/items 호출", async () => {
    const 응답 = await request.post("/api/v1/collections/999999999999999999/items", { headers: 인증머리(params.user1Password) });
    await verify("POST /api/v1/collections/{collection_id}/items 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("없는 번호로 POST /api/v2/notifications/{group_key}/dismiss 호출", async () => {
    const 응답 = await request.post("/api/v2/notifications/ungrouped-999999999999999999/dismiss", { headers: 인증머리(params.user1Password) });
    await verify("POST /api/v2/notifications/{group_key}/dismiss 응답 코드가 200 으로 반환된다", 응답.status(), 200);
  });
});
