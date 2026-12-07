import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 푸시구독만들기, 푸시구독지우기, 푸시주소 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-NOTI-058',
  name: "data[alerts] 에 mention 만 담아 구독 시 구독 alerts 에 poll 키가 반환되지 않는다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  try {
    await test.step("data[alerts] 에 mention 만 담아 구독", async () => {
      const 만든 = await 푸시구독만들기(request, params.user1Password, 푸시주소(), { mention: true });
      const 알림 = (만든.body.alerts ?? {}) as Record<string, unknown>;
      await verify("구독 alerts 에 poll 키가 반환되지 않는다", Object.keys(알림).includes('poll'), false);
    });
  } finally {
    await 푸시구독지우기(request, params.user1Password);
  }
});
