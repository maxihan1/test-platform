import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ME-030',
  name: "GET /api/v1/annual_reports 호출 시 응답에 annual_reports · accounts · statuses 배열이 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  await test.step("GET /api/v1/annual_reports 호출", async () => {
    const 응답 = await request.get('/api/v1/annual_reports', { headers: 인증머리(params.user1Password) });
    const 몸 = (await 응답.json()) as Record<string, unknown>;
    const 결산 = await verify('응답에 annual_reports 배열이 반환된다', Array.isArray(몸.annual_reports), true);
    const 계정 = await verify('응답에 accounts 배열이 반환된다', Array.isArray(몸.accounts), true);
    const 글 = await verify('응답에 statuses 배열이 반환된다', Array.isArray(몸.statuses), true);
    await verify("응답에 annual_reports · accounts · statuses 배열이 반환된다", 결산 && 계정 && 글, true);
  });
});
