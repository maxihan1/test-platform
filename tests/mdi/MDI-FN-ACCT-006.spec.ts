import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ACCT-006',
  name: "일반 회원 토큰으로 q=hana 로 GET /api/v1/accounts/search 호출 시 검색 결과에 hana_photo 가 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  await test.step("일반 회원 토큰으로 q=hana 로 GET /api/v1/accounts/search 호출", async () => {
    const 응답 = await request.get('/api/v1/accounts/search?q=hana', { headers: 인증머리(params.user1Password) });
    const 목록 = (await 응답.json()) as { acct?: unknown }[];
    await verify("검색 결과에 hana_photo 가 반환된다", 목록.some((계정) => 계정.acct === 'hana_photo'), true);
  });
});
