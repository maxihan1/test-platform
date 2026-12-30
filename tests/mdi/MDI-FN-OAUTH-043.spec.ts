import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 본문읽기, 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-OAUTH-043',
  name: "승인 대기 계정 토큰으로 GET /api/v1/accounts/verify_credentials 호출 시 응답 코드가 403 이고 error 가 \"Your login is currently pending approval\" 로 반환된다",
  apiDoc: 1,
  precondition: ["승인 대기 계정 토큰 보유"],
  params: z.object({
    pendingPassword: z.string().describe('승인 대기 계정 토큰').optional().meta({ secret: true, account: '승인 대기 계정' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  await test.step("승인 대기 계정 토큰으로 GET /api/v1/accounts/verify_credentials 호출", async () => {
    const 응답 = await request.get('/api/v1/accounts/verify_credentials', { headers: 인증머리(params.pendingPassword) });
    const 코드 = await verify('응답 코드가 403 으로 반환된다', 응답.status(), 403);
    const 오류 = await verify('응답의 error 가 "Your login is currently pending approval" 로 반환된다', (await 본문읽기(응답)).error, 'Your login is currently pending approval');
    await verify("응답 코드가 403 이고 error 가 \"Your login is currently pending approval\" 로 반환된다", 코드 && 오류, true);
  });
});
