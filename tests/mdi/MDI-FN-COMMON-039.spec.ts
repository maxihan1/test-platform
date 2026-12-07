import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-039',
  name: "limit=200 으로 GET /api/v1/admin/accounts 호출 시 관리 계정 200건 이하가 반환된다",
  apiDoc: 1,
  precondition: ["어드민 키 보유"],
  params: z.object({
    limit: z.number().int().describe('limit 값 — 정수').default(200),
  }),
  expected: null,
  techniques: ['경계값 분석'],
});

test(spec, async ({ admin, params }) => {
  await test.step("limit=200 으로 GET /api/v1/admin/accounts 호출", async () => {
    const 응답 = await admin.get(`/api/v1/admin/accounts?limit=${params.limit}`);
    const 목록 = (await 응답.json()) as Array<Record<string, unknown>>;
    await verify("관리 계정 200건 이하가 반환된다", 목록.length <= 200, true);
  });
});
