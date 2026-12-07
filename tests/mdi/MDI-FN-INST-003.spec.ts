import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-INST-003',
  name: "GET /api/v2/instance 호출 시 domain 이 mastodon.maxihan.com 이고 languages 가 [\"ko\"] 로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  await test.step("GET /api/v2/instance 호출", async () => {
    const 응답 = await request.get('/api/v2/instance');
    const 몸 = (await 응답.json()) as Record<string, unknown>;
    const 값1 = await verify("domain 이 mastodon.maxihan.com 으로 반환된다", 몸.domain, 'mastodon.maxihan.com');
    const 값2 = await verify("languages 가 [\"ko\"] 로 반환된다", JSON.stringify(몸.languages), '["ko"]');
    await verify("domain 이 mastodon.maxihan.com 이고 languages 가 [\"ko\"] 로 반환된다", 값1 && 값2, true);
  });
});
