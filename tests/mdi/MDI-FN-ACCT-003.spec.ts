import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ACCT-003',
  name: "id[]= 40개로 GET /api/v1/accounts 호출 시 응답 코드가 200 으로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: z.object({
    개수: z.number().int().describe('id[] 개수 — 1~40').default(40),
  }),
  expected: null,
  techniques: ['경계값 분석'],
});

test(spec, async ({ request, params }) => {
  let 계정 = '';
  await test.step('hana_photo 계정 번호 조회', async () => {
    계정 = await 계정번호(request, 'hana_photo');
    await verify('hana_photo 계정 번호가 조회된다', 계정 !== '', true, { blocker: true });
  });
  await test.step("id[]= 40개로 GET /api/v1/accounts 호출", async () => {
    const 묶음 = Array.from({ length: params.개수 }, (_, i) => `id[]=${(BigInt(계정) + BigInt(i)).toString()}`).join('&');
    const 응답 = await request.get(`/api/v1/accounts?${묶음}`);
    await verify("응답 코드가 200 으로 반환된다", 응답.status(), 200);
  });
});
