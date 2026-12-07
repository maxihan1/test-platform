import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-ACCT-005',
  name: "GET /api/v1/accounts/lookup?acct=hana_photo 호출 시 응답의 acct 가 hana_photo 로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  await test.step("GET /api/v1/accounts/lookup?acct=hana_photo 호출", async () => {
    const 응답 = await request.get('/api/v1/accounts/lookup?acct=hana_photo');
    const 몸 = (await 응답.json()) as { acct?: unknown };
    await verify("응답의 acct 가 hana_photo 로 반환된다", 몸.acct, 'hana_photo');
  });
});
