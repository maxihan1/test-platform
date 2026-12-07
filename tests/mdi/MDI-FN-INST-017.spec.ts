import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-INST-017',
  name: "GET /api/v1/instance/languages 호출 시 지원 언어 배열에 ko 가 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  await test.step("GET /api/v1/instance/languages 호출", async () => {
    const 응답 = await request.get('/api/v1/instance/languages');
    const 목록 = (await 응답.json()) as Array<Record<string, unknown>>;
    await verify("지원 언어 배열에 ko 가 반환된다", 목록.some((언어) => 언어.code === 'ko'), true);
  });
});
