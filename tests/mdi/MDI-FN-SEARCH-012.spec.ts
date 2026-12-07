import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-SEARCH-012',
  name: "형식에 맞지 않는 이름으로 GET /api/v1/tags/{name} 호출 시 응답 코드가 404 로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request }) => {
  await test.step("형식에 맞지 않는 이름으로 GET /api/v1/tags/{name} 호출", async () => {
    const 응답 = await request.get(`/api/v1/tags/${encodeURIComponent('!!!')}`);
    await verify("응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
});
