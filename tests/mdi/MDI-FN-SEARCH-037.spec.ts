import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-SEARCH-037',
  name: "GET /api/v1/trends/links 호출 시 인기 링크가 1건 이상 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  await test.step("GET /api/v1/trends/links 호출", async () => {
    const 응답 = await request.get('/api/v1/trends/links');
    const 목록 = (await 응답.json()) as { url?: unknown }[];
    await verify('모든 항목에 url 값이 반환된다', 목록.every((항목) => typeof 항목.url === 'string' && 항목.url !== ''), true);
    await verify("인기 링크가 1건 이상 반환된다", 목록.length >= 1, true);
  });
});
