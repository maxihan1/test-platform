import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 가짜IP, 가짜IP머리 } from './helpers/signup.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-072',
  name: "일반 회원 토큰으로 GET /api/v1/timelines/home 호출 시 X-RateLimit-Limit · X-RateLimit-Remaining · X-RateLimit-Reset 헤더가 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  await test.step("일반 회원 토큰으로 GET /api/v1/timelines/home 호출", async () => {
    const 응답 = await request.get('/api/v1/timelines/home', { headers: 가짜IP머리(가짜IP(), params.user1Password) });
    const 헤더 = 응답.headers();
    const 한도 = await verify('X-RateLimit-Limit 헤더가 반환된다', 헤더['x-ratelimit-limit'] !== undefined, true);
    const 남은수 = await verify('X-RateLimit-Remaining 헤더가 반환된다', 헤더['x-ratelimit-remaining'] !== undefined, true);
    const 초기화 = await verify('X-RateLimit-Reset 헤더가 반환된다', 헤더['x-ratelimit-reset'] !== undefined, true);
    await verify("X-RateLimit-Limit · X-RateLimit-Remaining · X-RateLimit-Reset 헤더가 반환된다", 한도 && 남은수 && 초기화, true);
  });
});
