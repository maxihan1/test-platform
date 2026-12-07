import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-INST-001',
  name: "GET /api/v2/instance 호출 시 응답에 configuration 과 registrations 가 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  await test.step("GET /api/v2/instance 호출", async () => {
    const 응답 = await request.get('/api/v2/instance');
    const 몸 = (await 응답.json()) as Record<string, unknown>;
    const 값1 = await verify("configuration 이 반환된다", typeof 몸.configuration === 'object' && 몸.configuration !== null, true);
    const 값2 = await verify("registrations 가 반환된다", typeof 몸.registrations === 'object' && 몸.registrations !== null, true);
    await verify("응답에 configuration 과 registrations 가 반환된다", 값1 && 값2, true);
  });
});
