import { defineCase, test, verify } from '@platform/kit';

import { 계정번호 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ACCT-001',
  name: "hana_photo 계정 번호로 GET /api/v1/accounts/{id} 호출 시 응답의 username 이 hana_photo 로 반환된다",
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
  await test.step("hana_photo 계정 번호로 GET /api/v1/accounts/{id} 호출", async () => {
    const 응답 = await request.get(`/api/v1/accounts/${계정}`);
    const 몸 = (await 응답.json()) as { username?: unknown };
    await verify("응답의 username 이 hana_photo 로 반환된다", 몸.username, 'hana_photo');
  });
});
