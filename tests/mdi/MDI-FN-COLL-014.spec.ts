import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호, 고유이름, 인증머리, 컬렉션만들기, 컬렉션지우기, 줄목록 } from './helpers/api.helper.js';
import { 응답읽기 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COLL-014',
  name: "내 컬렉션에 account_id 로 POST /api/v1/collections/{collection_id}/items 호출 후 조회 시 컬렉션 구성 계정에 추가한 계정이 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 번호 = '';
  let 계정 = '';
  try {
    await test.step("내 컬렉션과 넣을 계정 준비", async () => {
      번호 = (await 컬렉션만들기(request, params.user1Password, { name: 고유이름('coll'), sensitive: false, discoverable: true })).id;
      계정 = await 계정번호(request, 'qa_feat_01');
      await verify('내 컬렉션과 넣을 계정이 준비된다', 번호 === '' || 계정 === '', false, { blocker: true });
    });
    await test.step("내 컬렉션에 account_id 로 POST /api/v1/collections/{collection_id}/items 호출 후 조회", async () => {
      await request.post(`/api/v1/collections/${번호}/items`, { headers: 인증머리(params.user1Password), data: { account_id: 계정 } });
      const 받은 = await 응답읽기(await request.get(`/api/v1/collections/${번호}`, { headers: 인증머리(params.user1Password) }));
      const 컬렉션 = (받은.body.collection ?? {}) as Record<string, unknown>;
      await verify("컬렉션 구성 계정에 추가한 계정이 반환된다", 줄목록({ items: 컬렉션.items }).map((i) => i.account_id).includes(계정), true);
    });
  } finally {
    await 컬렉션지우기(request, params.user1Password, 번호);
  }
});
