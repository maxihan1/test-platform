import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-STREAM-029',
  name: "GET /api/v1/streaming/health 호출 시 스트리밍 서버 응답 OK 가 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  await test.step("GET /api/v1/streaming/health 호출", async () => {
    const 응답 = await request.get('/api/v1/streaming/health', { maxRedirects: 0 });
    await verify('상태 확인이 넘겨주기 없이 200 으로 응답된다', 응답.status(), 200);
    await verify("스트리밍 서버 응답 OK 가 반환된다", (await 응답.text()).trim(), 'OK');
  });
});
