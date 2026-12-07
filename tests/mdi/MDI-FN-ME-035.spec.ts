import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ME-035',
  name: "GET /api/v1/annual_reports/2026/state 호출 시 state 가 available · generating · eligible · ineligible 가운데 하나로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  await test.step("GET /api/v1/annual_reports/2026/state 호출", async () => {
    const 응답 = await request.get('/api/v1/annual_reports/2026/state', { headers: 인증머리(params.user1Password) });
    const 몸 = (await 응답.json()) as { state?: unknown };
    await verify("state 가 available · generating · eligible · ineligible 가운데 하나로 반환된다", ['available', 'generating', 'eligible', 'ineligible'].includes(String(몸.state)), true);
  });
});
