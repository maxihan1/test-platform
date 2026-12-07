import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-STREAM-001',
  name: "GET /api/v2/instance 호출 시 configuration.urls.streaming 이 wss://mastodon.maxihan.com 으로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  await test.step("GET /api/v2/instance 호출", async () => {
    const 응답 = await request.get('/api/v2/instance');
    const 몸 = (await 응답.json()) as { configuration?: { urls?: { streaming?: unknown } } };
    await verify("configuration.urls.streaming 이 wss://mastodon.maxihan.com 으로 반환된다", 몸.configuration?.urls?.streaming, 'wss://mastodon.maxihan.com');
  });
});
