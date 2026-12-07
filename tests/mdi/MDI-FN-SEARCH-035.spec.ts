import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-SEARCH-035',
  name: "GET /api/v1/trends 와 GET /api/v1/trends/tags 호출 시 두 응답이 같은 배열로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  await test.step("GET /api/v1/trends 와 GET /api/v1/trends/tags 호출", async () => {
    const 옛경로 = (await (await request.get('/api/v1/trends')).text()).trim();
    const 태그경로 = (await (await request.get('/api/v1/trends/tags')).text()).trim();
    const 배열 = await verify('GET /api/v1/trends 응답이 배열로 반환된다', 옛경로.startsWith('['), true);
    const 같다 = await verify('두 응답 본문이 일치한다', 옛경로, 태그경로);
    await verify("두 응답이 같은 배열로 반환된다", 배열 && 같다, true);
  });
});
