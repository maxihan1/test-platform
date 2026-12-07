import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-INST-005',
  name: "GET /api/v2/instance 호출 시 configuration.polls 가 max_options 4 · max_characters_per_option 50 · min_expiration 300 · max_expiration 2629746 으로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  await test.step("GET /api/v2/instance 호출", async () => {
    const 응답 = await request.get('/api/v2/instance');
    const 몸 = (await 응답.json()) as Record<string, unknown>;
    const 설정 = 몸.configuration as Record<string, Record<string, unknown> | undefined> | undefined;
    const 값1 = await verify("configuration.polls.max_options 가 4 로 반환된다", 설정?.polls?.max_options, 4);
    const 값2 = await verify("configuration.polls.max_characters_per_option 가 50 로 반환된다", 설정?.polls?.max_characters_per_option, 50);
    const 값3 = await verify("configuration.polls.min_expiration 가 300 로 반환된다", 설정?.polls?.min_expiration, 300);
    const 값4 = await verify("configuration.polls.max_expiration 가 2629746 로 반환된다", 설정?.polls?.max_expiration, 2629746);
    await verify("configuration.polls 가 max_options 4 · max_characters_per_option 50 · min_expiration 300 · max_expiration 2629746 으로 반환된다", 값1 && 값2 && 값3 && 값4, true);
  });
});
