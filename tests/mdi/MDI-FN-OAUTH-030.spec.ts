import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-OAUTH-030',
  name: "read 범위 앱 토큰으로 GET /api/v1/timelines/public 호출 시 read:statuses 가 필요한 API 의 응답 코드가 200 으로 반환된다",
  apiDoc: 1,
  precondition: ["read 범위 앱 토큰 보유"],
  params: null,
  expected: null,
});

test(spec, async ({ api }) => {
  await test.step("read 범위 앱 토큰으로 GET /api/v1/timelines/public 호출", async () => {
    const 응답 = await api('Mastodon 앱').get('/api/v1/timelines/public?limit=1');
    await verify("read:statuses 가 필요한 API 의 응답 코드가 200 으로 반환된다", 응답.status(), 200);
  });
});
