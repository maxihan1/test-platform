import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-INST-011',
  name: "GET /api/v1/instance 호출 시 구버전 응답의 version 이 4.7.5+qa 로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  await test.step("GET /api/v1/instance 호출", async () => {
    const 응답 = await request.get('/api/v1/instance');
    const 몸 = (await 응답.json()) as Record<string, unknown>;
    await verify("구버전 응답의 version 이 4.7.5+qa 로 반환된다", 몸.version, '4.7.5+qa');
  });
});
