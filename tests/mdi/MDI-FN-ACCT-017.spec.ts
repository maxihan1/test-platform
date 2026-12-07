import { defineCase, test, verify } from '@platform/kit';

import { 계정번호 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ACCT-017',
  name: "hana_photo 번호로 토큰 없이 GET /api/v1/accounts/{id}/featured_tags 호출 시 추천 해시태그 배열이 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  let 계정 = '';
  await test.step('hana_photo 계정 번호 조회', async () => {
    계정 = await 계정번호(request, 'hana_photo');
    await verify('hana_photo 계정 번호가 조회된다', 계정 !== '', true, { blocker: true });
  });
  await test.step("hana_photo 번호로 토큰 없이 GET /api/v1/accounts/{id}/featured_tags 호출", async () => {
    const 응답 = await request.get(`/api/v1/accounts/${계정}/featured_tags`);
    await verify("추천 해시태그 배열이 반환된다", Array.isArray(await 응답.json()), true);
  });
});
