import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-041',
  name: "limit=500 으로 GET /api/v1/admin/domain_blocks 호출 시 관리 도메인 차단 500건 이하가 반환된다",
  apiDoc: 1,
  precondition: ["어드민 키 보유"],
  params: z.object({
    limit: z.number().int().describe('limit 값 — 정수').default(500),
  }),
  expected: null,
  techniques: ['경계값 분석'],
});

test(spec, async ({ admin, params }) => {
  await test.step("limit=500 으로 GET /api/v1/admin/domain_blocks 호출", async () => {
    const 응답 = await admin.get(`/api/v1/admin/domain_blocks?limit=${params.limit}`);
    const 목록 = (await 응답.json()) as Array<Record<string, unknown>>;
    await verify("관리 도메인 차단 500건 이하가 반환된다", 목록.length <= 500, true);
  });
});
