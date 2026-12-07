import { defineCase, test, verify } from '@platform/kit';

import { 응답읽기 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-SEARCH-006',
  name: '토큰 없이 resolve=true 로 GET /api/v2/search 호출 시 응답 코드가 401 이고 error 가 "Search queries that resolve remote resources are not supported without authentication" 으로 반환된다',
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request }) => {
  await test.step("토큰 없이 resolve=true 로 GET /api/v2/search 호출", async () => {
    const 받은 = await 응답읽기(await request.get('/api/v2/search?q=hana&resolve=true'));
    const 코드 = await verify('상태 코드가 401 로 반환된다', 받은.status, 401);
    const 오류 = await verify('error 가 "Search queries that resolve remote resources are not supported without authentication" 으로 반환된다', 받은.body.error, 'Search queries that resolve remote resources are not supported without authentication');
    await verify('응답 코드가 401 이고 error 가 "Search queries that resolve remote resources are not supported without authentication" 으로 반환된다', 코드 && 오류, true);
  });
});
