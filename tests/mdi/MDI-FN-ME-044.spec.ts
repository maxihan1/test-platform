import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-ME-044',
  name: "Accept: application/json 으로 없는 코드의 GET /invite/{code} 호출 시 응답 코드가 404 로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request }) => {
  await test.step("Accept: application/json 으로 없는 코드의 GET /invite/{code} 호출", async () => {
    const 응답 = await request.get('/invite/qa-no-such-invite', { headers: { Accept: 'application/json' } });
    await verify("응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
});
