import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내계정, 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-OAUTH-026',
  name: "profile 범위 토큰으로 POST /oauth/userinfo 호출 시 응답의 preferred_username 이 일반 회원 계정 이름으로 반환된다",
  apiDoc: 1,
  precondition: ["profile 범위 토큰 보유"],
  params: z.object({
    profilePassword: z.string().describe('profile 범위 토큰').optional().meta({ secret: true, account: 'profile 범위 토큰' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 이름 = '';
  await test.step('profile 범위 토큰의 계정 이름 조회', async () => {
    const 나 = await 내계정(request, params.profilePassword);
    이름 = typeof 나.body.username === 'string' ? 나.body.username : '';
    await verify('profile 범위 토큰의 계정 이름이 조회된다', 이름 !== '', true, { blocker: true });
  });
  await test.step("profile 범위 토큰으로 POST /oauth/userinfo 호출", async () => {
    const 응답 = await request.post('/oauth/userinfo', { headers: 인증머리(params.profilePassword) });
    const 몸 = (await 응답.json()) as { preferred_username?: unknown };
    await verify("응답의 preferred_username 이 일반 회원 계정 이름으로 반환된다", 몸.preferred_username, 이름);
  });
});
