import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-INST-025',
  name: "토큰 없이 GET /api/v1/donation_campaigns 호출 시 응답 코드가 422 로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request }) => {
  await test.step("토큰 없이 GET /api/v1/donation_campaigns 호출", async () => {
    const 응답 = await request.get("/api/v1/donation_campaigns");
    await verify("응답 코드가 422 로 반환된다", 응답.status(), 422);
  });
});
