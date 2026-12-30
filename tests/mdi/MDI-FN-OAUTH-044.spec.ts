import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 본문읽기 } from './helpers/api.helper.js';
import { 가짜IP, 가짜IP머리 } from './helpers/signup.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-OAUTH-044',
  name: "사용자 토큰으로 POST /api/v1/accounts 호출 시 응답 코드가 403 이고 error 가 \"This method requires an client credentials authentication\" 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  await test.step("사용자 토큰으로 POST /api/v1/accounts 호출", async () => {
    const 응답 = await request.post('/api/v1/accounts', { headers: 가짜IP머리(가짜IP(), params.user1Password) });
    const 코드 = await verify('응답 코드가 403 으로 반환된다', 응답.status(), 403);
    const 오류 = await verify('응답의 error 가 "This method requires an client credentials authentication" 로 반환된다', (await 본문읽기(응답)).error, 'This method requires an client credentials authentication');
    await verify("응답 코드가 403 이고 error 가 \"This method requires an client credentials authentication\" 로 반환된다", 코드 && 오류, true);
  });
});
