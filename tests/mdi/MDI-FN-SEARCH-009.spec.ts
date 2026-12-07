import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 응답읽기 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-SEARCH-009',
  name: "q=카페 로 GET /api/v2/search 호출 시 statuses 가 빈 배열로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: z.object({
    검색어: z.string().min(1).describe('검색어 — 빈 글이 아닌 아무 낱말').default('카페'),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  await test.step("q=카페 로 GET /api/v2/search 호출", async () => {
    const 받은 = await 응답읽기(await request.get(`/api/v2/search?q=${encodeURIComponent(params.검색어)}`));
    await verify("statuses 가 빈 배열로 반환된다", JSON.stringify(받은.body.statuses), '[]');
  });
});
