import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 응답읽기 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-SEARCH-001',
  name: "q=hana 로 GET /api/v2/search 호출 시 응답에 accounts · statuses · hashtags · collections 배열이 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: z.object({
    검색어: z.string().min(1).describe('검색어 — 빈 글이 아닌 아무 낱말').default('hana'),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  await test.step("q=hana 로 GET /api/v2/search 호출", async () => {
    const 받은 = await 응답읽기(await request.get(`/api/v2/search?q=${encodeURIComponent(params.검색어)}`));
    const 계정 = await verify('accounts 가 배열로 반환된다', Array.isArray(받은.body.accounts), true);
    const 글 = await verify('statuses 가 배열로 반환된다', Array.isArray(받은.body.statuses), true);
    const 태그 = await verify('hashtags 가 배열로 반환된다', Array.isArray(받은.body.hashtags), true);
    const 컬렉션 = await verify('collections 가 배열로 반환된다', Array.isArray(받은.body.collections), true);
    await verify("응답에 accounts · statuses · hashtags · collections 배열이 반환된다", 계정 && 글 && 태그 && 컬렉션, true);
  });
});
