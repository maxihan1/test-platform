import { defineCase, test, verify } from '@platform/kit';

import { 가짜IP, 가짜IP머리 } from './helpers/signup.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-070',
  name: "토큰 없이 GET /api/v1/timelines/public 호출 시 X-RateLimit-Limit · X-RateLimit-Remaining · X-RateLimit-Reset 헤더가 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  await test.step("토큰 없이 GET /api/v1/timelines/public 호출", async () => {
    const 응답 = await request.get('/api/v1/timelines/public', { headers: 가짜IP머리(가짜IP()) });
    const 헤더 = 응답.headers();
    const 한도 = await verify('X-RateLimit-Limit 헤더가 반환된다', 헤더['x-ratelimit-limit'] !== undefined, true);
    const 남은수 = await verify('X-RateLimit-Remaining 헤더가 반환된다', 헤더['x-ratelimit-remaining'] !== undefined, true);
    const 초기화 = await verify('X-RateLimit-Reset 헤더가 반환된다', 헤더['x-ratelimit-reset'] !== undefined, true);
    await verify("X-RateLimit-Limit · X-RateLimit-Remaining · X-RateLimit-Reset 헤더가 반환된다", 한도 && 남은수 && 초기화, true);
  });
});
