import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-INST-015',
  name: "GET /api/v1/instance/terms_of_service 호출 시 응답 코드가 200 이고 약관 본문(content)이 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  await test.step("GET /api/v1/instance/terms_of_service 호출", async () => {
    const 응답 = await request.get('/api/v1/instance/terms_of_service');
    await verify('약관 응답 코드가 200 으로 반환된다', 응답.status(), 200);
    const 몸 = (await 응답.json()) as { content?: unknown };
    await verify('약관 본문(content)이 비어 있지 않은 글로 반환된다', typeof 몸.content === 'string' && 몸.content.trim() !== '', true);
  });
});
