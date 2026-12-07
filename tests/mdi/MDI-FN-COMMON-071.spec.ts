import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리, 글지우기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-071',
  name: "POST /api/v1/statuses 로 글 작성 시 글 작성 응답에 X-RateLimit-Limit 헤더가 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 번호 = '';
  try {
    await test.step("POST /api/v1/statuses 로 글 작성", async () => {
      const 응답 = await request.post('/api/v1/statuses', { headers: 인증머리(params.user1Password), data: { status: 'qa-호출 한도 머리 시험', visibility: 'private' } });
      const 몸 = (await 응답.json()) as Record<string, unknown>;
      번호 = typeof 몸.id === 'string' ? 몸.id : '';
      await verify("글 작성 응답에 X-RateLimit-Limit 헤더가 반환된다", 응답.headers()['x-ratelimit-limit'] !== undefined, true);
    });
  } finally {
    await 글지우기(request, params.user1Password, 번호);
  }
});
