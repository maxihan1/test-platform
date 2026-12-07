import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-ADMIN-002',
  name: "어드민 키로 GET /api/v1/admin/domain_blocks 호출 시 Owner 의 관리 API 응답 코드가 200 으로 반환된다",
  apiDoc: 1,
  precondition: ["어드민 키 보유"],
  params: null,
  expected: null,
});

test(spec, async ({ admin }) => {
  await test.step("어드민 키로 GET /api/v1/admin/domain_blocks 호출", async () => {
    const 응답 = await admin.get('/api/v1/admin/domain_blocks');
    await verify("Owner 의 관리 API 응답 코드가 200 으로 반환된다", 응답.status(), 200);
  });
});
