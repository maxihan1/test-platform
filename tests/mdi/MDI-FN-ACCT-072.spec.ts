import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-ACCT-072',
  name: "GET /api/v1/accounts/lookup?acct=newbie_wait 호출 시 승인 대기 계정의 응답 코드가 200 으로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request }) => {
  await test.step("GET /api/v1/accounts/lookup?acct=newbie_wait 호출", async () => {
    const 응답 = await request.get('/api/v1/accounts/lookup?acct=newbie_wait');
    await verify("승인 대기 계정의 응답 코드가 200 으로 반환된다", 응답.status(), 200);
  });
});
