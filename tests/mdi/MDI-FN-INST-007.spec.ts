import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-INST-007',
  name: "GET /api/v2/instance 호출 시 configuration.media_attachments 가 description_limit 10000 · image_size_limit 16777216 · image_matrix_limit 33177600 · video_size_limit 103809024 · video_matrix_limit 8294400 · video_frame_rate_limit 120 으로 반환된다",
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
    const 값1 = await verify("configuration.media_attachments.description_limit 가 10000 로 반환된다", 설정?.media_attachments?.description_limit, 10000);
    const 값2 = await verify("configuration.media_attachments.image_size_limit 가 16777216 로 반환된다", 설정?.media_attachments?.image_size_limit, 16777216);
    const 값3 = await verify("configuration.media_attachments.image_matrix_limit 가 33177600 로 반환된다", 설정?.media_attachments?.image_matrix_limit, 33177600);
    const 값4 = await verify("configuration.media_attachments.video_size_limit 가 103809024 로 반환된다", 설정?.media_attachments?.video_size_limit, 103809024);
    const 값5 = await verify("configuration.media_attachments.video_matrix_limit 가 8294400 로 반환된다", 설정?.media_attachments?.video_matrix_limit, 8294400);
    const 값6 = await verify("configuration.media_attachments.video_frame_rate_limit 가 120 로 반환된다", 설정?.media_attachments?.video_frame_rate_limit, 120);
    await verify("configuration.media_attachments 가 description_limit 10000 · image_size_limit 16777216 · image_matrix_limit 33177600 · video_size_limit 103809024 · video_matrix_limit 8294400 · video_frame_rate_limit 120 으로 반환된다", 값1 && 값2 && 값3 && 값4 && 값5 && 값6, true);
  });
});
