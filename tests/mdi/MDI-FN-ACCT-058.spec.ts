import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 관계바꾸기, 내정보바꾸기, 팔로우요청처리 } from './helpers/account.helper.js';
import { 내계정, 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ACCT-058',
  name: "일반 회원이 잠긴 계정에 팔로우를 요청한 뒤 잠긴 계정 토큰으로 GET /api/v1/follow_requests 호출 시 팔로우 요청 목록에 일반 회원이 반환된다",
  apiDoc: 1,
  precondition: ["홈이 빈 계정 토큰 보유", "일반 회원 토큰 보유"],
  params: z.object({
    emptyPassword: z.string().describe('홈이 빈 계정 토큰').optional().meta({ secret: true, account: '홈이 빈 계정' }),
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 잠근계정 = '';
  let 요청한계정 = '';
  try {
    await test.step('홈이 빈 계정을 잠긴 계정으로 설정', async () => {
      요청한계정 = (await 내계정(request, params.user1Password)).id;
      잠근계정 = (await 내계정(request, params.emptyPassword)).id;
      const 설정 = await 내정보바꾸기(request, params.emptyPassword, { locked: true });
      await verify('계정이 잠긴 계정으로 설정된다', 설정.body.locked, true, { blocker: true });
    });
    await test.step('일반 회원이 잠긴 계정에 팔로우 요청', async () => {
      await 관계바꾸기(request, params.user1Password, 잠근계정, 'unfollow');
      const 관계 = await 관계바꾸기(request, params.user1Password, 잠근계정, 'follow');
      await verify('팔로우가 승인 대기 상태로 요청된다', 관계.body.requested, true, { blocker: true });
    });
    await test.step('잠긴 계정 토큰으로 GET /api/v1/follow_requests 호출', async () => {
      const 응답 = await request.get('/api/v1/follow_requests?limit=80', { headers: 인증머리(params.emptyPassword) });
      const 목록 = (await 응답.json()) as { id?: unknown }[];
      await verify('팔로우 요청 목록에 일반 회원이 반환된다', 목록.some((계정) => 계정.id === 요청한계정), true);
    });
  } finally {
    if (잠근계정 !== '') {
      await 팔로우요청처리(request, params.emptyPassword, 요청한계정, 'reject');
      await 내정보바꾸기(request, params.emptyPassword, { locked: false });
    }
  }
});
