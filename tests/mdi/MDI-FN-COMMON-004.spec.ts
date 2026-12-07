import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-004',
  name: "GET /api/v2/instance 호출 시 Content-Type 헤더가 application/json 으로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  await test.step("GET /api/v2/instance 호출", async () => {
    const 응답 = await request.get('/api/v2/instance');
    await verify("Content-Type 헤더가 application/json 으로 반환된다", (응답.headers()['content-type'] ?? '').split(';')[0].trim(), 'application/json');
  });
});
