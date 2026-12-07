import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-INST-008',
  name: "GET /api/v2/instance 호출 시 configuration.translation.enabled 가 false 로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  await test.step("GET /api/v2/instance 호출", async () => {
    const 응답 = await request.get('/api/v2/instance');
    const 몸 = (await 응답.json()) as Record<string, unknown>;
    const 설정 = 몸.configuration as Record<string, Record<string, unknown> | undefined> | undefined;
    await verify("configuration.translation.enabled 가 false 로 반환된다", 설정?.translation?.enabled, false);
  });
});
