import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-OAUTH-013',
  name: "앱 토큰으로 GET /api/v1/apps/verify_credentials 호출 시 응답의 name 에 앱 이름이 반환된다",
  apiDoc: 1,
  precondition: ["앱 토큰 보유"],
  params: null,
  expected: null,
});

test(spec, async ({ api }) => {
  await test.step("앱 토큰으로 GET /api/v1/apps/verify_credentials 호출", async () => {
    const 응답 = await api('Mastodon 앱').get('/api/v1/apps/verify_credentials');
    const 몸 = (await 응답.json()) as { name?: unknown };
    await verify("응답의 name 에 앱 이름이 반환된다", typeof 몸.name === 'string' && 몸.name !== '', true);
  });
});
