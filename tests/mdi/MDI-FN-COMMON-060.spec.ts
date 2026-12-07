import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-060',
  name: "없는 계정 번호로 GET /api/v1/accounts/{id} 호출 시 응답의 error 가 \"Record not found\" 로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request }) => {
  await test.step("없는 계정 번호로 GET /api/v1/accounts/{id} 호출", async () => {
    const 응답 = await request.get('/api/v1/accounts/999999999999999999');
    const 몸 = (await 응답.json()) as Record<string, unknown>;
    await verify("응답의 error 가 \"Record not found\" 로 반환된다", 몸.error, 'Record not found');
  });
});
