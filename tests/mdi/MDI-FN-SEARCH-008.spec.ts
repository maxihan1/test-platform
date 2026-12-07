import { defineCase, test, verify } from '@platform/kit';

import { 줄목록 } from './helpers/api.helper.js';
import { 응답읽기 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-SEARCH-008',
  name: "q=from: 으로 GET /api/v2/search 호출 시 응답이 200 과 빈 결과로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request }) => {
  await test.step("q=from: 으로 GET /api/v2/search 호출", async () => {
    const 받은 = await 응답읽기(await request.get(`/api/v2/search?q=${encodeURIComponent('from:')}`));
    const 건수 = ['accounts', 'statuses', 'hashtags'].map((칸) => 줄목록({ items: 받은.body[칸] }).length).reduce((a, b) => a + b, 0);
    const 코드 = await verify('상태 코드가 200 으로 반환된다', 받은.status, 200);
    const 비었다 = await verify('검색 결과가 0건 반환된다', 건수, 0);
    await verify("응답이 200 과 빈 결과로 반환된다", 코드 && 비었다, true);
  });
});
