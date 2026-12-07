import { defineCase, test, verify } from '@platform/kit';

import { 계정번호 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ACCT-028',
  name: "토큰 없이 POST /api/v1/accounts/{id}/remove_from_followers 호출 시 응답 코드가 401 로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음", "hana_photo 계정 있음"],
  params: null,
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request }) => {
  let 계정 = '';
  await test.step("hana_photo 계정 번호 조회", async () => {
    계정 = await 계정번호(request, 'hana_photo');
    await verify('준비한 대상 번호가 조회된다', [계정].includes(''), false, { blocker: true });
  });
  await test.step("토큰 없이 POST /api/v1/accounts/{id}/remove_from_followers 호출", async () => {
    const 응답 = await request.post(`/api/v1/accounts/${계정}/remove_from_followers`);
    await verify("응답 코드가 401 로 반환된다", 응답.status(), 401);
  });
});
