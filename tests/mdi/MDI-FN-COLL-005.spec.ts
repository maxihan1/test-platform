import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';
import { 시드컬렉션번호, 응답읽기 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COLL-005',
  name: '컬렉션 주인에게 차단당한 계정으로 개발자 친구들 컬렉션 GET /api/v1/collections/{id} 호출 시 응답 코드가 403 이고 error 가 "This action is not allowed" 로 반환된다',
  apiDoc: 1,
  precondition: ["컬렉션 주인에게 차단당한 계정 토큰 보유"],
  params: z.object({
    blockedPassword: z.string().describe('컬렉션 주인에게 차단당한 계정 토큰').optional().meta({ secret: true, account: '컬렉션 주인에게 차단당한 계정' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  let 번호 = '';
  await test.step("hana_photo 의 개발자 친구들 컬렉션 번호 조회", async () => {
    번호 = await 시드컬렉션번호(request, 'hana_photo', '개발자 친구들');
    await verify('개발자 친구들 컬렉션 번호가 조회된다', 번호 === '', false, { blocker: true });
  });
  await test.step("컬렉션 주인에게 차단당한 계정으로 개발자 친구들 컬렉션 GET /api/v1/collections/{id} 호출", async () => {
    const 받은 = await 응답읽기(await request.get(`/api/v1/collections/${번호}`, { headers: 인증머리(params.blockedPassword) }));
    const 코드 = await verify('상태 코드가 403 으로 반환된다', 받은.status, 403);
    const 오류 = await verify('error 가 "This action is not allowed" 로 반환된다', 받은.body.error, 'This action is not allowed');
    await verify('응답 코드가 403 이고 error 가 "This action is not allowed" 로 반환된다', 코드 && 오류, true);
  });
});
