import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호, 고유이름, 인증머리, 컬렉션만들기, 컬렉션지우기, 줄목록 } from './helpers/api.helper.js';
import { 응답읽기 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COLL-016',
  name: "내 컬렉션 항목을 DELETE /api/v1/collections/{collection_id}/items/{id} 로 제거 후 조회 시 제거한 계정이 컬렉션에 반환되지 않는다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  const 머리 = 인증머리(params.user1Password);
  let 번호 = '';
  let 계정 = '';
  let 항목 = '';
  try {
    await test.step("계정 하나를 넣은 내 컬렉션 생성", async () => {
      계정 = await 계정번호(request, 'qa_feat_02');
      const 만든 = await 컬렉션만들기(request, params.user1Password, { name: 고유이름('coll'), sensitive: false, discoverable: true, account_ids: [계정] });
      번호 = 만든.id;
      const 컬렉션 = (만든.body.collection ?? {}) as Record<string, unknown>;
      항목 = String(줄목록({ items: 컬렉션.items }).find((i) => i.account_id === 계정)?.id ?? '');
      await verify('계정 하나를 넣은 내 컬렉션이 생성된다', 번호 === '' || 항목 === '', false, { blocker: true });
    });
    await test.step("내 컬렉션 항목을 DELETE /api/v1/collections/{collection_id}/items/{id} 로 제거 후 조회", async () => {
      await request.delete(`/api/v1/collections/${번호}/items/${항목}`, { headers: 머리 });
      const 받은 = await 응답읽기(await request.get(`/api/v1/collections/${번호}`, { headers: 머리 }));
      const 컬렉션 = (받은.body.collection ?? {}) as Record<string, unknown>;
      await verify("제거한 계정이 컬렉션에 반환되지 않는다", 줄목록({ items: 컬렉션.items }).map((i) => i.account_id).includes(계정), false);
    });
  } finally {
    await 컬렉션지우기(request, params.user1Password, 번호);
  }
});
