import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 컬렉션만들기, 컬렉션지우기 } from './helpers/api.helper.js';
import { 응답읽기 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COLL-001',
  name: "name · sensitive 로 POST /api/v1/collections 호출 후 조회 · 삭제 · 다시 조회 시 만든 컬렉션이 조회되고 삭제 뒤 조회 응답 코드가 404 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  const 이름 = 고유이름('coll');
  let 번호 = '';
  try {
    await test.step("name · sensitive 로 POST /api/v1/collections 호출 후 조회 · 삭제 · 다시 조회", async () => {
      번호 = (await 컬렉션만들기(request, params.user1Password, { name: 이름, sensitive: false, discoverable: true })).id;
      const 조회 = await 응답읽기(await request.get(`/api/v1/collections/${번호}`));
      const 컬렉션 = 조회.body.collection as Record<string, unknown> | undefined;
      const 있다 = await verify('만든 컬렉션의 name 이 조회된다', 컬렉션?.name, 이름);
      await 컬렉션지우기(request, params.user1Password, 번호);
      const 다시 = await request.get(`/api/v1/collections/${번호}`);
      const 없다 = await verify('삭제 뒤 컬렉션 조회 응답 코드가 404 로 반환된다', 다시.status(), 404);
      await verify("만든 컬렉션이 조회되고 삭제 뒤 조회 응답 코드가 404 로 반환된다", 있다 && 없다, true);
    });
  } finally {
    await 컬렉션지우기(request, params.user1Password, 번호);
  }
});
