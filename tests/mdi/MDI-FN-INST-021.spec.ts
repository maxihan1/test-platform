import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-INST-021',
  name: "GET /api/v1/instance/domain_blocks 호출 시 응답 코드가 404 로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  await test.step("GET /api/v1/instance/domain_blocks 호출", async () => {
    const 응답 = await request.get('/api/v1/instance/domain_blocks');
    await verify("응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
});
