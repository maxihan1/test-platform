import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-INST-010',
  name: "GET /api/v2/instance 호출 시 api_versions.mastodon 이 11 로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  await test.step("GET /api/v2/instance 호출", async () => {
    const 응답 = await request.get('/api/v2/instance');
    const 몸 = (await 응답.json()) as Record<string, unknown>;
    await verify("api_versions.mastodon 이 11 로 반환된다", (몸.api_versions as Record<string, unknown> | undefined)?.mastodon, 11);
  });
});
