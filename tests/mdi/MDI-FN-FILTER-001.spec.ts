import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리, 줄목록 } from './helpers/api.helper.js';
import { 응답읽기 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-FILTER-001',
  name: "GET /api/v2/filters 호출 시 필터 목록에 스포일러가 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  await test.step("GET /api/v2/filters 호출", async () => {
    const 받은 = await 응답읽기(await request.get('/api/v2/filters', { headers: 인증머리(params.user1Password) }));
    await verify("필터 목록에 스포일러가 반환된다", 줄목록(받은.body).map((f) => f.title).includes('스포일러'), true);
  });
});
