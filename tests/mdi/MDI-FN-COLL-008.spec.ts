import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 인증머리, 컬렉션만들기, 컬렉션지우기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COLL-008',
  name: "내 컬렉션을 DELETE /api/v1/collections/{id} 로 삭제 후 조회 시 삭제한 컬렉션 조회 응답 코드가 404 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 번호 = '';
  try {
    await test.step("내 컬렉션 생성", async () => {
      번호 = (await 컬렉션만들기(request, params.user1Password, { name: 고유이름('coll'), sensitive: false, discoverable: true })).id;
      await verify('내 컬렉션이 생성된다', 번호 === '', false, { blocker: true });
    });
    await test.step("내 컬렉션을 DELETE /api/v1/collections/{id} 로 삭제 후 조회", async () => {
      await request.delete(`/api/v1/collections/${번호}`, { headers: 인증머리(params.user1Password) });
      const 응답 = await request.get(`/api/v1/collections/${번호}`);
      await verify("삭제한 컬렉션 조회 응답 코드가 404 로 반환된다", 응답.status(), 404);
    });
  } finally {
    await 컬렉션지우기(request, params.user1Password, 번호);
  }
});
