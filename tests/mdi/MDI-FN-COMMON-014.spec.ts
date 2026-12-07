import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-014',
  name: "limit=100 으로 GET /api/v1/timelines/public 호출 시 글 40건이 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  await test.step("limit=100 으로 GET /api/v1/timelines/public 호출", async () => {
    const 응답 = await request.get('/api/v1/timelines/public?limit=100');
    const 목록 = (await 응답.json()) as Array<Record<string, unknown>>;
    await verify("글 40건이 반환된다", 목록.length, 40);
  });
});
