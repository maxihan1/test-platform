import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-SEARCH-003',
  name: "로그인한 토큰으로 offset=1 · type=accounts 검색 시 검색 응답 코드가 200 으로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  await test.step("로그인한 토큰으로 offset=1 · type=accounts 검색", async () => {
    const 응답 = await request.get('/api/v2/search?q=hana&type=accounts&offset=1', { headers: 인증머리(params.user1Password) });
    await verify("검색 응답 코드가 200 으로 반환된다", 응답.status(), 200);
  });
});
