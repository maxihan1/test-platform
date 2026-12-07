import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-029',
  name: "limit=40 으로 GET /api/v2/search?type=accounts&q=qa 호출 시 검색 계정 40건 이하가 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    limit: z.number().int().describe('limit 값 — 정수').default(40),
  }),
  expected: null,
  techniques: ['경계값 분석'],
});

test(spec, async ({ request, params }) => {
  await test.step("limit=40 으로 GET /api/v2/search?type=accounts&q=qa 호출", async () => {
    const 응답 = await request.get(`/api/v2/search?type=accounts&q=qa&limit=${params.limit}`, { headers: 인증머리(params.user1Password) });
    const 몸 = (await 응답.json()) as Record<string, unknown>;
    await verify("검색 계정 40건 이하가 반환된다", Array.isArray(몸.accounts) && 몸.accounts.length <= 40, true);
  });
});
