import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-INST-004',
  name: "GET /api/v2/instance 호출 시 configuration.statuses 가 max_characters 500 · max_media_attachments 4 · characters_reserved_per_url 23 으로 반환된다",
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
    const 값1 = await verify("configuration.statuses.max_characters 가 500 로 반환된다", 설정?.statuses?.max_characters, 500);
    const 값2 = await verify("configuration.statuses.max_media_attachments 가 4 로 반환된다", 설정?.statuses?.max_media_attachments, 4);
    const 값3 = await verify("configuration.statuses.characters_reserved_per_url 가 23 로 반환된다", 설정?.statuses?.characters_reserved_per_url, 23);
    await verify("configuration.statuses 가 max_characters 500 · max_media_attachments 4 · characters_reserved_per_url 23 으로 반환된다", 값1 && 값2 && 값3, true);
  });
});
