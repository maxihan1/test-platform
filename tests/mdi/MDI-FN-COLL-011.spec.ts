import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호, 인증머리 } from './helpers/api.helper.js';
import { 응답읽기 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COLL-011',
  name: "컬렉션 주인에게 차단당한 계정으로 hana_photo 의 GET /api/v1/accounts/{account_id}/collections 호출 시 응답이 200 과 빈 collections 로 반환된다",
  apiDoc: 1,
  precondition: ["컬렉션 주인에게 차단당한 계정 토큰 보유"],
  params: z.object({
    blockedPassword: z.string().describe('컬렉션 주인에게 차단당한 계정 토큰').optional().meta({ secret: true, account: '컬렉션 주인에게 차단당한 계정' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 계정 = '';
  await test.step("hana_photo 계정 번호 조회", async () => {
    계정 = await 계정번호(request, 'hana_photo');
    await verify('hana_photo 계정 번호가 조회된다', 계정 === '', false, { blocker: true });
  });
  await test.step("컬렉션 주인에게 차단당한 계정으로 hana_photo 의 GET /api/v1/accounts/{account_id}/collections 호출", async () => {
    const 받은 = await 응답읽기(await request.get(`/api/v1/accounts/${계정}/collections`, { headers: 인증머리(params.blockedPassword) }));
    const 코드 = await verify('상태 코드가 200 으로 반환된다', 받은.status, 200);
    const 비었다 = await verify('collections 가 빈 배열로 반환된다', JSON.stringify(받은.body.collections), '[]');
    await verify("응답이 200 과 빈 collections 로 반환된다", 코드 && 비었다, true);
  });
});
