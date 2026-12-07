import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내계정, 인증머리, 줄목록 } from './helpers/api.helper.js';
import { 응답읽기 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COLL-012',
  name: "남의 컬렉션에 든 계정 번호로 GET /api/v1/accounts/{account_id}/in_collections 호출 시 QA 빠지기 시험 컬렉션이 반환된다",
  apiDoc: 1,
  precondition: ["남의 컬렉션에 든 계정 토큰 보유"],
  params: z.object({
    featuredPassword: z.string().describe('남의 컬렉션에 든 계정 토큰').optional().meta({ secret: true, account: '남의 컬렉션에 든 계정' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 계정 = '';
  await test.step("남의 컬렉션에 든 계정 번호 조회", async () => {
    계정 = (await 내계정(request, params.featuredPassword)).id;
    await verify('남의 컬렉션에 든 계정 번호가 조회된다', 계정 === '', false, { blocker: true });
  });
  await test.step("남의 컬렉션에 든 계정 번호로 GET /api/v1/accounts/{account_id}/in_collections 호출", async () => {
    const 받은 = await 응답읽기(await request.get(`/api/v1/accounts/${계정}/in_collections`, { headers: 인증머리(params.featuredPassword) }));
    const 묶음 = Array.isArray(받은.body.collections) ? 줄목록({ items: 받은.body.collections }) : 줄목록(받은.body);
    await verify("QA 빠지기 시험 컬렉션이 반환된다", 묶음.map((c) => c.name).includes('QA 빠지기 시험'), true);
  });
});
