import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-STREAM-022',
  name: "토큰 없이 GET /api/v1/streaming/health 호출 시 text/plain 응답 본문이 OK 로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  await test.step("토큰 없이 GET /api/v1/streaming/health 호출", async () => {
    const 응답 = await request.get('/api/v1/streaming/health');
    const 종류 = await verify('Content-Type 헤더가 text/plain 으로 반환된다', (응답.headers()['content-type'] ?? '').split(';')[0]?.trim(), 'text/plain');
    const 본문 = await verify('상태 확인 응답 본문이 OK 로 반환된다', (await 응답.text()).trim(), 'OK');
    await verify("text/plain 응답 본문이 OK 로 반환된다", 종류 && 본문, true);
  });
});
