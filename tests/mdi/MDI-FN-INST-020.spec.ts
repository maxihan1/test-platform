import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-INST-020',
  name: "GET /api/v1/instance/activity 호출 시 응답 코드가 200 이고 주간 활동 배열이 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  await test.step("GET /api/v1/instance/activity 호출", async () => {
    const 응답 = await request.get('/api/v1/instance/activity');
    const 코드 = await verify('activity 응답 코드가 200 으로 반환된다', 응답.status(), 200);
    const 배열 = await verify('주간 활동 배열이 반환된다', Array.isArray(await 응답.json()), true);
    await verify("응답 코드가 200 이고 주간 활동 배열이 반환된다", 코드 && 배열, true);
  });
});
