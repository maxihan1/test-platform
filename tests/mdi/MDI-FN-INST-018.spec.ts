import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-INST-018',
  name: "GET /api/v1/instance/translation_languages 호출 시 응답이 {} 로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  await test.step("GET /api/v1/instance/translation_languages 호출", async () => {
    const 응답 = await request.get('/api/v1/instance/translation_languages');
    await verify("응답이 {} 로 반환된다", JSON.stringify(await 응답.json()), '{}');
  });
});
