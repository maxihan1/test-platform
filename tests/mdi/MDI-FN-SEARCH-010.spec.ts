import { defineCase, test, verify } from '@platform/kit';

import { 줄목록 } from './helpers/api.helper.js';
import { 응답읽기 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-SEARCH-010',
  name: "type=accounts · q=hana_photo 로 GET /api/v2/search 호출 시 accounts 에 hana_photo 가 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  await test.step("type=accounts · q=hana_photo 로 GET /api/v2/search 호출", async () => {
    const 받은 = await 응답읽기(await request.get('/api/v2/search?type=accounts&q=hana_photo'));
    const 이름들 = 줄목록({ items: 받은.body.accounts }).map((a) => a.acct);
    await verify("accounts 에 hana_photo 가 반환된다", 이름들.includes('hana_photo'), true);
  });
});
