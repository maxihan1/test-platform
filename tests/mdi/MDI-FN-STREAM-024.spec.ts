import { defineCase, test, verify } from '@platform/kit';

import { 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STREAM-024',
  name: "잘못된 토큰으로 GET /api/v1/streaming/public 호출 시 응답 코드가 401 이고 error 가 \"Invalid access token\" 으로 반환된다",
  apiDoc: 1,
  precondition: ["잘못된 토큰 보유"],
  params: null,
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request }) => {
  await test.step("잘못된 토큰으로 GET /api/v1/streaming/public 호출", async () => {
    const 응답 = await request.get('/api/v1/streaming/public', { headers: 인증머리('qa-wrong-token'), timeout: 10_000 });
    const 몸 = (await 응답.json()) as { error?: unknown };
    const 코드 = await verify('잘못된 토큰 스트림 응답 코드가 401 로 반환된다', 응답.status(), 401);
    const 오류 = await verify('error 가 "Invalid access token" 으로 반환된다', 몸.error, 'Invalid access token');
    await verify("응답 코드가 401 이고 error 가 \"Invalid access token\" 으로 반환된다", 코드 && 오류, true);
  });
});
