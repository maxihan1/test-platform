import { defineCase, test, verify } from '@platform/kit';

import { 계정번호 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ACCT-002',
  name: "hana_photo · minjun_dev 번호를 id[]= 로 GET /api/v1/accounts 호출 시 계정 2건이 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  let 하나 = '';
  let 민준 = '';
  await test.step('hana_photo · minjun_dev 계정 번호 조회', async () => {
    하나 = await 계정번호(request, 'hana_photo');
    민준 = await 계정번호(request, 'minjun_dev');
    await verify('hana_photo 계정 번호가 조회된다', 하나 !== '', true, { blocker: true });
    await verify('minjun_dev 계정 번호가 조회된다', 민준 !== '', true, { blocker: true });
  });
  await test.step("hana_photo · minjun_dev 번호를 id[]= 로 GET /api/v1/accounts 호출", async () => {
    const 응답 = await request.get(`/api/v1/accounts?id[]=${하나}&id[]=${민준}`);
    const 목록 = (await 응답.json()) as unknown[];
    await verify("계정 2건이 반환된다", 목록.length, 2);
  });
});
