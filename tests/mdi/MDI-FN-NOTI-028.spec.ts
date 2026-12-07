import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';
import { 알림정책바꾸기, 알림정책조회, 응답읽기 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-NOTI-028',
  name: "v2 for_not_following 을 drop 으로 둔 뒤 GET /api/v1/notifications/policy 호출 시 filter_not_following 이 true 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 원래값: unknown;
  try {
    await test.step("알림 정책 원래 값 조회", async () => {
      const 원래 = await 알림정책조회(request, params.user1Password);
      원래값 = 원래.body.for_not_following;
      await verify('알림 정책이 조회된다', 원래.status, 200, { blocker: true });
    });
    await test.step("v2 for_not_following 을 drop 으로 둔 뒤 GET /api/v1/notifications/policy 호출", async () => {
      await 알림정책바꾸기(request, params.user1Password, { for_not_following: 'drop' });
      const 응답 = await request.get('/api/v1/notifications/policy', { headers: 인증머리(params.user1Password) });
      const 받은 = await 응답읽기(응답);
      await verify("filter_not_following 이 true 로 반환된다", 받은.body.filter_not_following, true);
    });
  } finally {
    if (typeof 원래값 === 'string') await 알림정책바꾸기(request, params.user1Password, { for_not_following: 원래값 });
  }
});
