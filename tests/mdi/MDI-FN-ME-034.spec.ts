import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ME-034',
  name: "결산이 없는 2000 년으로 GET /api/v1/annual_reports/{year} 호출 시 응답 코드가 404 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  await test.step("결산이 없는 2000 년으로 GET /api/v1/annual_reports/{year} 호출", async () => {
    const 응답 = await request.get('/api/v1/annual_reports/2000', { headers: 인증머리(params.user1Password) });
    await verify("응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
});
