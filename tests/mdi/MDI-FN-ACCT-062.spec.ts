import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 관계조회, 내계정 } from './helpers/api.helper.js';
import { 관계바꾸기, 팔로우요청처리 } from './helpers/account.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ACCT-062',
  name: "두 번째 사용자가 보낸 팔로우 요청에 POST /api/v1/follow_requests/{account_id}/reject 호출 시 관계의 requested_by 가 false 이고 followed_by 가 false 로 반환된다",
  apiDoc: 1,
  held: '보류 — 팔로우 요청을 받는 잠긴 계정',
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
    await test.step('두 번째 사용자가 나에게 팔로우 요청', async () => {
      나 = (await 내계정(request, 토큰)).id;
      둘째 = (await 내계정(request, params.user2Password)).id;
      await 관계바꾸기(request, params.user2Password, 나, 'follow');
      const 관계 = await 관계조회(request, 토큰, 둘째);
      await verify('두 번째 사용자의 팔로우 요청이 조회된다', 관계.body.requested_by, true, { blocker: true });
    });
    await test.step("두 번째 사용자가 보낸 팔로우 요청에 POST /api/v1/follow_requests/{account_id}/reject 호출", async () => {
      const 관계 = await 팔로우요청처리(request, 토큰, 둘째, 'reject');
      const 요청 = await verify('거절 후 관계의 requested_by 가 false 로 반환된다', 관계.body.requested_by, false);
      const 팔로워 = await verify('거절 후 관계의 followed_by 가 false 로 반환된다', 관계.body.followed_by, false);
      await verify("관계의 requested_by 가 false 이고 followed_by 가 false 로 반환된다", 요청 && 팔로워, true);
    });
  } finally {
    if (나 !== '') await 관계바꾸기(request, params.user2Password, 나, 'unfollow');
  }
});
