import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 프로필조회 } from './helpers/account.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ME-016',
  name: "GET /api/v1/profile 호출 시 응답에 편집용 프로필의 display_name 이 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  await test.step("GET /api/v1/profile 호출", async () => {
    const 프로필 = await 프로필조회(request, params.user1Password);
    await verify("응답에 편집용 프로필의 display_name 이 반환된다", typeof 프로필.body.display_name, 'string');
  });
});
