import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-OAUTH-037',
  name: "profile 범위 토큰으로 GET /api/v1/timelines/home 호출 시 응답의 error 가 \"This action is outside the authorized scopes\" 로 반환된다",
  apiDoc: 1,
  precondition: ["profile 범위 토큰 보유", "일반 회원 토큰 보유"],
  params: z.object({
    profilePassword: z.string().describe('profile 범위 토큰').optional().meta({ secret: true, account: 'profile 범위 토큰' }),
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  await test.step("profile 범위 토큰으로 GET /api/v1/timelines/home 호출", async () => {
    const 응답 = await request.get('/api/v1/timelines/home', { headers: 인증머리(params.profilePassword) });
    const 몸 = (await 응답.json()) as { error?: unknown };
    await verify("응답의 error 가 \"This action is outside the authorized scopes\" 로 반환된다", 몸.error, 'This action is outside the authorized scopes');
  });
  await test.step("일반 회원 토큰으로 GET /oauth/userinfo 호출", async () => {
    const 응답 = await request.get('/oauth/userinfo', { headers: 인증머리(params.user1Password) });
    await verify("응답 코드가 403 으로 반환된다", 응답.status(), 403);
  });
});
