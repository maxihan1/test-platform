import { defineCase, test, verify } from '@platform/kit';

import { 응답읽기, 태그이름 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-SEARCH-013',
  name: "쓰인 적 없는 이름으로 GET /api/v1/tags/{name} 호출 시 응답의 name 이 요청한 이름으로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request }) => {
  await test.step("쓰인 적 없는 이름으로 GET /api/v1/tags/{name} 호출", async () => {
    const 이름 = 태그이름();
    const 받은 = await 응답읽기(await request.get(`/api/v1/tags/${이름}`));
    await verify("응답의 name 이 요청한 이름으로 반환된다", 받은.body.name, 이름);
  });
});
