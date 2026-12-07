import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-OAUTH-041',
  name: "토큰 없이 GET /api/v1/timelines/public 호출 시 공개 타임라인 응답 코드가 200 으로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  await test.step("토큰 없이 GET /api/v1/timelines/public 호출", async () => {
    const 응답 = await request.get('/api/v1/timelines/public?limit=1');
    await verify("공개 타임라인 응답 코드가 200 으로 반환된다", 응답.status(), 200);
  });
});
