import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 인증머리, 컬렉션만들기, 컬렉션지우기 } from './helpers/api.helper.js';
import { 응답읽기 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COLL-006',
  name: "내 컬렉션 name 을 PATCH /api/v1/collections/{id} 로 수정 후 조회 시 컬렉션 name 이 바꾼 이름으로 반환된다",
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
    await test.step("내 컬렉션 name 을 PATCH /api/v1/collections/{id} 로 수정 후 조회", async () => {
      const 바꾼이름 = 고유이름('coll-edit');
      await request.patch(`/api/v1/collections/${번호}`, { headers: 인증머리(params.user1Password), data: { name: 바꾼이름 } });
      const 받은 = await 응답읽기(await request.get(`/api/v1/collections/${번호}`));
      const 컬렉션 = 받은.body.collection as Record<string, unknown> | undefined;
      await verify("컬렉션 name 이 바꾼 이름으로 반환된다", 컬렉션?.name, 바꾼이름);
    });
  } finally {
    await 컬렉션지우기(request, params.user1Password, 번호);
  }
});
