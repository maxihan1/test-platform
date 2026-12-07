import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 알림정책바꾸기, 알림정책조회 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-NOTI-026',
  name: "for_bots=filter 로 PATCH /api/v2/notifications/policy 호출 후 조회 시 for_bots 가 filter 로 반환된다",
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
      원래값 = 원래.body.for_bots;
      await verify('알림 정책이 조회된다', 원래.status, 200, { blocker: true });
    });
    await test.step("for_bots=filter 로 PATCH /api/v2/notifications/policy 호출 후 조회", async () => {
      await 알림정책바꾸기(request, params.user1Password, { for_bots: 'filter' });
      const 조회 = await 알림정책조회(request, params.user1Password);
      await verify("for_bots 가 filter 로 반환된다", 조회.body.for_bots, 'filter');
    });
  } finally {
    if (typeof 원래값 === 'string') await 알림정책바꾸기(request, params.user1Password, { for_bots: 원래값 });
  }
});
