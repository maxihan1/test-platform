import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-ANNC-009',
  name: "GET /api/v1/custom_emojis 호출 시 커스텀 이모지 배열이 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  await test.step("GET /api/v1/custom_emojis 호출", async () => {
    const 응답 = await request.get('/api/v1/custom_emojis');
    await verify("커스텀 이모지 배열이 반환된다", Array.isArray(await 응답.json()), true);
  });
});
