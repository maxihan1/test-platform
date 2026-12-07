import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-INST-022',
  name: "GET /health 호출 시 응답 본문이 OK 로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  await test.step("GET /health 호출", async () => {
    const 응답 = await request.get('/health');
    await verify("응답 본문이 OK 로 반환된다", (await 응답.text()).trim(), 'OK');
  });
});
