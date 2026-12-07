import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-009',
  name: "limit=1 로 GET /api/v1/timelines/public 호출 시 Link 헤더에 rel=\"next\" 주소가 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  await test.step("limit=1 로 GET /api/v1/timelines/public 호출", async () => {
    const 응답 = await request.get('/api/v1/timelines/public?limit=1');
    await verify("Link 헤더에 rel=\"next\" 주소가 반환된다", (응답.headers()['link'] ?? '').includes('rel="next"'), true);
  });
});
