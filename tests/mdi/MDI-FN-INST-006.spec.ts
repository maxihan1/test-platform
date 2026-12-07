import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-INST-006',
  name: "GET /api/v2/instance 호출 시 configuration.accounts 가 max_display_name_length 40 · max_note_length 500 · max_featured_tags 10 · max_pinned_statuses 5 · max_profile_fields 4 로 반환된다",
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
    const 값1 = await verify("configuration.accounts.max_display_name_length 가 40 로 반환된다", 설정?.accounts?.max_display_name_length, 40);
    const 값2 = await verify("configuration.accounts.max_note_length 가 500 로 반환된다", 설정?.accounts?.max_note_length, 500);
    const 값3 = await verify("configuration.accounts.max_featured_tags 가 10 로 반환된다", 설정?.accounts?.max_featured_tags, 10);
    const 값4 = await verify("configuration.accounts.max_pinned_statuses 가 5 로 반환된다", 설정?.accounts?.max_pinned_statuses, 5);
    const 값5 = await verify("configuration.accounts.max_profile_fields 가 4 로 반환된다", 설정?.accounts?.max_profile_fields, 4);
    await verify("configuration.accounts 가 max_display_name_length 40 · max_note_length 500 · max_featured_tags 10 · max_pinned_statuses 5 · max_profile_fields 4 로 반환된다", 값1 && 값2 && 값3 && 값4 && 값5, true);
  });
});
