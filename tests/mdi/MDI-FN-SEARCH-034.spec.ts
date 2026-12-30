import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-SEARCH-034',
  name: "GET /api/v1/trends/tags 호출 시 인기 해시태그가 1건 이상 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  await test.step("GET /api/v1/trends/tags 호출", async () => {
    const 응답 = await request.get('/api/v1/trends/tags');
    const 목록 = (await 응답.json()) as { name?: unknown }[];
    await verify('모든 항목에 name 값이 반환된다', 목록.every((항목) => typeof 항목.name === 'string' && 항목.name !== ''), true);
    await verify("인기 해시태그가 1건 이상 반환된다", 목록.length >= 1, true);
  });
});
