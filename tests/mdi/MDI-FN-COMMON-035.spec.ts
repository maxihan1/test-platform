import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-035',
  name: "limit=100 으로 GET /api/v1/accounts/{id}/collections 호출 시 컬렉션 100건 이하가 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음", "시드 계정 hana_photo 등록 상태"],
  params: z.object({
    limit: z.number().int().describe('limit 값 — 정수').default(100),
  }),
  expected: null,
  techniques: ['경계값 분석'],
});

test(spec, async ({ request, params }) => {
  let 계정 = '';
  await test.step('시드 계정 hana_photo 번호 조회', async () => {
    계정 = await 계정번호(request, 'hana_photo');
    await verify('준비한 대상 번호가 조회된다', 계정 === '', false, { blocker: true });
  });
  await test.step("limit=100 으로 GET /api/v1/accounts/{id}/collections 호출", async () => {
    const 응답 = await request.get(`/api/v1/accounts/${계정}/collections?limit=${params.limit}`);
    const 몸 = (await 응답.json()) as Record<string, unknown>;
    await verify("컬렉션 100건 이하가 반환된다", Array.isArray(몸.collections) && 몸.collections.length <= 100, true);
  });
});
