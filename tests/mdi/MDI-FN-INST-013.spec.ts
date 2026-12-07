import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-INST-013',
  name: "GET /api/v1/instance/extended_description 호출 시 응답에 content 가 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  await test.step("GET /api/v1/instance/extended_description 호출", async () => {
    const 응답 = await request.get('/api/v1/instance/extended_description');
    const 몸 = (await 응답.json()) as Record<string, unknown>;
    await verify("응답에 content 가 반환된다", 'content' in 몸, true);
  });
});
