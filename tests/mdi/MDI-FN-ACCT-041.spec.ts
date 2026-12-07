import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호 } from './helpers/api.helper.js';
import { 관계바꾸기 } from './helpers/account.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ACCT-041',
  name: "팔로우한 계정에 POST /api/v1/accounts/{id}/endorse 호출 시 관계의 endorsed 가 true 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  const 토큰 = params.user1Password;
  let 계정 = '';
  try {
    await test.step('qa_feat_12 계정 팔로우', async () => {
      계정 = await 계정번호(request, 'qa_feat_12');
      const 관계 = await 관계바꾸기(request, 토큰, 계정, 'follow');
      await verify('qa_feat_12 를 팔로우한 상태로 반환된다', 관계.body.following, true, { blocker: true });
    });
    await test.step("팔로우한 계정에 POST /api/v1/accounts/{id}/endorse 호출", async () => {
      const 관계 = await 관계바꾸기(request, 토큰, 계정, 'endorse');
      await verify("관계의 endorsed 가 true 로 반환된다", 관계.body.endorsed, true);
    });
  } finally {
    if (계정 !== '') {
      await 관계바꾸기(request, 토큰, 계정, 'unendorse');
      await 관계바꾸기(request, 토큰, 계정, 'unfollow');
    }
  }
});
