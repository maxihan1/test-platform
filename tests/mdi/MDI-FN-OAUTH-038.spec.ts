import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-OAUTH-038',
  name: "토큰 없이 GET /api/v1/announcements 호출 시 응답의 error 가 \"This method requires an authenticated user\" 로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request }) => {
  await test.step("토큰 없이 GET /api/v1/announcements 호출", async () => {
    const 응답 = await request.get('/api/v1/announcements');
    const 몸 = (await 응답.json()) as { error?: unknown };
    await verify("응답의 error 가 \"This method requires an authenticated user\" 로 반환된다", 몸.error, 'This method requires an authenticated user');
  });
});
