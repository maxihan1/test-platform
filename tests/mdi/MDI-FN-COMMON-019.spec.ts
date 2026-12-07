import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-019',
  name: "limit=40 으로 GET /api/v1/timelines/public 호출 시 글 40건 이하가 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: z.object({
    limit: z.number().int().describe('limit 값 — 정수').default(40),
  }),
  expected: null,
  techniques: ['경계값 분석'],
});

test(spec, async ({ request, params }) => {
  await test.step("limit=40 으로 GET /api/v1/timelines/public 호출", async () => {
    const 응답 = await request.get(`/api/v1/timelines/public?limit=${params.limit}`);
    const 목록 = (await 응답.json()) as Array<Record<string, unknown>>;
    await verify("글 40건 이하가 반환된다", 목록.length <= 40, true);
  });
});
