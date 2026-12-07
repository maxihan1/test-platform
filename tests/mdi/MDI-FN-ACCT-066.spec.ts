import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ACCT-066',
  name: "일반 회원 토큰으로 GET /api/v2/suggestions 호출 시 추천 배열의 항목마다 account 가 반환된다",
  apiDoc: 1,
  held: '보류 — 추천 계정',
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  await test.step("일반 회원 토큰으로 GET /api/v2/suggestions 호출", async () => {
    const 응답 = await request.get('/api/v2/suggestions', { headers: 인증머리(params.user1Password) });
    const 목록 = (await 응답.json()) as { account?: unknown }[];
    await verify('추천이 1건 이상 반환된다', 목록.length >= 1, true, { blocker: true });
    await verify("추천 배열의 항목마다 account 가 반환된다", 목록.every((항목) => typeof 항목.account === 'object' && 항목.account !== null), true);
  });
});
