import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-008',
  name: "GET /api/v1/timelines/public 호출 시 Vary 헤더에 Authorization 이 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  await test.step("GET /api/v1/timelines/public 호출", async () => {
    const 응답 = await request.get('/api/v1/timelines/public');
    await verify("Vary 헤더에 Authorization 이 반환된다", (응답.headers()['vary'] ?? '').includes('Authorization'), true);
  });
});
