import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';
import { 응답읽기 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-SEARCH-011',
  name: "GET /api/v1/tags/카페 호출 시 응답의 name 이 카페 이고 following 이 true 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  await test.step("GET /api/v1/tags/카페 호출", async () => {
    const 받은 = await 응답읽기(await request.get(`/api/v1/tags/${encodeURIComponent('카페')}`, { headers: 인증머리(params.user1Password) }));
    const 이름 = await verify('name 값이 카페 로 반환된다', 받은.body.name, '카페');
    const 팔로우 = await verify('following 값이 true 로 반환된다', 받은.body.following, true);
    await verify("응답의 name 이 카페 이고 following 이 true 로 반환된다", 이름 && 팔로우, true);
  });
});
