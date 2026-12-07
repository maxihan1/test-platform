import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-STREAM-023',
  name: "토큰 없이 GET /api/v1/streaming/public 호출 시 응답 코드가 401 이고 error 가 \"Missing access token\" 으로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request }) => {
  await test.step("토큰 없이 GET /api/v1/streaming/public 호출", async () => {
    const 응답 = await request.get('/api/v1/streaming/public', { timeout: 10_000 });
    const 몸 = (await 응답.json()) as { error?: unknown };
    const 코드 = await verify('토큰 없는 스트림 응답 코드가 401 로 반환된다', 응답.status(), 401);
    const 오류 = await verify('error 가 "Missing access token" 으로 반환된다', 몸.error, 'Missing access token');
    await verify("응답 코드가 401 이고 error 가 \"Missing access token\" 으로 반환된다", 코드 && 오류, true);
  });
});
