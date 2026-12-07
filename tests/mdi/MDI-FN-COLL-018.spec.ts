import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 내계정, 인증머리, 컬렉션만들기, 컬렉션지우기, 줄목록 } from './helpers/api.helper.js';
import { 응답읽기 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COLL-018',
  name: "일반 회원 컬렉션에 든 남의 컬렉션에 든 계정이 POST /api/v1/collections/{collection_id}/items/{id}/revoke 호출 시 빠진 계정이 컬렉션에 반환되지 않는다",
  apiDoc: 1,
  precondition: ["남의 컬렉션에 든 계정 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    featuredPassword: z.string().describe('남의 컬렉션에 든 계정 토큰').optional().meta({ secret: true, account: '남의 컬렉션에 든 계정' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 번호 = '';
  let 계정 = '';
  let 항목 = '';
  try {
    await test.step("남의 컬렉션에 든 계정을 넣은 일반 회원 컬렉션 생성", async () => {
      계정 = (await 내계정(request, params.featuredPassword)).id;
      const 만든 = await 컬렉션만들기(request, params.user1Password, { name: 고유이름('coll'), sensitive: false, discoverable: true, account_ids: [계정] });
      번호 = 만든.id;
      const 컬렉션 = (만든.body.collection ?? {}) as Record<string, unknown>;
      항목 = String(줄목록({ items: 컬렉션.items }).find((i) => i.account_id === 계정)?.id ?? '');
      await verify('남의 컬렉션에 든 계정을 넣은 컬렉션이 생성된다', 번호 === '' || 항목 === '', false, { blocker: true });
    });
    await test.step("일반 회원 컬렉션에 든 남의 컬렉션에 든 계정이 POST /api/v1/collections/{collection_id}/items/{id}/revoke 호출", async () => {
      await request.post(`/api/v1/collections/${번호}/items/${항목}/revoke`, { headers: 인증머리(params.featuredPassword) });
      const 받은 = await 응답읽기(await request.get(`/api/v1/collections/${번호}`, { headers: 인증머리(params.user1Password) }));
      const 컬렉션 = (받은.body.collection ?? {}) as Record<string, unknown>;
      await verify("빠진 계정이 컬렉션에 반환되지 않는다", 줄목록({ items: 컬렉션.items }).map((i) => i.account_id).includes(계정), false);
    });
  } finally {
    await 컬렉션지우기(request, params.user1Password, 번호);
  }
});
