import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 관계조회, 내계정 } from './helpers/api.helper.js';
import { 관계바꾸기 } from './helpers/account.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ACCT-027',
  name: "나를 팔로우한 두 번째 사용자에 POST /api/v1/accounts/{id}/remove_from_followers 호출 시 관계의 followed_by 가 false 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    user2Password: z.string().describe('두 번째 사용자 토큰').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  const 토큰 = params.user1Password;
  let 나 = '';
  let 둘째 = '';
  try {
    await test.step('두 번째 사용자가 나를 팔로우', async () => {
      나 = (await 내계정(request, 토큰)).id;
      둘째 = (await 내계정(request, params.user2Password)).id;
      await 관계바꾸기(request, params.user2Password, 나, 'follow');
      const 관계 = await 관계조회(request, 토큰, 둘째);
      await verify('두 번째 사용자가 나를 팔로우한 상태로 조회된다', 관계.body.followed_by, true, { blocker: true });
    });
    await test.step("나를 팔로우한 두 번째 사용자에 POST /api/v1/accounts/{id}/remove_from_followers 호출", async () => {
      const 관계 = await 관계바꾸기(request, 토큰, 둘째, 'remove_from_followers');
      await verify("관계의 followed_by 가 false 로 반환된다", 관계.body.followed_by, false);
    });
  } finally {
    if (나 !== '') await 관계바꾸기(request, params.user2Password, 나, 'unfollow');
  }
});
