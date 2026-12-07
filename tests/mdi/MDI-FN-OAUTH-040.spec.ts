import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-OAUTH-040',
  name: "토큰 없이 GET /api/v1/admin/accounts 호출 시 응답의 error 가 \"Forbidden\" 이고 응답 코드가 403 으로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request }) => {
  await test.step("토큰 없이 GET /api/v1/admin/accounts 호출", async () => {
    const 응답 = await request.get('/api/v1/admin/accounts');
    const 몸 = (await 응답.json()) as { error?: unknown };
    const 오류 = await verify('응답의 error 가 "Forbidden" 으로 반환된다', 몸.error, 'Forbidden');
    const 코드 = await verify('관리자 계정 목록 응답 코드가 403 으로 반환된다', 응답.status(), 403);
    await verify("응답의 error 가 \"Forbidden\" 이고 응답 코드가 403 으로 반환된다", 오류 && 코드, true);
  });
});
