import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-SEARCH-038',
  name: "q=maxihan 으로 GET /api/v1/peers/search 호출 시 응답 코드가 200 으로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  await test.step("q=maxihan 으로 GET /api/v1/peers/search 호출", async () => {
    const 응답 = await request.get('/api/v1/peers/search?q=maxihan');
    await verify("응답 코드가 200 으로 반환된다", 응답.status(), 200);
  });
});
